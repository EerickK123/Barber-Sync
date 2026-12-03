import { Response, Request, NextFunction } from "express";
import { createResponseHelper } from "../../../../../global/helpers";
import { z } from "zod";

export const syncEmployeeServicesValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const schema = z.object({
    service_ids: z
      .array(z.number().int().positive())
      .min(1)
      .max(100)
      .refine(
        (serviceIds) => new Set(serviceIds).size === serviceIds.length,
        "Service IDs must not be duplicated",
      ),
  });

  const result = schema.safeParse(req.body);

  if (!result.success) {
    return res
      .status(400)
      .json(
        createResponseHelper(false, {}, `ERROR.SYNC_SERVICES.INVALID_DATA`),
      );
  } else {
    next();
  }
};
