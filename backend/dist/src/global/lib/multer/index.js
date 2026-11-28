"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.upload = exports.isAllowedImageFile = exports.MAX_IMAGE_FILE_SIZE = void 0;
const multer_1 = __importDefault(require("multer"));
const cloudinary_1 = require("cloudinary");
const multer_storage_cloudinary_1 = require("multer-storage-cloudinary");
const path_1 = __importDefault(require("path"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
cloudinary_1.v2.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.API_KEY,
    api_secret: process.env.API_SECRET,
});
exports.MAX_IMAGE_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([".jpeg", ".jpg", ".png", ".webp"]);
const ALLOWED_MIME_TYPES = new Set([
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
]);
const isAllowedImageFile = (originalName, mimeType) => ALLOWED_EXTENSIONS.has(path_1.default.extname(originalName).toLowerCase()) &&
    ALLOWED_MIME_TYPES.has(mimeType.toLowerCase());
exports.isAllowedImageFile = isAllowedImageFile;
const storage = new multer_storage_cloudinary_1.CloudinaryStorage({
    cloudinary: cloudinary_1.v2,
    params: (_req, file) => __awaiter(void 0, void 0, void 0, function* () {
        let folderName = "barbernow/general";
        const transformRules = [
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
    }),
});
// ============================================================
// MULTER UPLOAD CONFIGURATION
// ============================================================
const fileFilter = (_req, file, cb) => {
    if (!(0, exports.isAllowedImageFile)(file.originalname, file.mimetype)) {
        const error = new Error("ERROR.MULTER.INVALID_FILE_TYPE");
        error.name = "MulterError";
        error.status = 400;
        return cb(error);
    }
    cb(null, true);
};
exports.upload = (0, multer_1.default)({
    storage,
    limits: { fileSize: exports.MAX_IMAGE_FILE_SIZE },
    fileFilter,
});
