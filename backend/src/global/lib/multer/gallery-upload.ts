import type { Request } from "express";
import multer from "multer";
import path from "path";
import { pipeline } from "node:stream";
import type { UploadApiOptions } from "cloudinary";
import type { StorageEngine } from "multer";
import { cloudinary as configuredCloudinary } from ".";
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
      const barbershop = await Barbershop.findByPk(barbershopId, {
        attributes: ["barbershop_name"],
      });
      if (!barbershop) {
        throw Object.assign(new Error("ERROR.BARBERSHOP.NOT_FOUND"), {
          status: 404,
        });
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
          if (error) {
            finish(normalizeUploadError(error));
            return;
          }
          if (!response?.secure_url || !response.public_id) {
            finish(new Error("ERROR.BARBERSHOP_GALLERY.UPLOAD_FAILED"));
            return;
          }

          const duration = Number(response.duration);
          const fileInfo: Partial<Express.Multer.File> & {
            duration?: number;
          } = {
            path: response.secure_url,
            size: response.bytes,
            filename: response.public_id,
            ...(this.mediaType === "video" &&
            Number.isFinite(duration) &&
            duration > 0
              ? { duration }
              : {}),
          };
          finish(undefined, fileInfo);
        },
      );

      pipeline(file.stream, uploadStream, (error) => {
        if (error) finish(error);
      });
    })().catch((error: unknown) =>
      finish(error instanceof Error ? error : new Error(String(error))),
    );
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
