"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const get_client_reservations_controller_1 = require("./controller/get_client_reservations.controller");
const get_client_reservations_validator_1 = require("./validator/get_client_reservations.validator");
const router = (0, express_1.Router)();
router.get("/", get_client_reservations_validator_1.getClientReservationsValidator, get_client_reservations_controller_1.getClientReservationsController);
exports.default = router;
