"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const get_employee_schedule_controller_1 = require("./controller/get_employee_schedule.controller");
const get_employee_schedule_validator_1 = require("./validator/get_employee_schedule.validator");
const router = (0, express_1.Router)();
router.get("/", get_employee_schedule_validator_1.getEmployeeAgendaValidator, get_employee_schedule_controller_1.getEmployeeAgendaController);
exports.default = router;
