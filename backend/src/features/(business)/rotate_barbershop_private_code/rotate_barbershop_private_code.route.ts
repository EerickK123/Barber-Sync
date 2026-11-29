import { Router } from "express";
import { rotateBarbershopPrivateCodeValidator } from "./validator/rotate_barbershop_private_code.validator";
import { rotateBarbershopPrivateCodeController } from "./controller/rotate_barbershop_private_code.controller";

const router = Router();

router.post(
  "/:barbershop_id",
  rotateBarbershopPrivateCodeValidator,
  rotateBarbershopPrivateCodeController,
);

export default router;
