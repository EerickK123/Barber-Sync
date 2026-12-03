import type { Request } from "express";
import multer from "multer";
import path from "path";
import { pipeline } from "node:stream";
import type { UploadApiOptions } from "cloudinary";
import type { StorageEngine } from "multer";
import { cloudinary as configuredCloudinary } from ".";
import { db_pool } from "../../db/config/db-config";
import { Barbershop } from "../../db/model/tables/barbershop/barbershop.model";
import { getBarbershopGalleryFolder } from "../cloudinary/cloudinary-folders";

export type GalleryMediaType = "photo" | "video";

export const MAX_GALLERY_PHOTO_FILE_SIZE = 5 * 1024 * 1024;
export const MAX_GALLERY_VIDEO_FILE_SIZE = 25 * 1024 * 1024;

const IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp"];
const VIDEO_MIME_TYPES: Record<string, string> = {
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
};
const VIDEO_FORMATS = ["mp4", "mov", "webm"];

class GalleryCloudinaryStorage implements StorageEngine {
  constructor(private readonly mediaType: GalleryMediaType) {}

  _handleFile(
    req: Request,
    file: Express.Multer.File,
    callback: (error?: any, info?: Partial<Express.Multer.File>) => void,
  ): void {
    const barbershopId = Number(req.params.barbershop_id);
    if (!Number.isSafeInteger(barbershopId) || barbershopId < 1) {
      callback(
        Object.assign(new Error("ERROR.BARBERSHOP.INVALID_ID"), {
          status: 400,
        }),
      );
      return;
    }

    let callbackCalled = false;
    const finish = (
      error?: Error,
      info?: Partial<Express.Multer.File>,
    ): void => {
      if (callbackCalled) return;
      callbackCalled = true;
      callback(error, info);
    };

    const resourceType = this.mediaType === "video" ? "video" : "image";
    const formats =
      this.mediaType === "video" ? VIDEO_FORMATS : IMAGE_FORMATS;
    const transformation =
      this.mediaType === "video"
        ? [
            {
              width: 1080,
              height: 1080,
              crop: "limit",
              quality: "auto:good",
              video_codec: "auto",
            },
          ]
        : [
            {
              width: 1080,
              height: 1080,
              crop: "limit",
              quality: "auto:good",
              fetch_format: "auto",
            },
          ];
    void (async () => {
      const transaction = await db_pool.transaction();
      let uploadPublicId: string | undefined;
      let uploadResponse:
        | {
            public_id: string;
            secure_url: string;
            bytes: number;
            duration?: number;
          }
        | undefined;
      let streamCompleted = false;
      let uploadCompleted = false;
      let transactionSettled = false;

      const removeUploadedAsset = async (): Promise<void> => {
        if (!uploadPublicId) return;
        try {
          await configuredCloudinary.uploader.destroy(uploadPublicId, {
            resource_type: resourceType,
            invalidate: true,
          });
        } catch (cleanupError) {
          console.error(
            `No se pudo limpiar el asset de galería ${uploadPublicId}:`,
            cleanupError,
          );
        }
      };

      const fail = async (error: Error): Promise<void> => {
        if (transactionSettled) {
          await removeUploadedAsset();
          return;
        }
        transactionSettled = true;
        try {
          await transaction.rollback();
        } catch (rollbackError) {
          console.error(
            "No se pudo liberar el bloqueo de la carga de galería:",
            rollbackError,
          );
        }
        await removeUploadedAsset();
        finish(error);
      };

      const completeUpload = async (): Promise<void> => {
        if (
          transactionSettled ||
          !streamCompleted ||
          !uploadCompleted
        ) {
          return;
        }
        if (!uploadResponse) {
          await fail(new Error("ERROR.BARBERSHOP_GALLERY.UPLOAD_FAILED"));
          return;
        }

        const duration = Number(uploadResponse.duration);
        const fileInfo: Partial<Express.Multer.File> & {
          duration?: number;
        } = {
          path: uploadResponse.secure_url,
          size: uploadResponse.bytes,
          filename: uploadResponse.public_id,
          ...(this.mediaType === "video" &&
          Number.isFinite(duration) &&
          duration > 0
            ? { duration }
            : {}),
        };

        try {
          await transaction.commit();
          transactionSettled = true;
          finish(undefined, fileInfo);
        } catch (error) {
          await fail(
            error instanceof Error ? error : new Error(String(error)),
          );
        }
      };

      try {
        // Hold the shop lock through upload so deletion cannot miss an in-flight asset.
        const barbershop = await Barbershop.findByPk(barbershopId, {
          attributes: ["barbershop_name"],
          transaction,
          lock: transaction.LOCK.SHARE,
        });
        if (!barbershop) {
          await fail(
            Object.assign(new Error("ERROR.BARBERSHOP.NOT_FOUND"), {
              status: 404,
            }),
          );
          return;
        }

        const barbershopName = barbershop.getDataValue(
          "barbershop_name",
        ) as string;
        const uploadOptions: UploadApiOptions = {
          folder: getBarbershopGalleryFolder(
            barbershopId,
            barbershopName,
            this.mediaType,
          ),
          resource_type: resourceType,
          allowed_formats: formats,
          transformation,
          use_filename: false,
          unique_filename: true,
        };

        const uploadStream = configuredCloudinary.uploader.upload_stream(
          uploadOptions,
          (error, response) => {
            if (response?.public_id) uploadPublicId = response.public_id;
            if (error) {
              uploadCompleted = true;
              void fail(normalizeUploadError(error));
              return;
            }
            if (!response?.secure_url || !response.public_id) {
              uploadCompleted = true;
              void fail(new Error("ERROR.BARBERSHOP_GALLERY.UPLOAD_FAILED"));
              return;
            }

            uploadResponse = response;
            uploadCompleted = true;
            if (transactionSettled) {
              void removeUploadedAsset();
              return;
            }
            void completeUpload();
          },
        );

        pipeline(file.stream, uploadStream, (error) => {
          if (error) {
            void fail(error);
            return;
          }
          streamCompleted = true;
          void completeUpload();
        });
      } catch (error) {
        await fail(
          error instanceof Error ? error : new Error(String(error)),
        );
      }
    })().catch((error: unknown) => {
      finish(error instanceof Error ? error : new Error(String(error)));
    });
  }

  _removeFile(
    _req: Request,
    file: Express.Multer.File,
    callback: (error: Error | null) => void,
  ): void {
    if (!file.filename) {
      callback(null);
      return;
    }

    const resourceType = this.mediaType === "video" ? "video" : "image";
    configuredCloudinary.uploader
      .destroy(file.filename, { resource_type: resourceType, invalidate: true })
      .then(() => callback(null))
      .catch((error: unknown) =>
        callback(
          error instanceof Error ? error : new Error(String(error)),
        ),
      );
  }
}

const isAllowedFile = (
  mediaType: GalleryMediaType,
  originalName: string,
  mimeType: string,
): boolean => {
  const extension = path.extname(originalName).toLowerCase();
  const normalizedMimeType = mimeType.toLowerCase();

  if (mediaType === "photo") {
    const imageMimeTypes: Record<string, string[]> = {
      ".jpg": ["image/jpeg", "image/jpg"],
      ".jpeg": ["image/jpeg", "image/jpg"],
      ".png": ["image/png"],
      ".webp": ["image/webp"],
    };
    return imageMimeTypes[extension]?.includes(normalizedMimeType) ?? false;
  }

  return VIDEO_MIME_TYPES[extension] === normalizedMimeType;
};

const createInvalidFileError = (): Error =>
  Object.assign(new Error("ERROR.MULTER.INVALID_FILE_TYPE"), { status: 400 });

const normalizeUploadError = (error: unknown): Error => {
  const httpCode =
    typeof error === "object" && error !== null && "http_code" in error
      ? Number(error.http_code)
      : undefined;

  if (httpCode === 400) {
    return Object.assign(
      new Error("ERROR.MULTER.INVALID_FILE_CONTENT"),
      { status: 400 },
    );
  }
  if (httpCode === 413) {
    return Object.assign(
      new Error("ERROR.MULTER.FILE_TOO_LARGE"),
      { status: 413 },
    );
  }

  return error instanceof Error ? error : new Error(String(error));
};

export const createGalleryUpload = (mediaType: GalleryMediaType) => {
  const maxFileSize =
    mediaType === "photo"
      ? MAX_GALLERY_PHOTO_FILE_SIZE
      : MAX_GALLERY_VIDEO_FILE_SIZE;

  return multer({
    storage: new GalleryCloudinaryStorage(mediaType),
    limits: {
      fileSize: maxFileSize,
      files: 1,
      fields: 0,
      parts: 2,
    },
    fileFilter: (_req, file, callback) => {
      if (!isAllowedFile(mediaType, file.originalname, file.mimetype)) {
        callback(createInvalidFileError());
        return;
      }
      callback(null, true);
    },
  });
};

export const removeGalleryAsset = async (
  publicId: string,
  mediaType: GalleryMediaType,
): Promise<void> => {
  const resourceType = mediaType === "video" ? "video" : "image";
  const result = await configuredCloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    invalidate: true,
  });

  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error("ERROR.BARBERSHOP_GALLERY.ASSET_CLEANUP_FAILED");
  }
};
