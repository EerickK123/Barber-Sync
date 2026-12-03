import { Router } from "express";
import { saveBarbershopScheduleController } from "../manage/controller/manage_barbershop_schedule.controller";
import {
  barbershopScheduleParamsValidator,
  updateBarbershopScheduleValidator,
} from "../manage/validator/manage_barbershop_schedule.validator";

const router = Router();

router.put(
  "/barbershops/:barbershop_id/schedule",
  barbershopScheduleParamsValidator,
  updateBarbershopScheduleValidator,
  saveBarbershopScheduleController,
);

export default router;
