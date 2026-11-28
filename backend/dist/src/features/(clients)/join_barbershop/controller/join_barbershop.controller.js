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
exports.joinBarbershopByCodeController = void 0;
const join_barbershop_service_1 = require("../service/join_barbershop.service");
const helpers_1 = require("../../../../global/helpers");
const joinBarbershopByCodeController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const { barbershop_code } = req.body;
        const result = yield (0, join_barbershop_service_1.joinBarbershopByCodeService)(uuid, barbershop_code);
        res
            .status(200)
            .json((0, helpers_1.createResponseHelper)(true, { joined: result }, "SUCCESS.BARBERSHOP.JOINED"));
    }
    catch (error) {
        next(error);
    }
});
exports.joinBarbershopByCodeController = joinBarbershopByCodeController;
