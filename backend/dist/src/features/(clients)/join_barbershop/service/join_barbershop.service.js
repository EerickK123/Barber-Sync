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
exports.joinBarbershopByCodeService = void 0;
const join_barbershop_model_1 = require("../model/join_barbershop.model");
const helpers_1 = require("../../../../global/helpers");
const joinBarbershopByCodeService = (uuid, code) => __awaiter(void 0, void 0, void 0, function* () {
    const result = yield (0, join_barbershop_model_1.joinClientToBarbershopByCode)({
        barbershop_code: code,
        uuid: uuid,
    });
    if (result === null) {
        (0, helpers_1.throwErrorHelper)("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }
    if (result === false) {
        (0, helpers_1.throwErrorHelper)("ERROR.BARBERSHOP.ALREADY_JOINED", 409);
    }
    return result;
});
exports.joinBarbershopByCodeService = joinBarbershopByCodeService;
