"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const link_to_barbershop_validator_1 = require("./validator/link_to_barbershop.validator");
const link_to_barbershop_controller_1 = require("./controller/link_to_barbershop.controller");
const router = (0, express_1.Router)();
router.post("/", link_to_barbershop_validator_1.joinEmployeeToBarbershopbyCodeValidator, link_to_barbershop_controller_1.joinEmployeeToBarbershopByCodeController);
exports.default = router;
