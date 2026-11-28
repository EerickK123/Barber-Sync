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
exports.createReservationController = void 0;
const helpers_1 = require("../../../../global/helpers");
const create_reservation_service_1 = require("../service/create_reservation.service");
const createReservationController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const data = req.body.reservation_info;
        const reservation = yield (0, create_reservation_service_1.createReservationService)(data, uuid);
        res.status(200).json((0, helpers_1.createResponseHelper)(true, {
            isCreated: reservation,
        }, "SUCCESS.RESERVATION.CREATED"));
    }
    catch (error) {
        next(error);
    }
});
exports.createReservationController = createReservationController;
