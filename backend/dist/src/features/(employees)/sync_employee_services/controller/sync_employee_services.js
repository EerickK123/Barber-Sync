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
exports.syncEmployeeServicesController = void 0;
const sync_employee_services_service_1 = require("../service/sync_employee_services.service");
const helpers_1 = require("../../../../global/helpers");
const syncEmployeeServicesController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const { service_ids } = req.body;
        const result = yield (0, sync_employee_services_service_1.syncEmployeeServicesService)(uuid, service_ids);
        res
            .status(200)
            .json((0, helpers_1.createResponseHelper)(true, { Services_sync: result }, "SUCCESS.EMPLOYEE_SERVICES.SYNCED"));
    }
    catch (error) {
        next(error);
    }
});
exports.syncEmployeeServicesController = syncEmployeeServicesController;
