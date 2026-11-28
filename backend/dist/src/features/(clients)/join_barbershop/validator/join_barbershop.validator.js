"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.joinBarbershopCodeValidator = void 0;
const helpers_1 = require("../../../../global/helpers");
const zod_1 = require("zod");
const joinBarbershopCodeValidator = (req, res, next) => {
    const schema = zod_1.z.object({
        barbershop_code: zod_1.z.string().regex(/^[A-Z]{3}-[0-9]{3}$/),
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
exports.joinBarbershopCodeValidator = joinBarbershopCodeValidator;
