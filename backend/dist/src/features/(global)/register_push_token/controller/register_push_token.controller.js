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
exports.registerPushTokenController = void 0;
const register_push_token_service_1 = require("../service/register_push_token.service");
const helpers_1 = require("../../../../global/helpers");
const registerPushTokenController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    try {
        const { uuid } = req.userPayload;
        const pushTokenData = req.body.pushTokenData;
        const token = (_a = pushTokenData.token) !== null && _a !== void 0 ? _a : pushTokenData.push_token;
        const deviceType = (_b = pushTokenData.deviceType) !== null && _b !== void 0 ? _b : pushTokenData.device_type;
        yield (0, register_push_token_service_1.registerPushTokenService)(uuid, token, deviceType);
        res
            .status(200)
            .json((0, helpers_1.createResponseHelper)(true, {}, "SUCCESS.TOKEN.REGISTERED"));
    }
    catch (error) {
        next(error);
    }
});
exports.registerPushTokenController = registerPushTokenController;
