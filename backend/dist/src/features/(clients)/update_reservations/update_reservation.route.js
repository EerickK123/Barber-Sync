"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const update_reservations_controller_1 = require("./controller/update_reservations.controller");
const update_reservations_validator_1 = require("./validator/update_reservations.validator");
const router = (0, express_1.Router)();
router.patch("/", update_reservations_validator_1.updateReservationValidator, update_reservations_controller_1.updateReservationController);
exports.default = router;
