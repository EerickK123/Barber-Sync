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
exports.createReservationService = void 0;
const dayjs_1 = __importDefault(require("../../../../global/lib/dayjs"));
const db_config_1 = require("../../../../global/db/config/db-config");
const helpers_1 = require("../../../../global/helpers");
const create_reservation_model_1 = require("../model/create_reservation.model");
const APP_TIMEZONE = "America/Bogota";
const DATETIME_FORMAT = "YYYY-MM-DD HH:mm";
const createReservationService = (data, clientUuid) => __awaiter(void 0, void 0, void 0, function* () {
    const reservationDate = parseReservationDate(data.reservation_datetime);
    validateReservationInput(reservationDate);
    const { date, dayOfWeek } = getReservationWindow(reservationDate);
    const validationData = yield (0, create_reservation_model_1.getValidationData)(data.reservation_barbershop, data.reservation_employee, data.reservation_service, dayOfWeek, date);
    const { employee, targetService, barbershop, barbershopSchedule, existingReservations, } = extractValidationResults(validationData);
    validateDatabaseEntities({
        existingReservations,
        employee,
        targetService,
        barbershop,
        barbershopSchedule,
    });
    const employeeId = getEmployeeId(employee);
    const employeeService = yield (0, create_reservation_model_1.validateEmployeeService)(employeeId, data.reservation_service);
    if (!employeeService) {
        (0, helpers_1.throwErrorHelper)("ERROR.EMPLOYEE.SERVICE_NOT_AVAILABLE", 400);
    }
    const reservationMetrics = buildReservationMetrics(reservationDate, barbershopSchedule, targetService);
    validateSlotBounds(reservationMetrics.startSlot, reservationMetrics.endSlot, reservationMetrics.totalJourneySlots);
    const employeeReservations = filterEmployeeReservations(existingReservations, employeeId);
    if (checkOverlapConflict(employeeReservations, reservationMetrics.startSlot, reservationMetrics.endSlot)) {
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.TIME_SLOT_OVERLAP", 409);
    }
    return yield createReservationTransaction({
        clientUuid,
        employeeId,
        reservationData: Object.assign(Object.assign({}, data), { 
            // ISO con "Z" (instante UTC real). Sequelize lo guarda igual sin importar
            // la zona horaria del servidor; un string sin zona se corre según el proceso Node.
            reservation_datetime: reservationDate.toISOString() }),
        startSlot: reservationMetrics.startSlot,
        occupiedSlots: reservationMetrics.occupiedSlots,
    });
});
exports.createReservationService = createReservationService;
// El cliente envía la hora de pared de Bogotá ("YYYY-MM-DD HH:mm").
// 1) Parseo estricto: rechaza fechas imposibles (2026-02-31, 25:61) en vez de "corregirlas".
// 2) Conversión a Bogotá con 3 argumentos: con 2 argumentos dayjs 1.11 toma el formato como zona y lanza error.
const parseReservationDate = (reservation_datetime) => dayjs_1.default.utc(reservation_datetime, DATETIME_FORMAT, true).isValid()
    ? dayjs_1.default.tz(reservation_datetime, DATETIME_FORMAT, APP_TIMEZONE)
    : (0, dayjs_1.default)(NaN);
const getReservationWindow = (reservationDate) => ({
    date: reservationDate.format("YYYY-MM-DD"),
    dayOfWeek: reservationDate.day(),
});
const validateReservationInput = (reservationDate) => {
    if (!reservationDate.isValid()) {
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.INVALID_DATE", 400);
    }
    // isBefore compara instantes, así que la zona de "now" no afecta el resultado.
    const now = dayjs_1.default.utc();
    if (reservationDate.isBefore(now)) {
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.INVALID_PAST_DATE", 400);
    }
    if (reservationDate.minute() % 5 !== 0 ||
        reservationDate.second() !== 0 ||
        reservationDate.millisecond() !== 0) {
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.INVALID_SLOT_INTERVAL", 400);
    }
};
const extractValidationResults = (validationData) => {
    const [existingReservations, barbershopSchedule, targetService, employee, barbershop,] = validationData;
    return {
        existingReservations,
        barbershopSchedule,
        targetService,
        employee,
        barbershop,
    };
};
const getEmployeeId = (employee) => { var _a; return (_a = employee === null || employee === void 0 ? void 0 : employee.employee_id) !== null && _a !== void 0 ? _a : 0; };
const validateDatabaseEntities = ({ employee, targetService, barbershop, barbershopSchedule, }) => {
    if (!barbershop) {
        (0, helpers_1.throwErrorHelper)("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }
    if (!employee) {
        (0, helpers_1.throwErrorHelper)("ERROR.EMPLOYEE.NOT_FOUND", 404);
    }
    if (!targetService) {
        (0, helpers_1.throwErrorHelper)("ERROR.SERVICE.NOT_FOUND", 404);
    }
    if (!barbershopSchedule) {
        (0, helpers_1.throwErrorHelper)("ERROR.BARBERSHOP.CLOSED_DAY", 400);
    }
};
const buildReservationMetrics = (reservationDate, barbershopSchedule, targetService) => {
    var _a, _b, _c;
    const openTime = (_a = barbershopSchedule === null || barbershopSchedule === void 0 ? void 0 : barbershopSchedule.getDataValue("schedule_open_time")) !== null && _a !== void 0 ? _a : "";
    const closeTime = (_b = barbershopSchedule === null || barbershopSchedule === void 0 ? void 0 : barbershopSchedule.getDataValue("schedule_close_time")) !== null && _b !== void 0 ? _b : "";
    const serviceDuration = (_c = targetService === null || targetService === void 0 ? void 0 : targetService.getDataValue("sxb_service_duration")) !== null && _c !== void 0 ? _c : "00:00";
    const totalJourneySlots = calculateJourneySlots(openTime, closeTime);
    const occupiedSlots = calculateServiceSlots(serviceDuration);
    const startSlot = calculateStartSlot(reservationDate, openTime);
    return {
        totalJourneySlots,
        occupiedSlots,
        startSlot,
        endSlot: startSlot + occupiedSlots,
    };
};
const calculateJourneySlots = (openTime, closeTime) => {
    const open = dayjs_1.default.utc(openTime.substring(0, 5), "HH:mm");
    const close = dayjs_1.default.utc(closeTime.substring(0, 5), "HH:mm");
    return close.diff(open, "minute") / 5;
};
const calculateServiceSlots = (duration) => {
    const [hours, minutes] = duration.split(":").map(Number);
    const totalMinutes = hours * 60 + minutes;
    if (totalMinutes % 5 !== 0) {
        (0, helpers_1.throwErrorHelper)("ERROR.SERVICE.INVALID_DURATION", 500);
    }
    return totalMinutes / 5;
};
// Usa la hora de pared de Bogotá (hour/minute del objeto con zona), igual que el horario de apertura.
const calculateStartSlot = (reservationDate, openTime) => {
    const reservationMinutes = reservationDate.hour() * 60 + reservationDate.minute();
    const [openHour, openMinute] = openTime
        .substring(0, 5)
        .split(":")
        .map(Number);
    const openMinutes = openHour * 60 + openMinute;
    return (reservationMinutes - openMinutes) / 5;
};
const validateSlotBounds = (startSlot, endSlot, totalJourneySlots) => {
    if (startSlot < 0) {
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.BEFORE_OPENING", 400);
    }
    if (endSlot > totalJourneySlots) {
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.OUT_OF_SCHEDULE_LIMITS", 400);
    }
};
const filterEmployeeReservations = (reservations, employeeId) => {
    return reservations.filter((reservation) => reservation.getDataValue("reservation_employee") === employeeId);
};
const checkOverlapConflict = (reservations, requestedStart, requestedEnd) => reservations.some((reservation) => {
    const existingStart = reservation.getDataValue("reservation_start_slot");
    const existingOccupied = reservation.getDataValue("reservation_occupied_slots");
    const existingEnd = existingStart + existingOccupied;
    return requestedStart < existingEnd && requestedEnd > existingStart;
});
const createReservationTransaction = (_a) => __awaiter(void 0, [_a], void 0, function* ({ clientUuid, employeeId, reservationData, startSlot, occupiedSlots, }) {
    const transaction = yield db_config_1.db_pool.transaction();
    try {
        const newReservation = yield (0, create_reservation_model_1.createReservation)({
            reservation_client: clientUuid,
            reservation_employee: employeeId,
            reservation_service: reservationData.reservation_service,
            reservation_barbershop: reservationData.reservation_barbershop,
            reservation_datetime: reservationData.reservation_datetime,
            reservation_start_slot: startSlot,
            reservation_occupied_slots: occupiedSlots,
        }, transaction);
        yield transaction.commit();
        return newReservation;
    }
    catch (error) {
        yield transaction.rollback();
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.UNKNOWN_ERROR", 500);
    }
});
