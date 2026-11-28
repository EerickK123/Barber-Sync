import { Router } from "express";
import { cancelEmployeeReservationController } from "./controller/cancel_reservation.controller";
import { cancelEmployeeReservationValidator } from "./validator/cancel_reservation.validator";

const router = Router();

router.delete(
  "/:reservation_id",
  cancelEmployeeReservationValidator,
  cancelEmployeeReservationController,
);

export default router;