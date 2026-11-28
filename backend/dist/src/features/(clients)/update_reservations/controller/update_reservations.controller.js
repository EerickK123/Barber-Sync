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
exports.updateReservationController = void 0;
const update_reservations_service_1 = require("../service/update_reservations.service");
const helpers_1 = require("../../../../global/helpers");
const updateReservationController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const data = req.body.reservation_info;
        const isUpdated = yield (0, update_reservations_service_1.updateReservationService)(uuid, data);
        res.status(200).json((0, helpers_1.createResponseHelper)(true, { isUpdated }, "SUCCESS.RESERVATION.UPDATED"));
    }
    catch (error) {
        next(error);
    }
});
exports.updateReservationController = updateReservationController;
