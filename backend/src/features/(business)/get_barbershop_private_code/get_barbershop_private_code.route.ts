import { Router } from "express";
import { getBarbershopPrivateCodeValidator } from "./validator/get_barbershop_private_code.validator";
import { getBarbershopPrivateCodeController } from "./controller/get_barbershop_private_code.controller";

const router = Router();

router.get(
  "/:barbershop_id",
  getBarbershopPrivateCodeValidator,
  getBarbershopPrivateCodeController,
);

export default router;
