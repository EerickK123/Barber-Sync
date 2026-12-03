import { Router } from "express";
import { ownedBarbershopIdValidator } from "../../barbershops/get_owned/validator/get_owned_barbershops.validator";
import { getBusinessReservationsController } from "../manage/get_business_reservations.controller";
import { businessReservationsQueryValidator } from "../manage/get_business_reservations.validator";

const router = Router();

router.get(
  "/barbershops/:barbershop_id/reservations",
  ownedBarbershopIdValidator,
  businessReservationsQueryValidator,
  getBusinessReservationsController,
);

export default router;
