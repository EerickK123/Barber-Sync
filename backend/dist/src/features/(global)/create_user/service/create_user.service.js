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
exports.createUserService = void 0;
const uuid_1 = require("uuid");
const create_user_model_1 = require("../model/create_user.model");
const helpers_1 = require("../../../../global/helpers");
const bcrypt_1 = __importDefault(require("bcrypt"));
const createUserService = (userData, file) => __awaiter(void 0, void 0, void 0, function* () {
    // Si el servicio padre ya generó un UUID, lo usamos; de lo contrario, creamos uno nuevo
    const user_uuid = userData.uuid || (0, uuid_1.v4)();
    const passwordHashed = yield bcrypt_1.default.hash(userData.user_password, 12);
    const avatarUrl = buildAvatarUrl(file);
    const data = {
        uuid: user_uuid,
        user_role: userData.user_role,
        user_name: userData.user_name,
        user_lastname: userData.user_lastname,
        user_email: userData.user_email,
        user_phone: userData.user_phone,
        user_password: passwordHashed,
        user_avatar: avatarUrl,
    };
    const [user, created] = yield (0, create_user_model_1.findOrCreateUser)(data);
    if (!created) {
        (0, helpers_1.throwErrorHelper)("ERROR.CREATE_USER.EMAIL_ALREADY_EXISTS", 400);
    }
    return user;
});
exports.createUserService = createUserService;
const buildAvatarUrl = (file) => {
    if (!file)
        return null;
    if (file.path)
        return file.path;
    return null;
};
