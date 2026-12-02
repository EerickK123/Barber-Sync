import { Router } from "express";
import { unlinkEmployeeFromBarbershopController } from "./controller/unlink_from_barbershop.controller";
import { unlinkEmployeeFromBarbershopValidator } from "./validator/unlink_from_barbershop.validator";

const router = Router();

router.delete(
  "/barbershops/:barbershop_id/me",
  unlinkEmployeeFromBarbershopValidator,
  unlinkEmployeeFromBarbershopController,
);

export default router;
