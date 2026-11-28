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
exports.getBarbershopServicesListService = void 0;
const get_barbershop_services_model_1 = require("../model/get_barbershop_services.model");
const helpers_1 = require("../../../../global/helpers");
const getBarbershopServicesListService = (employee_uuid) => __awaiter(void 0, void 0, void 0, function* () {
    const rawServices = yield (0, get_barbershop_services_model_1.getBarbershopServicesByEmployeeUuid)(employee_uuid);
    if (!rawServices) {
        (0, helpers_1.throwErrorHelper)("ERROR.EMPLOYEE.NOT_FOUND_OR_INACTIVE", 404);
    }
    const services = rawServices;
    const processedServices = services.map((service) => ({
        id: service.get("sxb_id"),
        name: service.get("sxb_service_name"),
    }));
    return processedServices;
});
exports.getBarbershopServicesListService = getBarbershopServicesListService;
