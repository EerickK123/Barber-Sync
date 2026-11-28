"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const get_barbershops_controller_1 = require("./controller/get_barbershops.controller");
const router = (0, express_1.Router)();
router.get("/", get_barbershops_controller_1.getBarbershopsController);
exports.default = router;
