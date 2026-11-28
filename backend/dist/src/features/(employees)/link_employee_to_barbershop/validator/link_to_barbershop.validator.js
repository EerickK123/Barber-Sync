"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.joinEmployeeToBarbershopbyCodeValidator = void 0;
const helpers_1 = require("../../../../global/helpers");
const zod_1 = require("zod");
const joinEmployeeToBarbershopbyCodeValidator = (req, res, next) => {
    const schema = zod_1.z.object({
        barbershop_private_code: zod_1.z
            .string()
            .regex(/^[ABD-Z]-\d{3}-[0-9ABD-Z]{3}-\d[0-9ABD-Z][ABD-Z]-C\d+$/),
    });
    const result = schema.safeParse(req.body);
    if (!result.success) {
        return res
            .status(400)
            .json((0, helpers_1.createResponseHelper)(false, {}, `ERROR.JOIN_BARBERSHOP.INVALID_DATA`));
    }
    else {
        next();
    }
};
exports.joinEmployeeToBarbershopbyCodeValidator = joinEmployeeToBarbershopbyCodeValidator;
