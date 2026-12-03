import { Router } from "express";
import { getBarbershopScheduleController } from "../manage/controller/manage_barbershop_schedule.controller";
import { barbershopScheduleParamsValidator } from "../manage/validator/manage_barbershop_schedule.validator";

const router = Router();

router.get(
  "/barbershops/:barbershop_id/schedule",
  barbershopScheduleParamsValidator,
  getBarbershopScheduleController,
);

export default router;
