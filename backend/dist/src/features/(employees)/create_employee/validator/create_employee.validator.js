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
exports.createEmployeeValidator = void 0;
const helpers_1 = require("../../../../global/helpers");
const create_user_1 = require("../../../(global)/create_user");
const cloudinary_1 = require("cloudinary");
const createEmployeeValidator = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const rawData = typeof req.body.data === "string"
            ? JSON.parse(req.body.data)
            : req.body.data || req.body;
        const clientData = (rawData === null || rawData === void 0 ? void 0 : rawData.create_client_data) || rawData;
        const result = create_user_1.createUserSchema.safeParse(clientData);
        if (!result.success) {
            if (req.file && req.file.filename) {
                yield cloudinary_1.v2.uploader.destroy(req.file.filename);
            }
            return res
                .status(400)
                .json((0, helpers_1.createResponseHelper)(false, {}, `ERROR.CREATE_CLIENT.INVALID_DATA`));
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
exports.createEmployeeValidator = createEmployeeValidator;
