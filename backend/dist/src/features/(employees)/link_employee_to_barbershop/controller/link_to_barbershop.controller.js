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
exports.joinEmployeeToBarbershopByCodeController = void 0;
const link_to_barbershop_service_1 = require("../service/link_to_barbershop.service");
const helpers_1 = require("../../../../global/helpers");
const joinEmployeeToBarbershopByCodeController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const { barbershop_private_code } = req.body;
        const joined = yield (0, link_to_barbershop_service_1.joinEmployeeByPrivateCodeService)(uuid, barbershop_private_code);
        res
            .status(200)
            .json((0, helpers_1.createResponseHelper)(true, { joined }, "SUCCESS.BARBERSHOP.JOINED"));
    }
    catch (error) {
        next(error);
    }
});
exports.joinEmployeeToBarbershopByCodeController = joinEmployeeToBarbershopByCodeController;
