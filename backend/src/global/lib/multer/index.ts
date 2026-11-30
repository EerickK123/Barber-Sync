import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import path from "path";
import os from "os";
import { randomUUID } from "crypto";
import { Request } from "express";
import dotenv from "dotenv";
import { USER_PROFILE_PICTURES_FOLDER } from "../cloudinary/cloudinary-folders";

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
    if (file.fieldname !== "user_avatar") {
      throw new Error("ERROR.MULTER.UNSUPPORTED_UPLOAD_FIELD");
    }

    return {
      folder: USER_PROFILE_PICTURES_FOLDER,
      allowed_formats: ["jpg", "jpeg", "png", "webp"],
      transformation: [
        { quality: "auto", fetch_format: "auto" },
        { width: 400, height: 400, crop: "fill", gravity: "face" },
      ],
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

export const barbershopCreationUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, os.tmpdir()),
    filename: (_req, file, callback) =>
      callback(
        null,
        `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`,
      ),
  }),
  limits: { fileSize: MAX_IMAGE_FILE_SIZE, files: 2 },
  fileFilter,
});

export const upload = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_FILE_SIZE },
  fileFilter,
});
