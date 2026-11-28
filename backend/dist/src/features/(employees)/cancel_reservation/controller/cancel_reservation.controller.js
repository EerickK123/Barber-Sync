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
exports.cancelEmployeeReservationController = void 0;
const cancel_reservation_service_1 = require("../service/cancel_reservation.service");
const helpers_1 = require("../../../../global/helpers");
const cancelEmployeeReservationController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const reservation_id = Number(req.params.reservation_id);
        const result = yield (0, cancel_reservation_service_1.cancelEmployeeReservationService)(uuid, reservation_id);
        res
            .status(200)
            .json((0, helpers_1.createResponseHelper)(true, { canceled: result }, "SUCCESS.RESERVATION.CANCELLED"));
    }
    catch (error) {
        next(error);
    }
});
exports.cancelEmployeeReservationController = cancelEmployeeReservationController;
