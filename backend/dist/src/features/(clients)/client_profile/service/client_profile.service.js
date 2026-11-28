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
exports.getClientProfileService = void 0;
const helpers_1 = require("../../../../global/helpers");
const client_profile_model_1 = require("../model/client_profile.model");
const getClientProfileService = (uuid) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const profile = yield (0, client_profile_model_1.getClientProfileByUuidModel)(uuid);
    if (!profile) {
        (0, helpers_1.throwErrorHelper)("ERROR.CLIENT.PROFILE_NOT_FOUND", 404);
    }
    return {
        name: profile.user_name,
        lastName: profile.user_lastname,
        email: profile.user_email,
        avatar: (_a = profile.user_avatar) !== null && _a !== void 0 ? _a : null,
        phone: profile.user_phone,
    };
});
exports.getClientProfileService = getClientProfileService;
