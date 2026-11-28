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
exports.authService = void 0;
const auth_model_1 = require("../model/auth.model");
const helpers_1 = require("../../../../global/helpers");
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const global_types_1 = require("../../../../global/types/global-types");
const refresh_session_service_1 = require("../../refresh_session/service/refresh_session.service");
const ROLE_BY_ORIGIN_MAP = {
    [global_types_1.AppOrigin.ADMIN]: [global_types_1.UserRole.AppAdmin],
    [global_types_1.AppOrigin.BUSINESS]: [global_types_1.UserRole.BusinessAdmin, global_types_1.UserRole.Employee],
    [global_types_1.AppOrigin.CLIENT]: [global_types_1.UserRole.client],
};
const authService = (_a, origin_1, device_1) => __awaiter(void 0, [_a, origin_1, device_1], void 0, function* ({ email, password }, origin, device) {
    const user = yield (0, auth_model_1.getUserByEmail)(email);
    if (!user)
        (0, helpers_1.throwErrorHelper)("ERROR.AUTH.INVALID_CREDENTIALS", 401);
    const userData = user.dataValues;
    if (!ROLE_BY_ORIGIN_MAP[origin].includes(userData.user_role)) {
        (0, helpers_1.throwErrorHelper)("ERROR.AUTH.ROLE_NOT_AUTHORIZED", 403);
    }
    const isValidPassword = yield bcrypt_1.default.compare(password, userData.user_password);
    if (!isValidPassword)
        (0, helpers_1.throwErrorHelper)("ERROR.AUTH.INVALID_CREDENTIALS", 401);
    const accessToken = generateAccessToken(userData.uuid, userData.user_role, userData.user_name, userData.user_lastname);
    const refreshToken = (0, refresh_session_service_1.generateRefreshToken)();
    yield (0, refresh_session_service_1.saveRefreshToken)(userData.uuid, device, refreshToken);
    return { access_token: accessToken, refresh_token: refreshToken };
});
exports.authService = authService;
const generateAccessToken = (uuid, role, user_name, user_lastname) => {
    const secretKey = process.env.JWT_SECRET;
    if (!secretKey)
        (0, helpers_1.throwErrorHelper)("ERROR.LOGIN.SERVER_ENV_MISSING", 500);
    return jsonwebtoken_1.default.sign({ uuid, user_role: role, user_name, user_lastname }, secretKey, { expiresIn: "1h" });
};
