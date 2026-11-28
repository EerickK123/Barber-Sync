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
exports.findEmployeeAgenda = exports.findEmployeeByUserUuid = void 0;
const sequelize_1 = require("sequelize");
const model_1 = require("../../../../global/db/model");
const findEmployeeByUserUuid = (employee_uuid) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.Employee.findOne({
        where: { employee_user: employee_uuid, employee_is_active: true },
        attributes: ["employee_id", "employee_barbershop"],
    });
});
exports.findEmployeeByUserUuid = findEmployeeByUserUuid;
const findEmployeeAgenda = (_a) => __awaiter(void 0, [_a], void 0, function* ({ employee_id, status_id, startDateTime, endDateTime, page, limit, }) {
    const offset = (page - 1) * limit;
    return yield model_1.Reservation.findAndCountAll({
        where: {
            reservation_employee: employee_id,
            reservation_status: status_id,
            reservation_datetime: {
                [sequelize_1.Op.between]: [startDateTime, endDateTime],
            },
        },
        attributes: [
            "reservation_id",
            "reservation_datetime",
            "reservation_start_slot",
            "reservation_occupied_slots",
            "reservation_status",
        ],
        include: [
            {
                model: model_1.User,
                as: "Client",
                attributes: [
                    "uuid",
                    "user_name",
                    "user_lastname",
                    "user_phone",
                    "user_avatar",
                ],
            },
            {
                model: model_1.ServiceByBarbershop,
                as: "ServiceDetails",
                attributes: [
                    "sxb_id",
                    "sxb_service_name",
                    "sxb_service_duration",
                    "sxb_price",
                ],
            },
        ],
        order: [["reservation_datetime", "ASC"]],
        limit,
        offset,
    });
});
exports.findEmployeeAgenda = findEmployeeAgenda;
