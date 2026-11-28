"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const create_barbershop_route_1 = __importDefault(require("./create_barbershop/create_barbershop.route"));
const router = (0, express_1.Router)();
router.use("/createBarbershop", create_barbershop_route_1.default);
exports.default = router;
