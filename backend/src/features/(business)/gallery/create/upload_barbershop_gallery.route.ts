import { Router } from "express";
import {
  resolveOwnedBarbershopScope,
  subscriptionLimitMiddleware,
} from "../../../../global/middlewares";
import { createGalleryUpload } from "../../../../global/lib/multer/gallery-upload";
import { createGalleryUploadController } from "../manage/controller/upload_barbershop_gallery.controller";
import {
  requireGalleryUploadFile,
} from "../manage/validator/upload_barbershop_gallery.validator";

const router = Router();
const photoUpload = createGalleryUpload("photo");
const videoUpload = createGalleryUpload("video");

router.post(
  "/barbershops/:barbershop_id/gallery/photos",
  subscriptionLimitMiddleware("galleryPhotos", resolveOwnedBarbershopScope),
  photoUpload.single("gallery_file"),
  requireGalleryUploadFile,
  createGalleryUploadController("photo"),
);

router.post(
  "/barbershops/:barbershop_id/gallery/videos",
  subscriptionLimitMiddleware("galleryVideos", resolveOwnedBarbershopScope, {
    skipVideoDurationValidation: true,
  }),
  videoUpload.single("gallery_file"),
  requireGalleryUploadFile,
  createGalleryUploadController("video"),
);

export default router;
