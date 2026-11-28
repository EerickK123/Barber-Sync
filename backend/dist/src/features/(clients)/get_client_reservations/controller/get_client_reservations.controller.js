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
exports.getClientReservationsController = void 0;
const helpers_1 = require("../../../../global/helpers");
const get_client_reservations_service_1 = require("../service/get_client_reservations.service");
const getClientReservationsController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const { status_id, page, limit } = req.query;
        const parsedStatusId = status_id ? parseInt(status_id, 10) : undefined;
        const parsedPage = page ? parseInt(page, 10) : 1;
        const parsedLimit = limit ? parseInt(limit, 10) : 20;
        const result = yield (0, get_client_reservations_service_1.getClientReservationsService)(uuid, parsedStatusId, parsedPage, parsedLimit);
        res.status(200).json((0, helpers_1.createResponseHelper)(true, result, "SUCCESS.RESERVATIONS.RECOVERED"));
    }
    catch (error) {
        next(error);
    }
});
exports.getClientReservationsController = getClientReservationsController;
