"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const onboarding_status_controller_1 = require("./controller/onboarding_status.controller");
const router = (0, express_1.Router)();
router.get("/", onboarding_status_controller_1.OnboardingStatusController);
exports.default = router;
