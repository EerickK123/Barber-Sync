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
exports.getEmployeeAgendaController = void 0;
const get_employee_schedule_service_1 = require("../service/get_employee_schedule.service");
const helpers_1 = require("../../../../global/helpers");
const getEmployeeAgendaController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const { startDate, endDate, status, page, limit } = req.query;
        const result = yield (0, get_employee_schedule_service_1.getEmployeeAgendaService)(uuid, {
            startDate: startDate,
            endDate: endDate,
            status: status ? Number(status) : undefined,
            page: page ? Number(page) : undefined,
            limit: limit ? Number(limit) : undefined,
        });
        res
            .status(200)
            .json((0, helpers_1.createResponseHelper)(true, result, "SUCCESS.EMPLOYEE_AGENDA.FETCHED"));
    }
    catch (error) {
        next(error);
    }
});
exports.getEmployeeAgendaController = getEmployeeAgendaController;
