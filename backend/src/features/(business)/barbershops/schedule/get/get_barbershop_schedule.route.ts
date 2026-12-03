import { Router } from "express";
import { getBarbershopScheduleController } from "../controller/manage_barbershop_schedule.controller";
import { barbershopScheduleParamsValidator } from "../validator/manage_barbershop_schedule.validator";

const router = Router();

router.get(
  "/barbershops/:barbershop_id/schedule",
  barbershopScheduleParamsValidator,
  getBarbershopScheduleController,
);

export default router;
