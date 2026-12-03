import { Router } from "express";
import { ownedBarbershopIdValidator } from "../../barbershops/get_owned/validator/get_owned_barbershops.validator";
import { getBarbershopEmployeesController } from "./get_barbershop_employees.controller";
import { getBarbershopEmployeesValidator } from "./get_barbershop_employees.validator";

const router = Router();

router.get(
  "/barbershops/:barbershop_id/employees",
  ownedBarbershopIdValidator,
  getBarbershopEmployeesValidator,
  getBarbershopEmployeesController,
);

export default router;
