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
exports.createAdminService = void 0;
const create_user_1 = require("../../../(global)/create_user");
const auth_service_1 = require("../../../(global)/auth/service/auth.service");
const helpers_1 = require("../../../../global/helpers");
const global_types_1 = require("../../../../global/types/global-types");
const create_business_admin_model_1 = require("../model/create_business_admin.model");
const uuid_1 = require("uuid");
const createAdminService = (createAdminData, origin, device, file) => __awaiter(void 0, void 0, void 0, function* () {
    const { user_email, user_password, user_lastname, user_name, user_phone, admin_phone_alt, } = createAdminData;
    const insertData = {
        uuid: (0, uuid_1.v4)(),
        user_role: global_types_1.UserRole.BusinessAdmin,
        user_email,
        user_password,
        user_lastname,
        user_name,
        user_phone,
    };
    const newUser = yield (0, create_user_1.createUserService)(insertData, file);
    const userUuid = newUser.getDataValue("uuid");
    if (!userUuid) {
        (0, helpers_1.throwErrorHelper)("ERROR.ADMIN.USER_UUID_NOT_FOUND", 500);
    }
    yield (0, create_business_admin_model_1.insertAdmin)(userUuid, admin_phone_alt);
    const credentials = {
        email: user_email,
        password: user_password,
    };
    return yield (0, auth_service_1.authService)(credentials, origin, device);
});
exports.createAdminService = createAdminService;
