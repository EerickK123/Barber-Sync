"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const create_client_validator_1 = require("./validator/create_client.validator");
const create_client_controller_1 = require("./controller/create_client.controller");
const multer_1 = require("../../../global/lib/multer");
const router = (0, express_1.Router)();
router.post("/", multer_1.upload.single("user_avatar"), create_client_validator_1.createClientValidator, create_client_controller_1.createClientController);
exports.default = router;
