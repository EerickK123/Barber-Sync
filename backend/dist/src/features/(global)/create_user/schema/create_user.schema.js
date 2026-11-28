"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createUserSchema = void 0;
const zod_1 = require("zod");
exports.createUserSchema = zod_1.z.object({
    user_name: zod_1.z.string().trim().min(2).max(128),
    user_lastname: zod_1.z.string().trim().min(2).max(128),
    user_email: zod_1.z.email(),
    user_password: zod_1.z.string().min(6).max(128),
    user_phone: zod_1.z
        .string()
        .min(7)
        .max(15)
        .regex(/^[0-9+]+$/),
});
