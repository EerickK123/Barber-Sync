import { Request, Response, NextFunction } from "express";
import { createAdminService } from "../service/create_business_admin.service";
import { createResponseHelper } from "../../../../global/helpers";
import { AppOrigin } from "../../../../global/types/global-types";
import { v2 as cloudinary } from "cloudinary";

export const createAdminController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const file = req.file;
    const origin = (req.headers["x-app-origin"] as AppOrigin);
    const device = req.headers["user-agent"] || "unknown";

    const rawData =
      typeof req.body.data === "string"
        ? JSON.parse(req.body.data)
        : req.body.data || req.body;

    const adminData = rawData?.create_admin_data || rawData;

    const authResult = await createAdminService(
      adminData,
      origin,
      device,
      file,
    );

    res
      .status(201)
      .json(
        createResponseHelper(
          true,
          { tokens: authResult },
          "SUCCESS.ADMIN.CREATED",
        ),
      );
  } catch (error: any) {
    if (req.file && req.file.filename) {
      try {
        await cloudinary.uploader.destroy(req.file.filename);
      } catch (cloudinaryError) {
        console.error(
          "No se pudo borrar el archivo fantasma de Cloudinary:",
          cloudinaryError,
        );
      }
    }
    next(error);
  }
};