"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const get_barbershop_services_controller_1 = require("./controller/get_barbershop_services.controller");
const router = (0, express_1.Router)();
router.get("/", get_barbershop_services_controller_1.getBarbershopServicesController);
exports.default = router;
