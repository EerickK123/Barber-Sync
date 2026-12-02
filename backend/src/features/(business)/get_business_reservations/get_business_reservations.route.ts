import { Router } from "express";
import { ownedBarbershopIdValidator } from "../get_owned_barbershops/validator/get_owned_barbershops.validator";
import {
  cancelBusinessReservationController,
  getBusinessReservationsController,
} from "./get_business_reservations.controller";
import {
  businessReservationIdsValidator,
  businessReservationsQueryValidator,
} from "./get_business_reservations.validator";

const router = Router();

router.get(
  "/barbershops/:barbershop_id/reservations",
  ownedBarbershopIdValidator,
  businessReservationsQueryValidator,
  getBusinessReservationsController,
);

router.patch(
  "/barbershops/:barbershop_id/reservations/:reservation_id/cancel",
  ownedBarbershopIdValidator,
  businessReservationIdsValidator,
  cancelBusinessReservationController,
);

export default router;
