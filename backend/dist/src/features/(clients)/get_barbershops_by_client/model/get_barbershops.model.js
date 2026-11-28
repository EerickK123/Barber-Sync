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
exports.getBarbershopsByClient = void 0;
const model_1 = require("../../../../global/db/model");
const getBarbershopsByClient = (uuid) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.Barbershop.findAll({
        attributes: ["barbershop_name", "barbershop_code", "barbershop_cover_url", "barbershop_profile_url"],
        where: {
            barbershop_is_active: 1,
        },
        include: [
            {
                model: model_1.BarbershopByClient,
                as: "BarbershopClients",
                where: { bxc_client: uuid },
                attributes: [],
            },
        ],
    });
});
exports.getBarbershopsByClient = getBarbershopsByClient;
