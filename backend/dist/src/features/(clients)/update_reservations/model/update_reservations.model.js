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
exports.updateReservationModel = exports.validateEmployeeServiceUpdate = exports.getValidationDataForUpdate = exports.getExistingReservationModel = void 0;
const sequelize_1 = require("sequelize");
const dayjs_1 = __importDefault(require("../../../../global/lib/dayjs")); // 👈 Importamos tu configuración de Dayjs
const model_1 = require("../../../../global/db/model");
const getExistingReservationModel = (reservationId, clientUuid) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.Reservation.findOne({
        where: { reservation_id: reservationId, reservation_client: clientUuid },
        include: [
            {
                model: model_1.Employee,
                as: "Employee",
                include: [{ model: model_1.User, as: "User", attributes: ["uuid"] }],
            },
        ],
    });
});
exports.getExistingReservationModel = getExistingReservationModel;
const getValidationDataForUpdate = (barbershopId, employeeUuid, serviceByBarbershopId, dayOfWeek, date) => __awaiter(void 0, void 0, void 0, function* () {
    // Calculamos el inicio y fin absoluto del día local transformados a UTC
    const startUtc = dayjs_1.default.tz(`${date} 00:00:00`).utc().format();
    const endUtc = dayjs_1.default.tz(`${date} 23:59:59`).utc().format();
    return yield Promise.all([
        model_1.Reservation.findAll({
            attributes: [
                "reservation_id",
                "reservation_employee",
                "reservation_start_slot",
                "reservation_occupied_slots"
            ],
            where: {
                reservation_barbershop: barbershopId,
                reservation_datetime: { [sequelize_1.Op.between]: [startUtc, endUtc] }, // 👈 Consulta segura en UTC
                reservation_status: { [sequelize_1.Op.in]: [1, 2] },
            },
        }),
        model_1.Schedule.findOne({
            attributes: ["schedule_open_time", "schedule_close_time"],
            where: { schedule_barbershop: barbershopId, schedule_day_of_week: dayOfWeek },
        }),
        model_1.ServiceByBarbershop.findOne({
            attributes: ["sxb_id", "sxb_service_duration"],
            where: { sxb_id: serviceByBarbershopId, sxb_barbershop: barbershopId },
        }),
        model_1.Employee.findOne({
            attributes: ["employee_id", "employee_user", "employee_barbershop"],
            where: { employee_user: employeeUuid, employee_barbershop: barbershopId },
        }),
        model_1.Barbershop.findByPk(barbershopId, { attributes: ["barbershop_id"] }),
    ]);
});
exports.getValidationDataForUpdate = getValidationDataForUpdate;
const validateEmployeeServiceUpdate = (employeeId, serviceId) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.ServiceByEmployee.findOne({
        attributes: ["sxe_id"],
        where: { sxe_employee: employeeId, sxe_service: serviceId },
    });
});
exports.validateEmployeeServiceUpdate = validateEmployeeServiceUpdate;
const updateReservationModel = (reservationId, data, transaction) => __awaiter(void 0, void 0, void 0, function* () {
    const [affectedCount] = yield model_1.Reservation.update(data, {
        where: { reservation_id: reservationId },
        transaction,
    });
    return affectedCount > 0;
});
exports.updateReservationModel = updateReservationModel;
