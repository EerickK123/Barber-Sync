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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelEmployeeReservationService = void 0;
const dayjs_1 = __importDefault(require("../../../../global/lib/dayjs"));
const cancel_reservation_model_1 = require("../model/cancel_reservation.model");
const helpers_1 = require("../../../../global/helpers");
const CANCELLATION_LIMIT_MINUTES = 30;
const cancelEmployeeReservationService = (employee_uuid, reservation_id) => __awaiter(void 0, void 0, void 0, function* () {
    const employee = yield (0, cancel_reservation_model_1.findEmployeeByUserUuid)(employee_uuid);
    if (!employee)
        (0, helpers_1.throwErrorHelper)("ERROR.EMPLOYEE.NOT_FOUND", 404);
    const employeeId = employee === null || employee === void 0 ? void 0 : employee.dataValues.employee_id;
    const reservation = yield (0, cancel_reservation_model_1.getReservationByIdAndEmployee)(reservation_id, employeeId);
    if (!reservation)
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.NOT_FOUND_OR_NOT_PENDING", 404);
    const now = dayjs_1.default.tz();
    const reservationTime = dayjs_1.default.utc(reservation === null || reservation === void 0 ? void 0 : reservation.dataValues.reservation_datetime).tz();
    const minutesDifference = reservationTime.diff(now, "minutes");
    if (minutesDifference < CANCELLATION_LIMIT_MINUTES) {
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.CANCELLATION_TIME_EXPIRED", 403);
    }
    yield (0, cancel_reservation_model_1.updateReservationToCanceled)(reservation_id);
    return true;
});
exports.cancelEmployeeReservationService = cancelEmployeeReservationService;
