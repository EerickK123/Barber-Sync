"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const create_employee_validator_1 = require("./validator/create_employee.validator");
const create_employee_controller_1 = require("./controller/create_employee.controller");
const multer_1 = require("../../../global/lib/multer");
const router = (0, express_1.Router)();
router.post("/", multer_1.upload.single("user_avatar"), create_employee_validator_1.createEmployeeValidator, create_employee_controller_1.createEmployeeController);
exports.default = router;
