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
exports.createReservation = exports.validateEmployeeService = exports.getValidationData = void 0;
const sequelize_1 = require("sequelize");
const dayjs_1 = __importDefault(require("../../../../global/lib/dayjs"));
const model_1 = require("../../../../global/db/model");
const getValidationData = (barbershopId, employeeUuid, serviceByBarbershopId, dayOfWeek, date, transaction) => __awaiter(void 0, void 0, void 0, function* () {
    // Calculamos el inicio y fin del día en la zona horaria local (Bogotá) y los convertimos a UTC
    const startUtc = dayjs_1.default.tz(`${date} 00:00:00`).utc().format();
    const endUtc = dayjs_1.default.tz(`${date} 23:59:59`).utc().format();
    return yield Promise.all([
        model_1.Reservation.findAll(Object.assign({ attributes: [
                "reservation_employee",
                "reservation_start_slot",
                "reservation_occupied_slots",
            ], where: {
                reservation_barbershop: barbershopId,
                reservation_datetime: {
                    [sequelize_1.Op.between]: [startUtc, endUtc], // Protegido contra el desajuste de 5 horas
                },
                reservation_status: {
                    [sequelize_1.Op.in]: [1, 2],
                },
            } }, (transaction
            ? { transaction, lock: transaction.LOCK.UPDATE }
            : {}))),
        model_1.Schedule.findOne({
            attributes: ["schedule_open_time", "schedule_close_time"],
            where: {
                schedule_barbershop: barbershopId,
                schedule_day_of_week: dayOfWeek,
            },
        }),
        model_1.ServiceByBarbershop.findOne({
            attributes: ["sxb_id", "sxb_service_duration"],
            where: {
                sxb_id: serviceByBarbershopId,
                sxb_barbershop: barbershopId,
            },
        }),
        model_1.Employee.findOne(Object.assign({ attributes: ["employee_id", "employee_user", "employee_barbershop"], where: {
                employee_user: employeeUuid,
                employee_barbershop: barbershopId,
            } }, (transaction
            ? { transaction, lock: transaction.LOCK.UPDATE }
            : {}))),
        model_1.Barbershop.findByPk(barbershopId, {
            attributes: ["barbershop_id"],
        }),
    ]);
});
exports.getValidationData = getValidationData;
const validateEmployeeService = (employeeId, serviceId) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.ServiceByEmployee.findOne({
        attributes: ["sxe_id"],
        where: {
            sxe_employee: employeeId,
            sxe_service: serviceId,
        },
    });
});
exports.validateEmployeeService = validateEmployeeService;
const createReservation = (data, transaction) => __awaiter(void 0, void 0, void 0, function* () {
    const newReservation = yield model_1.Reservation.create({
        reservation_client: data.reservation_client,
        reservation_employee: data.reservation_employee,
        reservation_service: data.reservation_service,
        reservation_barbershop: data.reservation_barbershop,
        reservation_datetime: data.reservation_datetime,
        reservation_start_slot: data.reservation_start_slot,
        reservation_occupied_slots: data.reservation_occupied_slots,
        reservation_status: 1,
    }, {
        transaction,
    });
    return !!newReservation;
});
exports.createReservation = createReservation;
