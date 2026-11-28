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
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateReservationService = void 0;
const dayjs_1 = __importDefault(require("../../../../global/lib/dayjs"));
const db_config_1 = require("../../../../global/db/config/db-config");
const helpers_1 = require("../../../../global/helpers");
const update_reservations_model_1 = require("../model/update_reservations.model");
const SLOT_INTERVAL_MINUTES = 5;
const APP_TIMEZONE = "America/Bogota";
const DATETIME_FORMAT = "YYYY-MM-DD HH:mm";
const parseLocalDatetime = (value) => dayjs_1.default.utc(value, DATETIME_FORMAT, true).isValid()
    ? dayjs_1.default.tz(value, DATETIME_FORMAT, APP_TIMEZONE)
    : (0, dayjs_1.default)(NaN);
// ── ORQUESTADOR PRINCIPAL ─────────────────────────────────────────────────────
const updateReservationService = (clientUuid, data) => __awaiter(void 0, void 0, void 0, function* () {
    const { reservation_id } = data, updateFields = __rest(data, ["reservation_id"]);
    const existingReservation = yield (0, update_reservations_model_1.getExistingReservationModel)(reservation_id, clientUuid);
    if (!existingReservation) {
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.NOT_FOUND_OR_UNAUTHORIZED", 404);
    }
    const dbPayload = {};
    if (updateFields.reservation_status !== undefined) {
        dbPayload.reservation_status = updateFields.reservation_status;
    }
    const requiresRescheduling = updateFields.reservation_datetime ||
        updateFields.reservation_employee ||
        updateFields.reservation_service;
    if (requiresRescheduling) {
        const targets = resolveUpdateTargets(existingReservation, data);
        const schedulingPayload = yield processRescheduling(targets);
        Object.assign(dbPayload, schedulingPayload);
    }
    if (Object.keys(dbPayload).length === 0) {
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.NO_DATA_PROVIDED", 400);
    }
    return yield executeUpdateTransaction(reservation_id, dbPayload);
});
exports.updateReservationService = updateReservationService;
// ── FUNCIONES AUXILIARES DE ORQUESTACIÓN ──────────────────────────────────────
const resolveUpdateTargets = (existingReservation, updates) => {
    var _a, _b, _c, _d, _e;
    const plainReservation = existingReservation.get({ plain: true });
    const barbershop_id = (_a = updates.reservation_barbershop) !== null && _a !== void 0 ? _a : plainReservation.reservation_barbershop;
    const service_id = (_b = updates.reservation_service) !== null && _b !== void 0 ? _b : plainReservation.reservation_service;
    const employee_uuid = (_c = updates.reservation_employee) !== null && _c !== void 0 ? _c : (_e = (_d = plainReservation.Employee) === null || _d === void 0 ? void 0 : _d.User) === null || _e === void 0 ? void 0 : _e.uuid;
    let dateObj;
    // 💡 PUNTO CRÍTICO: Normalizamos el origen de la fecha a un objeto Dayjs local de Bogotá
    if (updates.reservation_datetime) {
        // Si viene del cliente, viene en hora local ("YYYY-MM-DD HH:mm")
        dateObj = parseLocalDatetime(updates.reservation_datetime);
        validateIncomingDate(dateObj);
    }
    else {
        // Si no se altera, viene de la BD como un string puro en UTC (gracias a dateStrings: true)
        // Lo leemos como UTC y lo desplazamos matemáticamente a la hora de Bogotá
        dateObj = dayjs_1.default.utc(plainReservation.reservation_datetime).tz();
    }
    return {
        reservation_id: updates.reservation_id,
        barbershop_id,
        service_id,
        employee_uuid,
        datetime_str: dateObj.format("YYYY-MM-DD HH:mm"), // Guardamos siempre el formato local para cálculos de slots
        day_of_week: dateObj.day(), // Obtiene el día de la semana correcto en Colombia
        date_only: dateObj.format("YYYY-MM-DD"), // Evita saltos de día por desfase de zona horaria
    };
};
const processRescheduling = (targets) => __awaiter(void 0, void 0, void 0, function* () {
    const { reservation_id, barbershop_id, employee_uuid, service_id, day_of_week, date_only, datetime_str, } = targets;
    // Modificado: Ahora pasamos únicamente el string limpio 'date_only' ("YYYY-MM-DD")
    const [existingReservations, barbershopSchedule, targetService, employee, barbershop,] = yield (0, update_reservations_model_1.getValidationDataForUpdate)(barbershop_id, employee_uuid, service_id, day_of_week, date_only);
    validateDatabaseEntities({
        employee,
        targetService,
        barbershop,
        barbershopSchedule,
    });
    const employeeId = employee.getDataValue("employee_id");
    const employeeService = yield (0, update_reservations_model_1.validateEmployeeServiceUpdate)(employeeId, service_id);
    if (!employeeService) {
        (0, helpers_1.throwErrorHelper)("ERROR.EMPLOYEE.SERVICE_NOT_AVAILABLE", 400);
    }
    const openTime = barbershopSchedule.getDataValue("schedule_open_time");
    const closeTime = barbershopSchedule.getDataValue("schedule_close_time");
    const serviceDuration = targetService.getDataValue("sxb_service_duration");
    const totalJourneySlots = calculateJourneySlots(openTime, closeTime);
    const occupiedSlots = calculateServiceSlots(serviceDuration);
    // Corregido: Forzamos el parseo seguro en la zona horaria local
    const startSlot = calculateStartSlot(parseLocalDatetime(datetime_str), openTime);
    const endSlot = startSlot + occupiedSlots;
    validateSlotsLimits(startSlot, endSlot, totalJourneySlots);
    const employeeReservations = filterEmployeeReservations(existingReservations, employeeId, reservation_id);
    if (checkOverlapConflict(employeeReservations, startSlot, endSlot)) {
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.TIME_SLOT_OVERLAP", 409);
    }
    return {
        // 💡 CORREGIDO: Convertimos la fecha local calculada de Bogotá a un formato UTC limpio para la BD
        reservation_datetime: parseLocalDatetime(datetime_str).toISOString(),
        reservation_barbershop: barbershop_id,
        reservation_service: service_id,
        reservation_employee: employeeId,
        reservation_start_slot: startSlot,
        reservation_occupied_slots: occupiedSlots,
    };
});
const executeUpdateTransaction = (reservation_id, payload) => __awaiter(void 0, void 0, void 0, function* () {
    const transaction = yield db_config_1.db_pool.transaction();
    try {
        const isUpdated = yield (0, update_reservations_model_1.updateReservationModel)(reservation_id, payload, transaction);
        yield transaction.commit();
        return isUpdated;
    }
    catch (error) {
        yield transaction.rollback();
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.UPDATE_FAILED", 500);
    }
});
const validateIncomingDate = (reservationDate) => {
    if (!reservationDate.isValid())
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.INVALID_DATE", 400);
    // Corregido: Compara contra el 'ahora' real en Bogotá
    if (reservationDate.isBefore(dayjs_1.default.tz()))
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.INVALID_PAST_DATE", 400);
    if (reservationDate.minute() % SLOT_INTERVAL_MINUTES !== 0)
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.INVALID_SLOT_INTERVAL", 400);
};
const validateDatabaseEntities = ({ employee, targetService, barbershop, barbershopSchedule, }) => {
    if (!barbershop)
        (0, helpers_1.throwErrorHelper)("ERROR.BARBERSHOP.NOT_FOUND", 404);
    if (!employee)
        (0, helpers_1.throwErrorHelper)("ERROR.EMPLOYEE.NOT_FOUND", 404);
    if (!targetService)
        (0, helpers_1.throwErrorHelper)("ERROR.SERVICE.NOT_FOUND", 404);
    if (!barbershopSchedule)
        (0, helpers_1.throwErrorHelper)("ERROR.BARBERSHOP.CLOSED_DAY", 400);
};
// ── CÁLCULOS DE SLOTS ─────────────────────────────────────────────────────────
const calculateJourneySlots = (openTime, closeTime) => {
    const open = dayjs_1.default.utc(openTime.substring(0, 5), "HH:mm");
    const close = dayjs_1.default.utc(closeTime.substring(0, 5), "HH:mm");
    return close.diff(open, "minute") / SLOT_INTERVAL_MINUTES;
};
const calculateServiceSlots = (duration) => {
    const [hours, minutes] = duration.split(":").map(Number);
    const totalMinutes = hours * 60 + minutes;
    if (totalMinutes % SLOT_INTERVAL_MINUTES !== 0)
        (0, helpers_1.throwErrorHelper)("ERROR.SERVICE.INVALID_DURATION", 500);
    return totalMinutes / SLOT_INTERVAL_MINUTES;
};
const calculateStartSlot = (reservationDate, openTime) => {
    const reservationMinutes = reservationDate.hour() * 60 + reservationDate.minute();
    const [openHour, openMinute] = openTime
        .substring(0, 5)
        .split(":")
        .map(Number);
    return ((reservationMinutes - (openHour * 60 + openMinute)) / SLOT_INTERVAL_MINUTES);
};
const validateSlotsLimits = (startSlot, endSlot, totalJourneySlots) => {
    if (startSlot < 0)
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.BEFORE_OPENING", 400);
    if (endSlot > totalJourneySlots)
        (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.OUT_OF_SCHEDULE_LIMITS", 400);
};
// ── LÓGICA DE SOLAPAMIENTO ────────────────────────────────────────────────────
const filterEmployeeReservations = (reservations, employeeId, currentReservationId) => reservations.filter((r) => r.getDataValue("reservation_employee") === employeeId &&
    r.getDataValue("reservation_id") !== currentReservationId);
const checkOverlapConflict = (reservations, requestedStart, requestedEnd) => reservations.some((r) => {
    const existingStart = r.getDataValue("reservation_start_slot");
    const existingEnd = existingStart + r.getDataValue("reservation_occupied_slots");
    return requestedStart < existingEnd && requestedEnd > existingStart;
});
