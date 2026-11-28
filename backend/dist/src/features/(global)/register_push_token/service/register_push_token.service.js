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
exports.registerPushTokenService = void 0;
const register_push_token_model_1 = require("../model/register_push_token.model");
const registerPushTokenService = (user_uuid, token, deviceType) => __awaiter(void 0, void 0, void 0, function* () {
    return yield (0, register_push_token_model_1.upsertPushToken)(user_uuid, token, deviceType);
});
exports.registerPushTokenService = registerPushTokenService;
