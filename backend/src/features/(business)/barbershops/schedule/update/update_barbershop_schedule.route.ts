import { Router } from "express";
import { saveBarbershopScheduleController } from "../controller/manage_barbershop_schedule.controller";
import {
  barbershopScheduleParamsValidator,
  updateBarbershopScheduleValidator,
} from "../validator/manage_barbershop_schedule.validator";

const router = Router();

router.put(
  "/barbershops/:barbershop_id/schedule",
  barbershopScheduleParamsValidator,
  updateBarbershopScheduleValidator,
  saveBarbershopScheduleController,
);

export default router;
