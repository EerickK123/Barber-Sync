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
exports.OnboardingStatusController = void 0;
const onboarding_status_model_1 = require("../service/onboarding_status.model");
const helpers_1 = require("../../../../global/helpers");
const OnboardingStatusController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uuid } = req.userPayload;
        const status = yield (0, onboarding_status_model_1.OnboardingStatusService)(uuid);
        res
            .status(200)
            .json((0, helpers_1.createResponseHelper)(true, status, "SUCCESS.EMPLOYEE.STATUS_RETRIEVED"));
    }
    catch (error) {
        next(error);
    }
});
exports.OnboardingStatusController = OnboardingStatusController;
