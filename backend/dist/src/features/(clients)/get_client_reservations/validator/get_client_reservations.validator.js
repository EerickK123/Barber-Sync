"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getClientReservationsValidator = void 0;
const zod_1 = require("zod");
const helpers_1 = require("../../../../global/helpers");
const getClientReservationsValidator = (req, res, next) => {
    try {
        const schema = zod_1.z.object({
            status_id: zod_1.z.string().regex(/^[1-4]$/).optional(),
            page: zod_1.z.string().regex(/^\d+$/).optional(),
            limit: zod_1.z.string().regex(/^\d+$/).optional(),
        });
        const result = schema.safeParse(req.query);
        if (!result.success) {
            (0, helpers_1.throwErrorHelper)("ERROR.RESERVATIONS.INVALID_QUERY_PARAMS", 400);
        }
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.getClientReservationsValidator = getClientReservationsValidator;
