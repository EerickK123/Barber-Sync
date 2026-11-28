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
exports.linkEmployeeToBarbershop = exports.updateBarbershopPrivateCode = exports.findBarbershopById = void 0;
const model_1 = require("../../../../global/db/model");
const findBarbershopById = (id) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.Barbershop.findByPk(id, { attributes: ["barbershop_id"] });
});
exports.findBarbershopById = findBarbershopById;
const updateBarbershopPrivateCode = (id, newCode, transaction) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.Barbershop.update({ barbershop_private_code: newCode }, { where: { barbershop_id: id }, transaction });
});
exports.updateBarbershopPrivateCode = updateBarbershopPrivateCode;
const linkEmployeeToBarbershop = (id, uuid, transaction) => __awaiter(void 0, void 0, void 0, function* () {
    const [, created] = yield model_1.Employee.findOrCreate({
        where: { employee_barbershop: id, employee_user: uuid },
        defaults: { employee_barbershop: id, employee_user: uuid },
        transaction,
    });
    return created;
});
exports.linkEmployeeToBarbershop = linkEmployeeToBarbershop;
