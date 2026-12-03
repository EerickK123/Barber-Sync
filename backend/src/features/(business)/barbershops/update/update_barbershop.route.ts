import { Router } from "express";
import { barbershopCreationUpload } from "../../../../global/lib/multer";
import { updateBarbershopController } from "./controller/update_barbershop.controller";
import {
  updateBarbershopDataValidator,
  updateBarbershopParamsValidator,
} from "./validator/update_barbershop.validator";

const router = Router();

router.patch(
  "/barbershops/:barbershop_id",
  updateBarbershopParamsValidator,
  barbershopCreationUpload.fields([
    { name: "barbershop_profile", maxCount: 1 },
    { name: "barbershop_cover", maxCount: 1 },
  ]),
  updateBarbershopDataValidator,
  updateBarbershopController,
);

export default router;
