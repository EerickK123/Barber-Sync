"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelEmployeeReservationValidator = void 0;
const helpers_1 = require("../../../../global/helpers");
const zod_1 = require("zod");
const cancelEmployeeReservationValidator = (req, res, next) => {
    const schema = zod_1.z.object({
        reservation_id: zod_1.z.coerce.number().int().positive(),
    });
    const result = schema.safeParse(req.params);
    if (!result.success) {
        return res
            .status(400)
            .json((0, helpers_1.createResponseHelper)(false, {}, "ERROR.RESERVATION.INVALID_ID"));
    }
    next();
};
exports.cancelEmployeeReservationValidator = cancelEmployeeReservationValidator;
