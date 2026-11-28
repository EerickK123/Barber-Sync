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
exports.checkExpiredReservationsTask = void 0;
const sequelize_1 = require("sequelize");
const model_1 = require("../../../db/model");
const dayjs_1 = __importDefault(require("../../../lib/dayjs"));
const checkExpiredReservationsTask = () => __awaiter(void 0, void 0, void 0, function* () {
    const now = dayjs_1.default.utc();
    const reservations = yield model_1.Reservation.findAll({
        where: {
            reservation_status: 1,
            reservation_datetime: {
                [sequelize_1.Op.lte]: now.toDate(),
            },
        },
    });
    console.log(`[CRON] Verificando ${reservations.length} reservas pendientes hoy.`);
    for (const reservation of reservations) {
        const reservation_id = reservation.getDataValue("reservation_id");
        const datetime = reservation.getDataValue("reservation_datetime");
        const occupied_slots = reservation.getDataValue("reservation_occupied_slots") || 0;
        const expirationDate = dayjs_1.default.utc(datetime).add(occupied_slots * 5, "minute");
        if (expirationDate.isBefore(now)) {
            try {
                yield model_1.Reservation.update({ reservation_status: 2 }, { where: { reservation_id } });
                console.log(`[CRON] ✅ Reserva ${reservation_id} marcada como completada.`);
            }
            catch (error) {
                console.error(`[CRON] ❌ Error al actualizar reserva ${reservation_id}:`, error);
            }
        }
    }
});
exports.checkExpiredReservationsTask = checkExpiredReservationsTask;
