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
exports.upsertRefreshToken = exports.updateTokenById = exports.findUserForToken = exports.findActiveTokensByDevice = void 0;
const sequelize_1 = require("sequelize");
const model_1 = require("../../../../global/db/model");
const findActiveTokensByDevice = (device, currentDatetimeStr) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.RefreshToken.findAll({
        where: {
            rt_device: device,
            // La comparación de strings en formato YYYY-MM-DD HH:mm funciona perfectamente en MySQL
            rt_expires_at: { [sequelize_1.Op.gt]: currentDatetimeStr },
        },
        raw: true, // Crucial para retornar POJOs y no instancias de Sequelize
    });
});
exports.findActiveTokensByDevice = findActiveTokensByDevice;
const findUserForToken = (uuid) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.User.findOne({
        where: { uuid },
        attributes: ["uuid", "user_role", "user_name", "user_lastname"],
        raw: true,
    });
});
exports.findUserForToken = findUserForToken;
const updateTokenById = (tokenId, previousTokenHash, newTokenHash, newExpiresAtStr) => __awaiter(void 0, void 0, void 0, function* () {
    const token = yield model_1.RefreshToken.findOne({
        where: { rt_id: tokenId, rt_token: previousTokenHash },
    });
    if (!token)
        return [0];
    return yield model_1.RefreshToken.update({
        rt_token: newTokenHash,
        rt_expires_at: newExpiresAtStr,
    }, { where: { rt_id: tokenId } });
});
exports.updateTokenById = updateTokenById;
const upsertRefreshToken = (userUuid, device, tokenHash, expiresAtStr) => __awaiter(void 0, void 0, void 0, function* () {
    const existing = yield model_1.RefreshToken.findOne({
        where: { rt_user: userUuid, rt_device: device },
    });
    if (existing) {
        return yield existing.update({
            rt_token: tokenHash,
            rt_expires_at: expiresAtStr,
        });
    }
    return yield model_1.RefreshToken.create({
        rt_user: userUuid,
        rt_token: tokenHash,
        rt_device: device,
        rt_expires_at: expiresAtStr,
    });
});
exports.upsertRefreshToken = upsertRefreshToken;
