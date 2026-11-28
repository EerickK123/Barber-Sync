"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const barbershop_profile_controller_1 = require("./controller/barbershop_profile.controller");
const barbershop_profile_validator_1 = require("./validator/barbershop_profile.validator");
const router = (0, express_1.Router)();
router.post("/", barbershop_profile_validator_1.barbershopProfileCodeValidator, barbershop_profile_controller_1.getAllBarbershopInfoController);
exports.default = router;
