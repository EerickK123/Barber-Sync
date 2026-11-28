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
exports.OnboardingStatusService = void 0;
const onboarding_status_model_1 = require("../model/onboarding_status.model");
const OnboardingStatusService = (uuid) => __awaiter(void 0, void 0, void 0, function* () {
    const status = {
        barbershopJoined: false,
        syncServices: false,
    };
    const employee = yield (0, onboarding_status_model_1.checkEmployeeBarbershopLink)(uuid);
    console.log(employee);
    if (!employee) {
        return status;
    }
    status.barbershopJoined = true;
    const employeeId = employee.dataValues.employee_id;
    console.log(employeeId);
    const servicesCount = yield (0, onboarding_status_model_1.checkEmployeeServicesCount)(employeeId);
    if (servicesCount > 0) {
        status.syncServices = true;
    }
    return status;
});
exports.OnboardingStatusService = OnboardingStatusService;
