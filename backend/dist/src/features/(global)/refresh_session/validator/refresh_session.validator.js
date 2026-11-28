"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshSessionValidator = void 0;
const zod_1 = require("zod");
const helpers_1 = require("../../../../global/helpers");
const refreshSessionValidator = (req, res, next) => {
    try {
        const schema = zod_1.z.object({
            refresh_token: zod_1.z.string().min(1),
        });
        const result = schema.safeParse(req.body);
        if (!result.success) {
            (0, helpers_1.throwErrorHelper)("ERROR.REFRESH.INVALID_DATA", 400);
        }
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.refreshSessionValidator = refreshSessionValidator;
