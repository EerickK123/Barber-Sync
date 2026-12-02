import { Router } from "express";
import { removeEmployeeFromBarbershopController } from "./controller/remove_employee_from_barbershop.controller";
import { removeEmployeeFromBarbershopValidator } from "./validator/remove_employee_from_barbershop.validator";

const router = Router();

router.delete(
  "/barbershops/:barbershop_id/employees/:employee_id",
  removeEmployeeFromBarbershopValidator,
  removeEmployeeFromBarbershopController,
);

export default router;
