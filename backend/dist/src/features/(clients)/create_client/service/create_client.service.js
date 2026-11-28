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
exports.createClientService = void 0;
const create_user_1 = require("../../../(global)/create_user");
const auth_service_1 = require("../../../(global)/auth/service/auth.service");
const helpers_1 = require("../../../../global/helpers");
const create_client_model_1 = require("../model/create_client.model");
const uuid_1 = require("uuid");
const global_types_1 = require("../../../../global/types/global-types");
const createClientService = (createClientData, origin, device, file) => __awaiter(void 0, void 0, void 0, function* () {
    const { user_email, user_password, user_lastname, user_name, user_phone } = createClientData;
    const insertData = {
        uuid: (0, uuid_1.v4)(),
        user_role: global_types_1.UserRole.client,
        user_email,
        user_password,
        user_lastname,
        user_name,
        user_phone,
    };
    const newUser = yield (0, create_user_1.createUserService)(insertData, file);
    const userUuid = newUser.getDataValue("uuid");
    if (!userUuid) {
        (0, helpers_1.throwErrorHelper)("ERROR.CLIENT.USER_UUID_NOT_FOUND", 500);
    }
    yield (0, create_client_model_1.insertClient)(userUuid);
    const credentials = {
        email: createClientData.user_email,
        password: createClientData.user_password,
    };
    return yield (0, auth_service_1.authService)(credentials, origin, device);
});
exports.createClientService = createClientService;
