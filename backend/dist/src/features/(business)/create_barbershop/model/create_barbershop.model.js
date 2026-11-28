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
exports.insertBarbershop = exports.findAdminIdByUserUuid = void 0;
const model_1 = require("../../../../global/db/model");
const findAdminIdByUserUuid = (userUuid) => __awaiter(void 0, void 0, void 0, function* () {
    const admin = yield model_1.Admin.findOne({
        where: { admin_user: userUuid },
        attributes: ["admin_id"],
    });
    if (!admin)
        return null;
    return admin.getDataValue("admin_id");
});
exports.findAdminIdByUserUuid = findAdminIdByUserUuid;
const insertBarbershop = (data, transaction) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.Barbershop.create(data, { transaction });
});
exports.insertBarbershop = insertBarbershop;
