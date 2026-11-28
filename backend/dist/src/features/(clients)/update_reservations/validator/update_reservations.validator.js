"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateReservationValidator = void 0;
const zod_1 = require("zod");
const helpers_1 = require("../../../../global/helpers");
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const datetimeRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
const updateReservationValidator = (req, res, next) => {
    try {
        const schema = zod_1.z.object({
            reservation_info: zod_1.z.object({
                reservation_id: zod_1.z.number().int().positive(),
                reservation_barbershop: zod_1.z.number().int().positive().optional(),
                reservation_datetime: zod_1.z.string().regex(datetimeRegex).optional(),
                reservation_employee: zod_1.z.string().regex(uuidRegex).optional(),
                reservation_service: zod_1.z.number().int().positive().optional(),
                reservation_status: zod_1.z.number().int().min(1).max(4).optional(),
            }).refine((val) => val.reservation_id !== undefined && Object.keys(val).length > 1, { message: "At least one field to update must be provided" }),
        });
        const result = schema.safeParse(req.body);
        if (!result.success) {
            (0, helpers_1.throwErrorHelper)("ERROR.RESERVATION.INVALID_DATA", 400);
        }
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.updateReservationValidator = updateReservationValidator;
