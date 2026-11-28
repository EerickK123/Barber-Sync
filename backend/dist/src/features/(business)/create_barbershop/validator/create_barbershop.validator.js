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
exports.createBarbershopValidator = void 0;
const zod_1 = require("zod");
const helpers_1 = require("../../../../global/helpers");
const multer_1 = require("../../../../global/lib/multer");
const create_barbershop_service_1 = require("../service/create_barbershop.service");
const createBarbershopSchema = zod_1.z.object({
    barbershop_name: zod_1.z.string().trim().min(2).max(150),
    barbershop_phone: zod_1.z
        .string()
        .trim()
        .min(7)
        .max(20)
        .regex(/^[0-9+]+$/),
    barbershop_address: zod_1.z.string().trim().min(5).max(200),
    barbershop_description: zod_1.z
        .string()
        .trim()
        .max(500)
        .nullable()
        .optional()
        .transform((value) => value || null),
});
const createBarbershopValidator = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    try {
        const rawBody = typeof req.body.data === "string"
            ? JSON.parse(req.body.data)
            : (_a = req.body.data) !== null && _a !== void 0 ? _a : req.body;
        const input = rawBody && typeof rawBody === "object"
            ? (_b = rawBody.create_barbershop_data) !== null && _b !== void 0 ? _b : rawBody
            : rawBody;
        const result = createBarbershopSchema.safeParse(input);
        if (!result.success) {
            yield (0, create_barbershop_service_1.cleanupBarbershopUploads)(getUploadedFiles(req));
            res
                .status(400)
                .json((0, helpers_1.createResponseHelper)(false, {}, "ERROR.BARBERSHOP.INVALID_CREATE_DATA"));
            return;
        }
        const invalidFile = getUploadedFiles(req).find((file) => !(0, multer_1.isAllowedImageFile)(file.originalname, file.mimetype) ||
            file.size > multer_1.MAX_IMAGE_FILE_SIZE);
        if (invalidFile) {
            yield (0, create_barbershop_service_1.cleanupBarbershopUploads)(getUploadedFiles(req));
            res
                .status(400)
                .json((0, helpers_1.createResponseHelper)(false, {}, "ERROR.BARBERSHOP.INVALID_IMAGE"));
            return;
        }
        req.body = result.data;
        next();
    }
    catch (error) {
        yield (0, create_barbershop_service_1.cleanupBarbershopUploads)(getUploadedFiles(req));
        if (error instanceof SyntaxError) {
            res
                .status(400)
                .json((0, helpers_1.createResponseHelper)(false, {}, "ERROR.BARBERSHOP.INVALID_CREATE_DATA"));
            return;
        }
        next(error);
    }
});
exports.createBarbershopValidator = createBarbershopValidator;
const getUploadedFiles = (req) => {
    const files = req.files;
    return Object.values(files !== null && files !== void 0 ? files : {}).flat();
};
