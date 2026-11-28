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
exports.authController = void 0;
const auth_service_1 = require("../service/auth.service");
const helpers_1 = require("../../../../global/helpers");
const authController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { email, password } = req.body;
        const tokensService = yield (0, auth_service_1.authService)({ email, password }, req.headers["x-app-origin"], (_a = req.headers["user-agent"]) !== null && _a !== void 0 ? _a : "unknown");
        res
            .status(200)
            .json((0, helpers_1.createResponseHelper)(true, { tokens: tokensService }, "SUCCESS.LOGIN.AUTHENTICATED"));
    }
    catch (error) {
        next(error);
    }
});
exports.authController = authController;
