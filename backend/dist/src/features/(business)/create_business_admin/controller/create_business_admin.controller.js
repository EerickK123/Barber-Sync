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
exports.createAdminController = void 0;
const create_business_admin_service_1 = require("../service/create_business_admin.service");
const helpers_1 = require("../../../../global/helpers");
const cloudinary_1 = require("cloudinary");
const createAdminController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const file = req.file;
        const origin = req.headers["x-app-origin"];
        const device = req.headers["user-agent"] || "unknown";
        const rawData = typeof req.body.data === "string"
            ? JSON.parse(req.body.data)
            : req.body.data || req.body;
        const adminData = (rawData === null || rawData === void 0 ? void 0 : rawData.create_admin_data) || rawData;
        const authResult = yield (0, create_business_admin_service_1.createAdminService)(adminData, origin, device, file);
        res
            .status(201)
            .json((0, helpers_1.createResponseHelper)(true, { tokens: authResult }, "SUCCESS.ADMIN.CREATED"));
    }
    catch (error) {
        if (req.file && req.file.filename) {
            try {
                yield cloudinary_1.v2.uploader.destroy(req.file.filename);
            }
            catch (cloudinaryError) {
                console.error("No se pudo borrar el archivo fantasma de Cloudinary:", cloudinaryError);
            }
        }
        next(error);
    }
});
exports.createAdminController = createAdminController;
