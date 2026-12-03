import { Router } from "express";
import {
  resolveOwnedBarbershopScope,
  subscriptionLimitMiddleware,
} from "../../../../global/middlewares";
import { createBarbershopServiceController } from "./controller/create_barbershop_service.controller";
import { createBarbershopServiceValidator } from "./validator/create_barbershop_service.validator";

const router = Router();

router.post(
  "/barbershops/:barbershop_id/services",
  subscriptionLimitMiddleware("services", resolveOwnedBarbershopScope),
  createBarbershopServiceValidator,
  createBarbershopServiceController,
);

export default router;
