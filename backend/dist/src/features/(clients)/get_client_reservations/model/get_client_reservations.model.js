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
exports.getReservationsByClientModel = void 0;
const sequelize_1 = require("sequelize");
const model_1 = require("../../../../global/db/model");
const getReservationsByClientModel = (clientUuid, targetStatuses, limit, offset, orderDirection) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.Reservation.findAndCountAll({
        where: {
            reservation_client: clientUuid,
            reservation_status: { [sequelize_1.Op.in]: targetStatuses },
        },
        limit,
        offset,
        attributes: ["reservation_id", "reservation_datetime"],
        order: [["reservation_datetime", orderDirection]],
        include: [
            {
                model: model_1.Status,
                as: "Status",
                attributes: ["status_id", "status"],
            },
            {
                model: model_1.Barbershop,
                as: "Barbershop",
                attributes: [
                    "barbershop_id",
                    "barbershop_name",
                    "barbershop_address",
                    "barbershop_profile_url",
                ],
            },
            {
                model: model_1.ServiceByBarbershop,
                as: "ServiceDetails",
                attributes: ["sxb_id", "sxb_service_name", "sxb_price"],
            },
            {
                model: model_1.Employee,
                as: "Employee",
                attributes: ["employee_id"],
                include: [
                    {
                        model: model_1.User,
                        as: "User",
                        attributes: ["uuid", "user_name", "user_lastname", "user_avatar"],
                    },
                ],
            },
        ],
    });
});
exports.getReservationsByClientModel = getReservationsByClientModel;
