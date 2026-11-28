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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanupBarbershopUploads = exports.createBarbershopService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const cloudinary_1 = require("cloudinary");
const db_config_1 = require("../../../../global/db/config/db-config");
const helpers_1 = require("../../../../global/helpers");
const create_barbershop_model_1 = require("../model/create_barbershop.model");
const CODE_GENERATION_ATTEMPTS = 5;
const PUBLIC_CODE_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const PRIVATE_CODE_LETTERS = "ABDEFGHIJKLMNOPQRSTUVWXYZ";
const PRIVATE_CODE_ALPHANUMERICS = "0123456789ABDEFGHIJKLMNOPQRSTUVWXYZ";
const createBarbershopService = (adminUserUuid, data, profileUrl, coverUrl) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    const adminId = yield (0, create_barbershop_model_1.findAdminIdByUserUuid)(adminUserUuid);
    if (adminId === null) {
        return (0, helpers_1.throwErrorHelper)("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
    }
    for (let attempt = 1; attempt <= CODE_GENERATION_ATTEMPTS; attempt++) {
        const transaction = yield db_config_1.db_pool.transaction();
        try {
            const barbershopData = {
                barbershop_admin: adminId,
                barbershop_name: data.barbershop_name,
                barbershop_phone: data.barbershop_phone,
                barbershop_code: generatePublicCode(),
                barbershop_private_code: generatePrivateCode(0),
                barbershop_address: data.barbershop_address,
                barbershop_description: (_a = data.barbershop_description) !== null && _a !== void 0 ? _a : null,
                barbershop_profile_url: profileUrl,
                barbershop_cover_url: coverUrl,
            };
            const barbershop = yield (0, create_barbershop_model_1.insertBarbershop)(barbershopData, transaction);
            const barbershopId = barbershop.getDataValue("barbershop_id");
            const privateCode = generatePrivateCode(barbershopId);
            yield barbershop.update({ barbershop_private_code: privateCode }, { transaction });
            yield transaction.commit();
            return {
                id: barbershopId,
                name: barbershopData.barbershop_name,
                phone: barbershopData.barbershop_phone,
                code: barbershopData.barbershop_code,
                privateCode,
                address: barbershopData.barbershop_address,
                description: (_b = barbershopData.barbershop_description) !== null && _b !== void 0 ? _b : null,
                profileUrl,
                coverUrl,
            };
        }
        catch (error) {
            yield transaction.rollback().catch(() => undefined);
            if (!isUniqueConstraintError(error))
                throw error;
            if (attempt === CODE_GENERATION_ATTEMPTS) {
                return (0, helpers_1.throwErrorHelper)("ERROR.BARBERSHOP.CODE_GENERATION_FAILED", 503);
            }
        }
    }
    return (0, helpers_1.throwErrorHelper)("ERROR.BARBERSHOP.CODE_GENERATION_FAILED", 503);
});
exports.createBarbershopService = createBarbershopService;
const generatePublicCode = () => {
    const letters = Array.from({ length: 3 }, () => randomCharacter(PUBLIC_CODE_LETTERS)).join("");
    const digits = crypto_1.default.randomInt(0, 1000).toString().padStart(3, "0");
    return `${letters}-${digits}`;
};
const generatePrivateCode = (barbershopId) => {
    const firstLetter = randomCharacter(PRIVATE_CODE_LETTERS);
    const numberBlock = crypto_1.default.randomInt(0, 1000).toString().padStart(3, "0");
    const alphaNumericBlock = Array.from({ length: 3 }, () => randomCharacter(PRIVATE_CODE_ALPHANUMERICS)).join("");
    const mixedBlock = `${crypto_1.default.randomInt(0, 10)}${randomCharacter(PRIVATE_CODE_ALPHANUMERICS)}${randomCharacter(PRIVATE_CODE_LETTERS)}`;
    return `${firstLetter}-${numberBlock}-${alphaNumericBlock}-${mixedBlock}-C${barbershopId}`;
};
const randomCharacter = (characters) => characters.charAt(crypto_1.default.randomInt(0, characters.length));
const isUniqueConstraintError = (error) => typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "SequelizeUniqueConstraintError";
const cleanupBarbershopUploads = (files) => __awaiter(void 0, void 0, void 0, function* () {
    for (const file of files) {
        if (!file.filename)
            continue;
        try {
            const result = yield cloudinary_1.v2.uploader.destroy(file.filename, {
                resource_type: "image",
                invalidate: true,
            });
            if (result.result !== "ok" && result.result !== "not found") {
                console.error(`No se pudo limpiar imagen de barberia ${file.filename}: ${result.result}`);
            }
        }
        catch (error) {
            console.error(`Error al limpiar imagen de barberia ${file.filename}:`, error);
        }
    }
});
exports.cleanupBarbershopUploads = cleanupBarbershopUploads;
