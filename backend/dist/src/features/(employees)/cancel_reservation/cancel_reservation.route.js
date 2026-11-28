"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const cancel_reservation_controller_1 = require("./controller/cancel_reservation.controller");
const cancel_reservation_validator_1 = require("./validator/cancel_reservation.validator");
const router = (0, express_1.Router)();
router.delete("/:reservation_id", cancel_reservation_validator_1.cancelEmployeeReservationValidator, cancel_reservation_controller_1.cancelEmployeeReservationController);
exports.default = router;
