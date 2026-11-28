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
exports.getBarbershopServicesController = void 0;
const helpers_1 = require("../../../../global/helpers");
const get_barbershop_services_service_1 = require("../service/get_barbershop_services.service");
const getBarbershopServicesController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const result = yield (0, get_barbershop_services_service_1.getBarbershopServicesListService)(uuid);
        res
            .status(200)
            .json((0, helpers_1.createResponseHelper)(true, { barbershop_services: result }, "SUCCESS.RESERVATIONS.RECOVERED"));
    }
    catch (error) {
        next(error);
    }
});
exports.getBarbershopServicesController = getBarbershopServicesController;
