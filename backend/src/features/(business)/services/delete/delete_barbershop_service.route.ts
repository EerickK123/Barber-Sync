import { Router } from "express";
import { deactivateBarbershopServiceController } from "../manage/manage_barbershop_services.controller";
import { serviceParamsValidator } from "../manage/manage_barbershop_services.validator";

const router = Router();

router.delete(
  "/barbershops/:barbershop_id/services/:service_id",
  serviceParamsValidator,
  deactivateBarbershopServiceController,
);

export default router;
