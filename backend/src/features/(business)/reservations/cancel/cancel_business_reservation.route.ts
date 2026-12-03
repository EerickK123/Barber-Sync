import { Router } from "express";
import { ownedBarbershopIdValidator } from "../../barbershops/get_owned/validator/get_owned_barbershops.validator";
import { cancelBusinessReservationController } from "../manage/get_business_reservations.controller";
import { businessReservationIdsValidator } from "../manage/get_business_reservations.validator";

const router = Router();

router.patch(
  "/barbershops/:barbershop_id/reservations/:reservation_id/cancel",
  ownedBarbershopIdValidator,
  businessReservationIdsValidator,
  cancelBusinessReservationController,
);

export default router;
