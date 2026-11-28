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
exports.joinEmployeeByPrivateCodeService = void 0;
const link_to_barbershop_model_1 = require("../model/link_to_barbershop.model");
const helpers_1 = require("../../../../global/helpers");
const db_config_1 = require("../../../../global/db/config/db-config");
const joinEmployeeByPrivateCodeService = (employee_uuid, private_code) => __awaiter(void 0, void 0, void 0, function* () {
    const barbershop_id = parseInt(private_code.split("-C")[1], 10);
    const barbershop = yield (0, link_to_barbershop_model_1.findBarbershopById)(barbershop_id);
    if (!barbershop)
        (0, helpers_1.throwErrorHelper)("ERROR.BARBERSHOP.NOT_FOUND", 404);
    const transaction = yield db_config_1.db_pool.transaction();
    try {
        const created = yield (0, link_to_barbershop_model_1.linkEmployeeToBarbershop)(barbershop_id, employee_uuid, transaction);
        if (!created) {
            yield transaction.rollback();
            (0, helpers_1.throwErrorHelper)("ERROR.EMPLOYEE.ALREADY_LINKED", 409);
        }
        yield rotatePrivateCode(barbershop_id, transaction);
        yield transaction.commit();
        return created;
    }
    catch (error) {
        yield transaction.rollback().catch(() => undefined);
        throw error;
    }
});
exports.joinEmployeeByPrivateCodeService = joinEmployeeByPrivateCodeService;
const generatePrivateCode = (barbershopId) => {
    const characters = {
        alphaNumerics: "0123456789ABDEFGHIJKLMNOPQRSTUVWXYZ",
        letters: "ABDEFGHIJKLMNOPQRSTUVWXYZ",
    };
    const randomCharacter = (str) => str.charAt(Math.floor(Math.random() * str.length));
    const randomLetter = randomCharacter(characters.letters);
    const numberBlock = Math.floor(Math.random() * 1000)
        .toString()
        .padStart(3, "0");
    const alphaNumericBlock = Array.from({ length: 3 }, () => randomCharacter(characters.alphaNumerics)).join("");
    const mixedBlock = Math.floor(Math.random() * 10).toString() +
        randomCharacter(characters.alphaNumerics) +
        randomCharacter(characters.letters);
    return `${randomLetter}-${numberBlock}-${alphaNumericBlock}-${mixedBlock}-C${barbershopId}`;
};
const rotatePrivateCode = (id, transaction) => __awaiter(void 0, void 0, void 0, function* () {
    const newCode = generatePrivateCode(id);
    yield (0, link_to_barbershop_model_1.updateBarbershopPrivateCode)(id, newCode, transaction);
});
