import { Router } from "express";
import { ownedBarbershopIdValidator } from "../../barbershops/get_owned/validator/get_owned_barbershops.validator";
import { getBarbershopServicesController } from "../manage/manage_barbershop_services.controller";
import {
  serviceListQueryValidator,
} from "../manage/manage_barbershop_services.validator";

const router = Router();

router.get(
  "/barbershops/:barbershop_id/services",
  ownedBarbershopIdValidator,
  serviceListQueryValidator,
  getBarbershopServicesController,
);

export default router;
