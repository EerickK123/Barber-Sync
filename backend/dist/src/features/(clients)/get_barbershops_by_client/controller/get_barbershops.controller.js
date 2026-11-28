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
exports.getBarbershopsController = void 0;
const get_barbershops_service_1 = require("../service/get_barbershops.service");
const helpers_1 = require("../../../../global/helpers");
const getBarbershopsController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const barbershops = yield (0, get_barbershops_service_1.getBarbershopsService)(uuid);
        res
            .status(200)
            .json((0, helpers_1.createResponseHelper)(true, { barbershops: barbershops }, "SUCCESS.BARBERSHOPS.RECOVERED"));
    }
    catch (error) {
        next(error);
    }
});
exports.getBarbershopsController = getBarbershopsController;
