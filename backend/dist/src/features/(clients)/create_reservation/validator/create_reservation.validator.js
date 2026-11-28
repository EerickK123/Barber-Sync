"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createReservationValidator = void 0;
const zod_1 = require("zod");
const helpers_1 = require("../../../../global/helpers");
const datetimeRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
const createReservationValidator = (req, res, next) => {
    const schema = zod_1.z.object({
        reservation_info: zod_1.z.object({
            reservation_barbershop: zod_1.z.number().int().positive(),
            reservation_service: zod_1.z.number().int().positive(),
            reservation_employee: zod_1.z.string(), // cambiar a uuid   
            reservation_datetime: zod_1.z.string().regex(datetimeRegex),
        }),
    });
    const result = schema.safeParse(req.body);
    if (!result.success) {
        return res.status(400).json((0, helpers_1.createResponseHelper)(false, {
            error: result.error,
        }, "ERROR.RESERVATION.INVALID_DATA"));
    }
    next();
};
exports.createReservationValidator = createReservationValidator;
