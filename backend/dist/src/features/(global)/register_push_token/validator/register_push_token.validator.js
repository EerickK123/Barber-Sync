"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerPushTokenValidator = void 0;
const helpers_1 = require("../../../../global/helpers");
const zod_1 = require("zod");
const register_push_token_types_1 = require("../types/register_push_token.types");
const registerPushTokenValidator = (req, res, next) => {
    const schema = zod_1.z.object({
        pushTokenData: zod_1.z.object({
            push_token: zod_1.z.string().min(1),
            device_type: zod_1.z.enum(register_push_token_types_1.DeviceType),
        }),
    });
    const result = schema.safeParse(req.body);
    if (!result.success) {
        return res
            .status(400)
            .json((0, helpers_1.createResponseHelper)(false, {}, "ERROR.PUSH_TOKEN.INVALID_DATA"));
    }
    next();
};
exports.registerPushTokenValidator = registerPushTokenValidator;
