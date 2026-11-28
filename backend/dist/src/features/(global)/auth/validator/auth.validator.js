"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authValidator = void 0;
const zod_1 = require("zod");
const helpers_1 = require("../../../../global/helpers");
const authValidator = (req, res, next) => {
    const loginSchema = zod_1.z.object({
        email: zod_1.z.email(),
        password: zod_1.z.string().min(6).max(128),
    });
    const result = loginSchema.safeParse(req.body);
    if (!result.success) {
        return res
            .status(400)
            .json((0, helpers_1.createResponseHelper)(false, {}, `ERROR.AUTH.INVALID_DATA`));
    }
    else {
        next();
    }
};
exports.authValidator = authValidator;
