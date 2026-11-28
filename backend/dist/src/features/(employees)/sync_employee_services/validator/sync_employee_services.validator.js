"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncEmployeeServicesValidator = void 0;
const helpers_1 = require("../../../../global/helpers");
const zod_1 = require("zod");
const syncEmployeeServicesValidator = (req, res, next) => {
    const schema = zod_1.z.object({
        service_ids: zod_1.z
            .array(zod_1.z.number().int().positive())
            .min(1)
            .max(100)
            .refine((serviceIds) => new Set(serviceIds).size === serviceIds.length, "Service IDs must not be duplicated"),
    });
    const result = schema.safeParse(req.body);
    if (!result.success) {
        return res
            .status(400)
            .json((0, helpers_1.createResponseHelper)(false, {}, `ERROR.SYNC_SERVICES.INVALID_DATA`));
    }
    else {
        next();
    }
};
exports.syncEmployeeServicesValidator = syncEmployeeServicesValidator;
