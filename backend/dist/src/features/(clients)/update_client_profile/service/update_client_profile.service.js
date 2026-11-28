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
exports.updateClientProfileService = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const cloudinary_1 = require("cloudinary");
const helpers_1 = require("../../../../global/helpers");
const update_client_profile_model_1 = require("../model/update_client_profile.model");
const updateClientProfileService = (uuid, profileData, file) => __awaiter(void 0, void 0, void 0, function* () {
    const info = profileData.profile_info;
    const dbPayload = Object.assign(Object.assign(Object.assign(Object.assign({}, (info.name !== undefined ? { user_name: info.name } : {})), (info.lastName !== undefined ? { user_lastname: info.lastName } : {})), (info.email !== undefined ? { user_email: info.email } : {})), (info.phone !== undefined ? { user_phone: info.phone } : {}));
    // 1. Obtenemos la info del usuario a través del Model (Separación de responsabilidades)
    const currentUser = yield (0, update_client_profile_model_1.findUserByUuidModel)(uuid);
    if (!currentUser) {
        if (file)
            yield cleanupCloudinaryFile(file);
        (0, helpers_1.throwErrorHelper)("ERROR.CLIENT.USER_NOT_FOUND", 404);
    }
    const { currentPassword, newPassword } = info;
    // 2. Lógica de Contraseñas
    if (currentPassword && newPassword) {
        const dbPasswordHash = currentUser.getDataValue("user_password");
        const isPasswordValid = yield bcrypt_1.default.compare(currentPassword, dbPasswordHash);
        if (!isPasswordValid) {
            if (file)
                yield cleanupCloudinaryFile(file); // Rollback en Cloudinary
            (0, helpers_1.throwErrorHelper)("ERROR.CLIENT.INVALID_CURRENT_PASSWORD", 400);
        }
        dbPayload.user_password = yield bcrypt_1.default.hash(newPassword, 12);
    }
    // 3. Preparación del Avatar con Multer-Cloudinary
    const oldAvatarUrl = currentUser.getDataValue("user_avatar");
    if (file) {
        // Multer-storage-cloudinary guarda la URL segura directamente en file.path
        dbPayload.user_avatar = file.path;
    }
    try {
        // 4. Actualización en Base de Datos
        const isUpdated = yield (0, update_client_profile_model_1.updateClientProfileModel)(uuid, dbPayload);
        if (!isUpdated) {
            (0, helpers_1.throwErrorHelper)("ERROR.CLIENT.UPDATE_FAILED_OR_NOT_FOUND", 404);
        }
        // --- ÉXITO ---
        // Si la BD se actualizó y hay un archivo viejo en Cloudinary, lo destruimos
        if (file && oldAvatarUrl && oldAvatarUrl.includes("cloudinary.com")) {
            yield deleteOldCloudinaryFile(oldAvatarUrl);
        }
        return isUpdated;
    }
    catch (error) {
        // --- ERROR / ROLLBACK ---
        if (file) {
            yield cleanupCloudinaryFile(file);
        }
        throw error;
    }
});
exports.updateClientProfileService = updateClientProfileService;
// ============================================================
// FUNCIONES AUXILIARES PARA CLOUDINARY
// ============================================================
/**
 * Rollback: Elimina el archivo recién subido si algo falla.
 * Multer-storage-cloudinary guarda el `public_id` directamente en `file.filename`.
 */
const cleanupCloudinaryFile = (file) => __awaiter(void 0, void 0, void 0, function* () {
    if (file.filename) {
        try {
            yield cloudinary_1.v2.uploader.destroy(file.filename);
            console.log(`[ROLLBACK] Archivo nuevo eliminado de Cloudinary: ${file.filename}`);
        }
        catch (err) {
            console.error(`[ROLLBACK ERROR] No se pudo eliminar el archivo huérfano de Cloudinary: ${file.filename}`, err);
        }
    }
});
/**
 * Limpieza: Extrae el `public_id` de la URL vieja y lo borra de Cloudinary.
 */
const deleteOldCloudinaryFile = (oldUrl) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const publicId = extractCloudinaryPublicId(oldUrl);
        if (publicId) {
            yield cloudinary_1.v2.uploader.destroy(publicId);
            console.log(`[CLEANUP] Viejo avatar eliminado de Cloudinary: ${publicId}`);
        }
    }
    catch (err) {
        console.warn(`[CLEANUP WARNING] No se pudo borrar la imagen vieja en Cloudinary:`, err);
    }
});
/**
 * Utilidad para sacar el public_id de la URL.
 * Busca la raíz de tus carpetas ("barbernow") y quita la extensión.
 */
const extractCloudinaryPublicId = (url) => {
    const parts = url.split("/");
    const startIndex = parts.findIndex((p) => p === "barbernow"); // Tu carpeta raíz según tu config de Multer
    if (startIndex === -1)
        return null;
    const fileWithExtension = parts.slice(startIndex).join("/");
    const lastDotIndex = fileWithExtension.lastIndexOf(".");
    // Si hay un punto, cortamos la extensión. Si no, devolvemos el string completo.
    return lastDotIndex !== -1
        ? fileWithExtension.substring(0, lastDotIndex)
        : fileWithExtension;
};
