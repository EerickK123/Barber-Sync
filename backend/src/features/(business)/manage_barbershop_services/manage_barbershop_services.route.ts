import { Router } from "express";
import { ownedBarbershopIdValidator } from "../get_owned_barbershops/validator/get_owned_barbershops.validator";
import {
  activateBarbershopServiceController,
  deactivateBarbershopServiceController,
  getBarbershopServicesController,
  updateBarbershopServiceController,
} from "./manage_barbershop_services.controller";
import {
  serviceListQueryValidator,
  serviceParamsValidator,
  updateBarbershopServiceValidator,
} from "./manage_barbershop_services.validator";

const router = Router();

router.get(
  "/barbershops/:barbershop_id/services",
  ownedBarbershopIdValidator,
  serviceListQueryValidator,
  getBarbershopServicesController,
);

router.patch(
  "/barbershops/:barbershop_id/services/:service_id",
  serviceParamsValidator,
  updateBarbershopServiceValidator,
  updateBarbershopServiceController,
);

router.delete(
  "/barbershops/:barbershop_id/services/:service_id",
  serviceParamsValidator,
  deactivateBarbershopServiceController,
);

router.patch(
  "/barbershops/:barbershop_id/services/:service_id/activate",
  serviceParamsValidator,
  activateBarbershopServiceController,
);

export default router;
