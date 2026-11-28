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
exports.getClientProfileController = void 0;
const client_profile_service_1 = require("../service/client_profile.service");
const helpers_1 = require("../../../../global/helpers");
const getClientProfileController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const profileData = yield (0, client_profile_service_1.getClientProfileService)(uuid);
        res
            .status(200)
            .json((0, helpers_1.createResponseHelper)(true, { profile: profileData }, "SUCCESS.CLIENT.PROFILE_RECOVERED"));
    }
    catch (error) {
        next(error);
    }
});
exports.getClientProfileController = getClientProfileController;
