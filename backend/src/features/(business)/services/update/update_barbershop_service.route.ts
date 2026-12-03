import { Router } from "express";
import {
  activateBarbershopServiceController,
  updateBarbershopServiceController,
} from "../manage/manage_barbershop_services.controller";
import {
  serviceParamsValidator,
  updateBarbershopServiceValidator,
} from "../manage/manage_barbershop_services.validator";

const router = Router();

router.patch(
  "/barbershops/:barbershop_id/services/:service_id",
  serviceParamsValidator,
  updateBarbershopServiceValidator,
  updateBarbershopServiceController,
);

router.patch(
  "/barbershops/:barbershop_id/services/:service_id/activate",
  serviceParamsValidator,
  activateBarbershopServiceController,
);

export default router;
