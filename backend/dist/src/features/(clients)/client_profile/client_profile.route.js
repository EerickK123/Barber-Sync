"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_profile_controller_1 = require("./controller/client_profile.controller");
const router = (0, express_1.Router)();
router.get("/", client_profile_controller_1.getClientProfileController);
exports.default = router;
