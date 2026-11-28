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
exports.getClientProfileByUuidModel = void 0;
const model_1 = require("../../../../global/db/model");
const getClientProfileByUuidModel = (uuid) => __awaiter(void 0, void 0, void 0, function* () {
    const profileData = yield model_1.User.findOne({
        where: {
            uuid,
        },
        attributes: [
            "uuid",
            "user_name",
            "user_lastname",
            "user_email",
            "user_avatar",
            "user_phone"
        ],
    });
    return profileData;
});
exports.getClientProfileByUuidModel = getClientProfileByUuidModel;
