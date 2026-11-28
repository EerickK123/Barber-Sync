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
exports.getAllBarbershopInfoController = void 0;
const barbershop_profile_service_1 = require("../service/barbershop_profile.service");
const helpers_1 = require("../../../../global/helpers");
const getAllBarbershopInfoController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { barbershop_code } = req.body;
        const { uuid } = req.userPayload;
        const barbershopData = yield (0, barbershop_profile_service_1.getAllBarbershopInfoService)(barbershop_code, uuid);
        res
            .status(200)
            .json((0, helpers_1.createResponseHelper)(true, { data: barbershopData }, "SUCCESS.BARBERSHOPS.PROFILE_RECOVERED"));
    }
    catch (error) {
        next(error);
    }
});
exports.getAllBarbershopInfoController = getAllBarbershopInfoController;
