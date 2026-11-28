"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getEmployeeAgendaValidator = void 0;
const helpers_1 = require("../../../../global/helpers");
const zod_1 = require("zod");
const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;
const getEmployeeAgendaValidator = (req, res, next) => {
    const schema = zod_1.z.object({
        startDate: zod_1.z.string().regex(dateOnlyRegex).optional(),
        endDate: zod_1.z.string().regex(dateOnlyRegex).optional(),
        status: zod_1.z.coerce.number().int().min(1).max(4).optional(),
        page: zod_1.z.coerce.number().int().min(1).optional(),
        limit: zod_1.z.coerce.number().int().min(1).optional(),
    });
    const result = schema.safeParse(req.query);
    if (!result.success) {
        return res
            .status(400)
            .json((0, helpers_1.createResponseHelper)(false, {}, "ERROR.EMPLOYEE_AGENDA.INVALID_DATA"));
    }
    next();
};
exports.getEmployeeAgendaValidator = getEmployeeAgendaValidator;
