import { Router } from "express";
import { deleteGalleryMediaController } from "../manage/controller/upload_barbershop_gallery.controller";
import {
  galleryParamsValidator,
  requireOwnedGalleryItem,
} from "../manage/validator/upload_barbershop_gallery.validator";

const router = Router();

router.delete(
  "/barbershops/:barbershop_id/gallery/:gallery_id",
  galleryParamsValidator,
  requireOwnedGalleryItem(),
  deleteGalleryMediaController,
);

export default router;
