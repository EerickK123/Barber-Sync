"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const create_reservation_validator_1 = require("./validator/create_reservation.validator");
const create_reservation_controller_1 = require("./controller/create_reservation.controller");
const router = (0, express_1.Router)();
router.post("/", create_reservation_validator_1.createReservationValidator, create_reservation_controller_1.createReservationController);
exports.default = router;
