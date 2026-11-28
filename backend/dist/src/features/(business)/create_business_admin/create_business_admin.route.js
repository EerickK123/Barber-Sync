"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const create_business_admin_validator_1 = require("./validator/create_business_admin.validator");
const create_business_admin_controller_1 = require("./controller/create_business_admin.controller");
const multer_1 = require("../../../global/lib/multer");
const router = (0, express_1.Router)();
router.post("/", multer_1.upload.single("user_avatar"), create_business_admin_validator_1.createAdminValidator, create_business_admin_controller_1.createAdminController);
exports.default = router;
