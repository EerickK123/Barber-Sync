"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const update_client_profile_controller_1 = require("./controller/update_client_profile.controller");
const update_client_profile_validator_1 = require("./validator/update_client_profile.validator");
const multer_1 = require("../../../global/lib/multer");
const router = (0, express_1.Router)();
router.patch("/", multer_1.upload.single("user_avatar"), update_client_profile_validator_1.updateClientProfileValidator, update_client_profile_controller_1.updateClientProfileController);
exports.default = router;
