import { Router } from "express";
import {
  resolveOwnedBarbershopScope,
  subscriptionLimitMiddleware,
} from "../../../global/middlewares";
import { createGalleryUpload } from "../../../global/lib/multer/gallery-upload";
import {
  createGalleryUploadController,
  deleteGalleryMediaController,
  replaceGalleryMediaController,
  updateGalleryCaptionController,
} from "./controller/upload_barbershop_gallery.controller";
import {
  galleryParamsValidator,
  requireGalleryUploadFile,
  requireOwnedGalleryItem,
  updateGalleryCaptionValidator,
} from "./validator/upload_barbershop_gallery.validator";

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

router.patch(
  "/barbershops/:barbershop_id/gallery/:gallery_id",
  galleryParamsValidator,
  requireOwnedGalleryItem(),
  updateGalleryCaptionValidator,
  updateGalleryCaptionController,
);

router.patch(
  "/barbershops/:barbershop_id/gallery/:gallery_id/photos",
  galleryParamsValidator,
  requireOwnedGalleryItem("photo"),
  subscriptionLimitMiddleware(
    "galleryPhotos",
    resolveOwnedBarbershopScope,
    { replacingExistingResource: true },
  ),
  photoUpload.single("gallery_file"),
  requireGalleryUploadFile,
  replaceGalleryMediaController("photo"),
);

router.patch(
  "/barbershops/:barbershop_id/gallery/:gallery_id/videos",
  galleryParamsValidator,
  requireOwnedGalleryItem("video"),
  subscriptionLimitMiddleware(
    "galleryVideos",
    resolveOwnedBarbershopScope,
    {
      replacingExistingResource: true,
      skipVideoDurationValidation: true,
    },
  ),
  videoUpload.single("gallery_file"),
  requireGalleryUploadFile,
  replaceGalleryMediaController("video"),
);

router.delete(
  "/barbershops/:barbershop_id/gallery/:gallery_id",
  galleryParamsValidator,
  requireOwnedGalleryItem(),
  deleteGalleryMediaController,
);

export default router;
