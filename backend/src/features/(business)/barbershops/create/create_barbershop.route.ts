import { Router } from "express";
import { barbershopCreationUpload } from "../../../../global/lib/multer";
import { createBarbershopController } from "./controller/create_barbershop.controller";
import { createBarbershopValidator } from "./validator/create_barbershop.validator";
import {
  resolveAuthenticatedAdminScope,
  subscriptionLimitMiddleware,
} from "../../../../global/middlewares";

const router = Router();

router.post(
  "/",
  subscriptionLimitMiddleware("barbershops", resolveAuthenticatedAdminScope),
  barbershopCreationUpload.fields([
    { name: "barbershop_profile", maxCount: 1 },
    { name: "barbershop_cover", maxCount: 1 },
  ]),
  createBarbershopValidator,
  createBarbershopController,
);

export default router;