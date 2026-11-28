"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_validator_1 = require("./validator/auth.validator");
const auth_controller_1 = require("./controller/auth.controller");
const router = (0, express_1.Router)();
router.post("/login", auth_validator_1.authValidator, auth_controller_1.authController);
exports.default = router;
