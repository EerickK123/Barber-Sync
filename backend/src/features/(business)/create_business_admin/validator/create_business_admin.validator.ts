import { Response, Request, NextFunction } from "express";
import { createResponseHelper } from "../../../../global/helpers";
import { z } from "zod";
import { v2 as cloudinary } from "cloudinary";
import { createUserSchema } from "@/features/(global)/create_user/schema/create_user.schema";

export const createAdminValidator = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<any> => {
  try {
    const rawData =
      typeof req.body.data === "string"
        ? JSON.parse(req.body.data)
        : req.body.data || req.body;

    const adminData = rawData?.create_admin_data || rawData;

    const createAdminSchema = createUserSchema.extend({
      admin_phone_alt: z
        .string()
        .trim()
        .min(7)
        .max(20)
        .regex(/^[0-9+]+$/)
        .optional()
        .nullable(),
    });
    const result = createAdminSchema.safeParse(adminData);

    if (!result.success) {
      if (req.file && req.file.filename) {
        await cloudinary.uploader.destroy(req.file.filename);
      }
      return res
        .status(400)
        .json(
          createResponseHelper(false, {}, "ERROR.CREATE_ADMIN.INVALID_DATA"),
        );
    }

    next();
  } catch (error) {
    if (req.file && req.file.filename) {
      try {
        await cloudinary.uploader.destroy(req.file.filename);
      } catch (cloudinaryError) {
        console.error(
          "Error al borrar en catch del validador:",
          cloudinaryError,
        );
      }
    }
    next(error);
  }
};
