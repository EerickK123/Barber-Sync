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
exports.joinClientToBarbershopByCode = void 0;
const model_1 = require("../../../../global/db/model");
const joinClientToBarbershopByCode = (_a) => __awaiter(void 0, [_a], void 0, function* ({ barbershop_code, uuid, }) {
    const barbershop = yield model_1.Barbershop.findOne({
        where: { barbershop_code },
        attributes: ["barbershop_id"],
    });
    if (!barbershop) {
        return null;
    }
    const barbershopId = barbershop.get("barbershop_id");
    const [_, created] = yield model_1.BarbershopByClient.findOrCreate({
        where: {
            bxc_barbershop: barbershopId,
            bxc_client: uuid,
        },
        defaults: {
            bxc_barbershop: barbershopId,
            bxc_client: uuid,
        },
    });
    return created;
});
exports.joinClientToBarbershopByCode = joinClientToBarbershopByCode;
