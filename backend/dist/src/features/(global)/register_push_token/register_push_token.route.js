"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const register_push_token_validator_1 = require("./validator/register_push_token.validator");
const register_push_token_controller_1 = require("./controller/register_push_token.controller");
const router = (0, express_1.Router)();
router.post("/registerPushToken", register_push_token_validator_1.registerPushTokenValidator, register_push_token_controller_1.registerPushTokenController);
exports.default = router;
