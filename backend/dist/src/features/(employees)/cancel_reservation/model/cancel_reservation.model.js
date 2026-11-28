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
exports.updateReservationToCanceled = exports.getReservationByIdAndEmployee = exports.findEmployeeByUserUuid = void 0;
const model_1 = require("../../../../global/db/model");
const findEmployeeByUserUuid = (employee_uuid) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.Employee.findOne({
        where: { employee_user: employee_uuid, employee_is_active: true },
        attributes: ["employee_id", "employee_barbershop"],
    });
});
exports.findEmployeeByUserUuid = findEmployeeByUserUuid;
const getReservationByIdAndEmployee = (reservation_id, employee_id) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.Reservation.findOne({
        where: {
            reservation_id: reservation_id,
            reservation_employee: employee_id,
            reservation_status: 1,
        },
        attributes: ["reservation_id", "reservation_datetime"],
    });
});
exports.getReservationByIdAndEmployee = getReservationByIdAndEmployee;
const updateReservationToCanceled = (reservation_id) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.Reservation.update({ reservation_status: 4 }, { where: { reservation_id } });
});
exports.updateReservationToCanceled = updateReservationToCanceled;
