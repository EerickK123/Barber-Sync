import { Router } from "express";
import { createAdminValidator } from "./validator/create_business_admin.validator";
import { createAdminController } from "./controller/create_business_admin.controller";
import { upload } from "../../../global/lib/multer";

const router = Router();

router.post(
  "/",
  upload.single("user_avatar"),
  createAdminValidator,
  createAdminController,
);

export default router;
