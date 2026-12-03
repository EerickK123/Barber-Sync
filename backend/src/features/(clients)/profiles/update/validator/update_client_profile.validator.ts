import { Response, Request, NextFunction } from "express";
import { z } from "zod";
import { createResponseHelper } from "../../../../../global/helpers";
import { v2 as cloudinary } from "cloudinary";

export const updateClientProfileValidator = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const rawData =
      typeof req.body.data === "string"
        ? JSON.parse(req.body.data)
        : req.body.data;

    const schema = z.object({
      profile_info: z
        .object({
          name: z.string().trim().min(2).optional(),
          lastName: z.string().trim().min(2).optional(),
          phone: z.string().trim().min(7).max(20).optional(),
          email: z.email().optional(),
          currentPassword: z.string().min(6).optional(),
          newPassword: z.string().min(6).optional(),
        })
        .refine(
          (data) =>
            Boolean(
              data.name ||
                data.lastName ||
                data.phone ||
                data.email ||
                data.currentPassword ||
                data.newPassword ||
                req.file,
            ),
          { message: "At least one field to update must be provided" },
        )
        .refine(
          (data) => {
            if (
              (data.currentPassword && !data.newPassword) ||
              (!data.currentPassword && data.newPassword)
            ) {
              return false;
            }
            return true;
          },
          {
            message: "ERROR.CLIENT.BOTH_PASSWORDS_REQUIRED",
            path: ["newPassword"],
          },
        ),
    });

    const result = schema.safeParse(rawData?.["update-profile"]);

    if (!result.success) {
      if (req.file?.filename) {
        await cloudinary.uploader.destroy(req.file.filename);
      }
      return res
        .status(400)
        .json(
          createResponseHelper(false, {}, "ERROR.CLIENT.INVALID_UPDATE_DATA"),
        );
    } else {
      next();
    }
  } catch (error) {
    if (req.file?.filename) {
      await cloudinary.uploader.destroy(req.file.filename).catch(() => undefined);
    }
    return res
      .status(400)
      .json(
        createResponseHelper(false, {}, "ERROR.CLIENT.INVALID_JSON_FORMAT"),
      );
  }
};