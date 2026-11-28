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
exports.syncEmployeeServicesService = void 0;
const sync_employee_services_model_1 = require("../model/sync_employee_services.model");
const helpers_1 = require("../../../../global/helpers");
const db_config_1 = require("../../../../global/db/config/db-config");
const syncEmployeeServicesService = (uuid, service_ids) => __awaiter(void 0, void 0, void 0, function* () {
    // 1. Verificar identidad del empleado
    const employee = yield (0, sync_employee_services_model_1.getEmployeeDataByUuid)(uuid);
    if (!employee) {
        (0, helpers_1.throwErrorHelper)("ERROR.EMPLOYEE.NOT_FOUND", 404);
    }
    const employeeId = employee === null || employee === void 0 ? void 0 : employee.get("employee_id");
    const barbershopId = employee === null || employee === void 0 ? void 0 : employee.get("employee_barbershop");
    const validCount = yield (0, sync_employee_services_model_1.countValidBarbershopServices)(barbershopId, service_ids);
    if (validCount !== service_ids.length) {
        (0, helpers_1.throwErrorHelper)("ERROR.SERVICES.INVALID_FOR_BARBERSHOP", 403);
    }
    const transaction = yield db_config_1.db_pool.transaction();
    try {
        yield (0, sync_employee_services_model_1.clearAndInsertEmployeeServices)(employeeId, service_ids, transaction);
        yield transaction.commit();
        return true;
    }
    catch (error) {
        yield transaction.rollback();
        throw error;
    }
});
exports.syncEmployeeServicesService = syncEmployeeServicesService;
