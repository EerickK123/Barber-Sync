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
exports.refreshSessionController = void 0;
const helpers_1 = require("../../../../global/helpers");
const refresh_session_service_1 = require("../service/refresh_session.service");
const refreshSessionController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { refresh_token } = req.body;
        const device = (_a = req.headers["user-agent"]) !== null && _a !== void 0 ? _a : "unknown";
        const tokens = yield (0, refresh_session_service_1.refreshSessionService)(refresh_token, device);
        res.status(200).json((0, helpers_1.createResponseHelper)(true, { tokens }, "SUCCESS.SESSION.REFRESHED"));
    }
    catch (error) {
        next(error);
    }
});
exports.refreshSessionController = refreshSessionController;
