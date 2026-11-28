import { Router } from "express";
import { upload } from "../../../global/lib/multer";
import { createBarbershopController } from "./controller/create_barbershop.controller";
import { createBarbershopValidator } from "./validator/create_barbershop.validator";

const router = Router();

router.post(
  "/",
  upload.fields([
    { name: "barbershop_profile", maxCount: 1 },
    { name: "barbershop_cover", maxCount: 1 },
  ]),
  createBarbershopValidator,
  createBarbershopController,
);

export default router;