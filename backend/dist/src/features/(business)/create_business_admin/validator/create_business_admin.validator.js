"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAdminValidator = void 0;
const helpers_1 = require("../../../../global/helpers");
const zod_1 = require("zod");
const cloudinary_1 = require("cloudinary");
const create_user_schema_1 = require("../../../(global)/create_user/schema/create_user.schema");
const createAdminValidator = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const rawData = typeof req.body.data === "string"
            ? JSON.parse(req.body.data)
            : req.body.data || req.body;
        const adminData = (rawData === null || rawData === void 0 ? void 0 : rawData.create_admin_data) || rawData;
        const createAdminSchema = create_user_schema_1.createUserSchema.extend({
            admin_phone_alt: zod_1.z
                .string()
                .trim()
                .min(7)
                .max(20)
                .regex(/^[0-9+]+$/)
                .optional()
                .nullable(),
        });
        const result = createAdminSchema.safeParse(adminData);
        if (!result.success) {
            if (req.file && req.file.filename) {
                yield cloudinary_1.v2.uploader.destroy(req.file.filename);
            }
            return res
                .status(400)
                .json((0, helpers_1.createResponseHelper)(false, {}, "ERROR.CREATE_ADMIN.INVALID_DATA"));
        }
        next();
    }
    catch (error) {
        if (req.file && req.file.filename) {
            try {
                yield cloudinary_1.v2.uploader.destroy(req.file.filename);
            }
            catch (cloudinaryError) {
                console.error("Error al borrar en catch del validador:", cloudinaryError);
            }
        }
        next(error);
    }
});
exports.createAdminValidator = createAdminValidator;
