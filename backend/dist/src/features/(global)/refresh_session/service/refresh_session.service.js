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
exports.refreshSessionService = exports.saveRefreshToken = exports.hashRefreshToken = exports.generateRefreshToken = void 0;
const crypto_1 = __importDefault(require("crypto"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const dayjs_1 = __importDefault(require("../../../../global/lib/dayjs"));
const helpers_1 = require("../../../../global/helpers");
const refresh_session_model_1 = require("../model/refresh_session.model");
// ── Helpers exportados para reusar en auth.service al hacer login ─────────────
const generateRefreshToken = () => {
    return crypto_1.default.randomBytes(64).toString("hex");
};
exports.generateRefreshToken = generateRefreshToken;
const hashRefreshToken = (token) => __awaiter(void 0, void 0, void 0, function* () {
    return yield bcrypt_1.default.hash(token, 12);
});
exports.hashRefreshToken = hashRefreshToken;
const saveRefreshToken = (userUuid, device, plainToken) => __awaiter(void 0, void 0, void 0, function* () {
    const tokenHash = yield (0, exports.hashRefreshToken)(plainToken);
    const expiresAtStr = (0, dayjs_1.default)().add(30, "day").format("YYYY-MM-DD HH:mm");
    yield (0, refresh_session_model_1.upsertRefreshToken)(userUuid, device, tokenHash, expiresAtStr);
});
exports.saveRefreshToken = saveRefreshToken;
const refreshSessionService = (incomingRefreshToken, device) => __awaiter(void 0, void 0, void 0, function* () {
    const currentDatetimeStr = (0, dayjs_1.default)().format("YYYY-MM-DD HH:mm");
    const activeTokens = yield (0, refresh_session_model_1.findActiveTokensByDevice)(device, currentDatetimeStr);
    let matchedToken = null;
    for (const row of activeTokens) {
        const isMatch = yield bcrypt_1.default.compare(incomingRefreshToken, row.rt_token);
        if (isMatch) {
            matchedToken = row;
            break;
        }
    }
    if (!matchedToken) {
        (0, helpers_1.throwErrorHelper)("ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN", 401);
    }
    const userUuid = matchedToken.rt_user;
    const user = yield (0, refresh_session_model_1.findUserForToken)(userUuid);
    if (!user) {
        (0, helpers_1.throwErrorHelper)("ERROR.REFRESH.USER_NOT_FOUND", 404);
    }
    const newRefreshToken = (0, exports.generateRefreshToken)();
    const newTokenHash = yield (0, exports.hashRefreshToken)(newRefreshToken);
    const newExpiresAtStr = (0, dayjs_1.default)().add(30, "day").format("YYYY-MM-DD HH:mm");
    const [updatedCount] = yield (0, refresh_session_model_1.updateTokenById)(matchedToken.rt_id, matchedToken.rt_token, newTokenHash, newExpiresAtStr);
    if (updatedCount < 1) {
        (0, helpers_1.throwErrorHelper)("ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN", 401);
    }
    const secretKey = process.env.JWT_SECRET;
    if (!secretKey) {
        (0, helpers_1.throwErrorHelper)("ERROR.SERVER.ENV_MISSING", 500);
    }
    const newAccessToken = jsonwebtoken_1.default.sign({
        uuid: user.uuid,
        user_role: user.user_role,
        user_name: user.user_name,
        user_lastname: user.user_lastname,
    }, secretKey, { expiresIn: "1h" });
    return {
        access_token: newAccessToken,
        refresh_token: newRefreshToken,
    };
});
exports.refreshSessionService = refreshSessionService;
