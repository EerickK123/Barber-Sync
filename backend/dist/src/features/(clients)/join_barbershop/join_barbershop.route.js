"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const join_barbershop_validator_1 = require("./validator/join_barbershop.validator");
const join_barbershop_controller_1 = require("./controller/join_barbershop.controller");
const router = (0, express_1.Router)();
router.post("/", join_barbershop_validator_1.joinBarbershopCodeValidator, join_barbershop_controller_1.joinBarbershopByCodeController);
exports.default = router;
