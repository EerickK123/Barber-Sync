import { Router } from "express";
import { unlinkEmployeeFromBarbershopController } from "./controller/unlink_employee_from_barbershop.controller";
import { unlinkEmployeeFromBarbershopValidator } from "./validator/unlink_employee_from_barbershop.validator";

const router = Router();

router.delete(
  "/barbershops/:barbershop_id/employees/:employee_id",
  unlinkEmployeeFromBarbershopValidator,
  unlinkEmployeeFromBarbershopController,
);

export default router;
