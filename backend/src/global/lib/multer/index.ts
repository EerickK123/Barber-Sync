import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import path from "path";
import { Request } from "express";
import dotenv from "dotenv";

dotenv.config();

export { cloudinary };

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.API_KEY,
  api_secret: process.env.API_SECRET,
});

export const MAX_IMAGE_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([".jpeg", ".jpg", ".png", ".webp"]);
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const isAllowedImageFile = (
  originalName: string,
  mimeType: string,
): boolean =>
  ALLOWED_EXTENSIONS.has(path.extname(originalName).toLowerCase()) &&
  ALLOWED_MIME_TYPES.has(mimeType.toLowerCase());

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (_req: Request, file: Express.Multer.File) => {
    let folderName = "barbernow/general";
    const transformRules: Record<string, string | number>[] = [
      { quality: "auto", fetch_format: "auto" },
    ];

    switch (file.fieldname) {
      case "user_avatar":
        folderName = "barbernow/profiles";
        transformRules.push({
          width: 400,
          height: 400,
          crop: "fill",
          gravity: "face",
        });
        break;
      case "barbershop_profile":
        folderName = "barbernow/barbershops/profiles";
        transformRules.push({
          width: 600,
          height: 600,
          crop: "fill",
          gravity: "auto",
        });
        break;
      case "barbershop_cover":
        folderName = "barbernow/barbershops/covers";
        transformRules.push({
          width: 1600,
          height: 600,
          crop: "fill",
          gravity: "auto",
        });
        break;
      // cambiar a medida del desarrollo
      case "coverPic":
        folderName = "barbernow/covers";
        transformRules.push({ width: 1200, height: 400, crop: "fill" });
        break;

      case "gallery":
        folderName = "barbernow/gallery";
        transformRules.push({ width: 1080, height: 1080, crop: "limit" });
        break;
    }

    return {
      folder: folderName,
      allowed_formats: ["jpg", "jpeg", "png", "webp"],
      transformation: transformRules,
    };
  },
});

// ============================================================
// MULTER UPLOAD CONFIGURATION
// ============================================================
const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  if (!isAllowedImageFile(file.originalname, file.mimetype)) {
    const error = new Error("ERROR.MULTER.INVALID_FILE_TYPE") as
      & Error
      & { name: string; status: number };
    error.name = "MulterError";
    error.status = 400;
    return cb(error);
  }

  cb(null, true);
};

export const upload = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_FILE_SIZE },
  fileFilter,
});
