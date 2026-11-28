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
exports.updateClientProfileController = void 0;
const update_client_profile_service_1 = require("../service/update_client_profile.service");
const helpers_1 = require("../../../../global/helpers");
const updateClientProfileController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const file = req.file;
        const rawData = typeof req.body.data === "string"
            ? JSON.parse(req.body.data)
            : req.body.data;
        const profileData = rawData === null || rawData === void 0 ? void 0 : rawData["update-profile"];
        const isUpdated = yield (0, update_client_profile_service_1.updateClientProfileService)(uuid, profileData, file);
        res.status(200).json((0, helpers_1.createResponseHelper)(true, { updated: isUpdated }, "SUCCESS.CLIENT.PROFILE_UPDATED"));
    }
    catch (error) {
        next(error);
    }
});
exports.updateClientProfileController = updateClientProfileController;
