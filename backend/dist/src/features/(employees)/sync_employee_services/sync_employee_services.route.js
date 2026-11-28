"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sync_employee_services_1 = require("./controller/sync_employee_services");
const sync_employee_services_validator_1 = require("./validator/sync_employee_services.validator");
const router = (0, express_1.Router)();
router.post("/", sync_employee_services_validator_1.syncEmployeeServicesValidator, sync_employee_services_1.syncEmployeeServicesController);
exports.default = router;
