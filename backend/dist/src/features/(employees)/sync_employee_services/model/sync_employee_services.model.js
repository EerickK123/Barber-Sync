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
exports.clearAndInsertEmployeeServices = exports.countValidBarbershopServices = exports.getEmployeeDataByUuid = void 0;
const model_1 = require("../../../../global/db/model");
const sequelize_1 = require("sequelize");
const getEmployeeDataByUuid = (uuid) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.Employee.findOne({
        where: { employee_user: uuid, employee_is_active: 1 },
        attributes: ["employee_id", "employee_barbershop"],
    });
});
exports.getEmployeeDataByUuid = getEmployeeDataByUuid;
const countValidBarbershopServices = (barbershopId, serviceIds) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.ServiceByBarbershop.count({
        where: {
            sxb_barbershop: barbershopId,
            sxb_id: { [sequelize_1.Op.in]: serviceIds },
        },
    });
});
exports.countValidBarbershopServices = countValidBarbershopServices;
const clearAndInsertEmployeeServices = (employeeId, serviceIds, transaction) => __awaiter(void 0, void 0, void 0, function* () {
    yield model_1.ServiceByEmployee.destroy({
        where: { sxe_employee: employeeId },
        transaction,
    });
    const bulkData = serviceIds.map((id) => ({
        sxe_employee: employeeId,
        sxe_service: id,
    }));
    yield model_1.ServiceByEmployee.bulkCreate(bulkData, { transaction });
    return true;
});
exports.clearAndInsertEmployeeServices = clearAndInsertEmployeeServices;
