"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const refresh_session_validator_1 = require("./validator/refresh_session.validator");
const refresh_session_controller_1 = require("./controller/refresh_session.controller");
const router = (0, express_1.Router)();
router.post("/refresh", refresh_session_validator_1.refreshSessionValidator, refresh_session_controller_1.refreshSessionController);
exports.default = router;
