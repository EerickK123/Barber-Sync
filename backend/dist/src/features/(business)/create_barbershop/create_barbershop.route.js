"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = require("../../../global/lib/multer");
const create_barbershop_controller_1 = require("./controller/create_barbershop.controller");
const create_barbershop_validator_1 = require("./validator/create_barbershop.validator");
const router = (0, express_1.Router)();
router.post("/", multer_1.upload.fields([
    { name: "barbershop_profile", maxCount: 1 },
    { name: "barbershop_cover", maxCount: 1 },
]), create_barbershop_validator_1.createBarbershopValidator, create_barbershop_controller_1.createBarbershopController);
exports.default = router;
