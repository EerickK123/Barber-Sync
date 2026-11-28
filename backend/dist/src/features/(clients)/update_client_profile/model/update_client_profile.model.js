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
exports.updateClientProfileModel = exports.findUserByUuidModel = void 0;
const model_1 = require("../../../../global/db/model");
// Nueva función para obtener al usuario
const findUserByUuidModel = (uuid) => __awaiter(void 0, void 0, void 0, function* () {
    return yield model_1.User.findOne({
        where: {
            uuid: uuid,
        },
    });
});
exports.findUserByUuidModel = findUserByUuidModel;
const updateClientProfileModel = (uuid, fieldsToUpdate) => __awaiter(void 0, void 0, void 0, function* () {
    const [affectedCount] = yield model_1.User.update(fieldsToUpdate, {
        where: {
            uuid: uuid,
        },
    });
    return affectedCount > 0;
});
exports.updateClientProfileModel = updateClientProfileModel;
