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
exports.createBarbershopController = void 0;
const helpers_1 = require("../../../../global/helpers");
const create_barbershop_service_1 = require("../service/create_barbershop.service");
const createBarbershopController = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d, _e;
    const files = req.files;
    const profileFile = (_a = files === null || files === void 0 ? void 0 : files.barbershop_profile) === null || _a === void 0 ? void 0 : _a[0];
    const coverFile = (_b = files === null || files === void 0 ? void 0 : files.barbershop_cover) === null || _b === void 0 ? void 0 : _b[0];
    try {
        const adminUserUuid = (_c = req.userPayload) === null || _c === void 0 ? void 0 : _c.uuid;
        if (!adminUserUuid) {
            return (0, helpers_1.throwErrorHelper)("ERROR.AUTH.MISSING_USER", 401);
        }
        const barbershop = yield (0, create_barbershop_service_1.createBarbershopService)(adminUserUuid, req.body, (_d = profileFile === null || profileFile === void 0 ? void 0 : profileFile.path) !== null && _d !== void 0 ? _d : null, (_e = coverFile === null || coverFile === void 0 ? void 0 : coverFile.path) !== null && _e !== void 0 ? _e : null);
        res
            .status(201)
            .json((0, helpers_1.createResponseHelper)(true, { barbershop }, "SUCCESS.BARBERSHOP.CREATED"));
    }
    catch (error) {
        yield (0, create_barbershop_service_1.cleanupBarbershopUploads)([profileFile, coverFile].filter((file) => Boolean(file)));
        next(error);
    }
});
exports.createBarbershopController = createBarbershopController;
