import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { createResponseHelper, throwErrorHelper } from "../../../../../global/helpers";
import { BarbershopGallery } from "../../../../../global/db/model";
import type { GalleryMediaType } from "../../../../../global/lib/multer/gallery-upload";
import {
  findAdminIdByUserUuid,
  findOwnedBarbershop,
} from "../model/upload_barbershop_gallery.model";

const galleryParamsSchema = z.object({
  barbershop_id: z.coerce.number().int().positive(),
  gallery_id: z.coerce.number().int().positive(),
});

const galleryCaptionSchema = z
  .object({
    gallery_caption: z
      .string()
      .trim()
      .max(150)
      .transform((caption) => caption || null)
      .nullable(),
  })
  .strict();

export const galleryParamsValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const result = galleryParamsSchema.safeParse(req.params);
  if (!result.success) {
    const invalidField = result.error.issues[0]?.path[0];
    res
      .status(400)
      .json(
        createResponseHelper(
          false,
          {},
          invalidField === "gallery_id"
            ? "ERROR.BARBERSHOP_GALLERY.INVALID_ID"
            : "ERROR.BARBERSHOP.INVALID_ID",
        ),
      );
    return;
  }

  req.params.barbershop_id = String(result.data.barbershop_id);
  req.params.gallery_id = String(result.data.gallery_id);
  next();
};

export const requireOwnedGalleryItem =
  (expectedMediaType?: GalleryMediaType) =>
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const userUuid = req.userPayload?.uuid;
      if (!userUuid) {
        return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
      }

      const barbershopId = Number(req.params.barbershop_id);
      const galleryId = Number(req.params.gallery_id);
      const adminId = await findAdminIdByUserUuid(userUuid);
      if (adminId === null) {
        return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
      }

      const ownsBarbershop = await findOwnedBarbershop(
        barbershopId,
        adminId,
      );
      if (!ownsBarbershop) {
        return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
      }

      const item = await BarbershopGallery.findOne({
        where: {
          gallery_id: galleryId,
          gallery_barbershop: barbershopId,
        },
        attributes: ["gallery_media_type"],
      });
      if (!item) {
        return throwErrorHelper("ERROR.BARBERSHOP_GALLERY.NOT_FOUND", 404);
      }

      if (
        expectedMediaType &&
        item.getDataValue("gallery_media_type") !== expectedMediaType
      ) {
        return throwErrorHelper(
          "ERROR.BARBERSHOP_GALLERY.MEDIA_TYPE_MISMATCH",
          409,
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };

export const requireGalleryUploadFile = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (!req.file?.path || !req.file.filename) {
    next(
      Object.assign(
        new Error("ERROR.BARBERSHOP_GALLERY.FILE_REQUIRED"),
        { status: 400 },
      ),
    );
    return;
  }

  next();
};

export const updateGalleryCaptionValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const result = galleryCaptionSchema.safeParse(req.body);
  if (!result.success) {
    res
      .status(400)
      .json(
        createResponseHelper(
          false,
          {},
          "ERROR.BARBERSHOP_GALLERY.INVALID_CAPTION",
        ),
      );
    return;
  }

  req.body = result.data;
  next();
};
