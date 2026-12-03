import { NextFunction, Request, Response } from "express";
import { createResponseHelper } from "../../../../../global/helpers/response/api.response.helper";
import { removeGalleryAsset } from "../../../../../global/lib/multer/gallery-upload";
import type { GalleryMediaType } from "../../../../../global/lib/multer/gallery-upload";
import { throwErrorHelper } from "../../../../../global/helpers/error/error.helper";
import {
  deleteBarbershopGalleryMediaService,
  replaceBarbershopGalleryMediaService,
  updateBarbershopGalleryCaptionService,
  uploadBarbershopGalleryService,
} from "../service/upload_barbershop_gallery.service";
import type {
  GalleryDeleteResult,
  GalleryMutationResult,
  GalleryUploadFile,
  GalleryUploadResult,
} from "../types/upload_barbershop_gallery.types";

export const createGalleryUploadController =
  (mediaType: GalleryMediaType) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const file = req.file as GalleryUploadFile | undefined;
    let result: GalleryUploadResult;

    try {
      const userUuid = req.userPayload?.uuid;
      if (!userUuid) {
        return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
      }
      if (!file?.path || !file.filename) {
        return throwErrorHelper("ERROR.BARBERSHOP_GALLERY.FILE_REQUIRED", 400);
      }

      result = await uploadBarbershopGalleryService(
        userUuid,
        Number(req.params.barbershop_id),
        mediaType,
        file,
      );
    } catch (error) {
      if (file?.filename) {
        try {
          await removeGalleryAsset(file.filename, mediaType);
        } catch (cleanupError) {
          console.error(
            "No se pudo limpiar el archivo rechazado de la galería:",
            cleanupError,
          );
        }
      }
      next(error);
      return;
    }

    res
      .status(201)
      .json(
        createResponseHelper(
          true,
          { data: result },
          "SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPLOADED",
        ),
      );
  };

export const updateGalleryCaptionController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userUuid = req.userPayload?.uuid;
    if (!userUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const result = await updateBarbershopGalleryCaptionService(
      userUuid,
      Number(req.params.barbershop_id),
      Number(req.params.gallery_id),
      req.body.gallery_caption,
    );
    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { data: result },
          "SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPDATED",
        ),
      );
  } catch (error) {
    next(error);
  }
};

export const replaceGalleryMediaController =
  (mediaType: GalleryMediaType) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const file = req.file as GalleryUploadFile | undefined;
    let result: GalleryMutationResult;

    try {
      const userUuid = req.userPayload?.uuid;
      if (!userUuid) {
        return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
      }
      if (!file?.path || !file.filename) {
        return throwErrorHelper("ERROR.BARBERSHOP_GALLERY.FILE_REQUIRED", 400);
      }

      result = await replaceBarbershopGalleryMediaService(
        userUuid,
        Number(req.params.barbershop_id),
        Number(req.params.gallery_id),
        mediaType,
        file,
      );
    } catch (error) {
      if (file?.filename) {
        try {
          await removeGalleryAsset(file.filename, mediaType);
        } catch (cleanupError) {
          console.error(
            "No se pudo limpiar el nuevo archivo rechazado de la galería:",
            cleanupError,
          );
        }
      }
      next(error);
      return;
    }

    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { data: result },
          result.cleanupPending
            ? "WARNING.BARBERSHOP_GALLERY.ASSET_CLEANUP_PENDING"
            : "SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPDATED",
        ),
      );
  };

export const deleteGalleryMediaController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  let result: GalleryDeleteResult;

  try {
    const userUuid = req.userPayload?.uuid;
    if (!userUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    result = await deleteBarbershopGalleryMediaService(
      userUuid,
      Number(req.params.barbershop_id),
      Number(req.params.gallery_id),
    );
  } catch (error) {
    next(error);
    return;
  }

  res
    .status(200)
    .json(
      createResponseHelper(
        true,
        { data: result },
        result.cleanupPending
          ? "WARNING.BARBERSHOP_GALLERY.ASSET_CLEANUP_PENDING"
          : "SUCCESS.BARBERSHOP_GALLERY.MEDIA_DELETED",
      ),
    );
};
