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
exports.getBarbershopServicesByEmployeeUuid = void 0;
const model_1 = require("../../../../global/db/model");
const getBarbershopServicesByEmployeeUuid = (employee_uuid) => __awaiter(void 0, void 0, void 0, function* () {
    const employee = yield model_1.Employee.findOne({
        where: { employee_user: employee_uuid, employee_is_active: 1 },
        attributes: ["employee_barbershop"],
    });
    if (!employee)
        return null;
    const barbershopId = employee.get("employee_barbershop");
    const services = yield model_1.ServiceByBarbershop.findAll({
        where: { sxb_barbershop: barbershopId },
        attributes: ["sxb_id", "sxb_service_name"],
    });
    return services;
});
exports.getBarbershopServicesByEmployeeUuid = getBarbershopServicesByEmployeeUuid;
