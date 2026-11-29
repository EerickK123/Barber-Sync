import { NextFunction, Request, Response } from "express";
import { createResponseHelper } from "../../../../global/helpers/response/api.response.helper";
import { removeGalleryAsset } from "../../../../global/lib/multer/gallery-upload";
import type { GalleryMediaType } from "../../../../global/lib/multer/gallery-upload";
import { throwErrorHelper } from "../../../../global/helpers/error/error.helper";
import { uploadBarbershopGalleryService } from "../service/upload_barbershop_gallery.service";
import type {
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
