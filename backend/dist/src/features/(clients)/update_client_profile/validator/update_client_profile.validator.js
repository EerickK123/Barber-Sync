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
exports.updateClientProfileValidator = void 0;
const zod_1 = require("zod");
const helpers_1 = require("../../../../global/helpers");
const cloudinary_1 = require("cloudinary");
const updateClientProfileValidator = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    try {
        const rawData = typeof req.body.data === "string"
            ? JSON.parse(req.body.data)
            : req.body.data;
        const schema = zod_1.z.object({
            profile_info: zod_1.z
                .object({
                name: zod_1.z.string().trim().min(2).optional(),
                lastName: zod_1.z.string().trim().min(2).optional(),
                phone: zod_1.z.string().trim().min(7).max(20).optional(),
                email: zod_1.z.email().optional(),
                currentPassword: zod_1.z.string().min(6).optional(),
                newPassword: zod_1.z.string().min(6).optional(),
            })
                .refine((data) => Boolean(data.name ||
                data.lastName ||
                data.phone ||
                data.email ||
                data.currentPassword ||
                data.newPassword ||
                req.file), { message: "At least one field to update must be provided" })
                .refine((data) => {
                if ((data.currentPassword && !data.newPassword) ||
                    (!data.currentPassword && data.newPassword)) {
                    return false;
                }
                return true;
            }, {
                message: "ERROR.CLIENT.BOTH_PASSWORDS_REQUIRED",
                path: ["newPassword"],
            }),
        });
        const result = schema.safeParse(rawData === null || rawData === void 0 ? void 0 : rawData["update-profile"]);
        if (!result.success) {
            if ((_a = req.file) === null || _a === void 0 ? void 0 : _a.filename) {
                yield cloudinary_1.v2.uploader.destroy(req.file.filename);
            }
            return res
                .status(400)
                .json((0, helpers_1.createResponseHelper)(false, {}, "ERROR.CLIENT.INVALID_UPDATE_DATA"));
        }
        else {
            next();
        }
    }
    catch (error) {
        if ((_b = req.file) === null || _b === void 0 ? void 0 : _b.filename) {
            yield cloudinary_1.v2.uploader.destroy(req.file.filename).catch(() => undefined);
        }
        return res
            .status(400)
            .json((0, helpers_1.createResponseHelper)(false, {}, "ERROR.CLIENT.INVALID_JSON_FORMAT"));
    }
});
exports.updateClientProfileValidator = updateClientProfileValidator;
