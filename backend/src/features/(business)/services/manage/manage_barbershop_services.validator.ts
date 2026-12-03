import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { createResponseHelper } from "../../../../global/helpers";

const serviceIconSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/);

const serviceDurationSchema = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d:00$/)
  .refine((duration) => {
    const [hours, minutes] = duration.split(":").map(Number);
    const totalMinutes = hours * 60 + minutes;
    return totalMinutes > 0 && totalMinutes % 5 === 0;
  });

const priceSchema = z
  .number()
  .finite()
  .min(0)
  .max(99999999.99)
  .refine((price) => Number(price.toFixed(2)) === price);

export const serviceParamsValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const validId = (value: unknown) => {
    if (typeof value !== "string") return false;
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed > 0;
  };
  if (!validId(req.params.barbershop_id) || !validId(req.params.service_id)) {
    res
      .status(400)
      .json(createResponseHelper(false, {}, "ERROR.SERVICE.INVALID_ID"));
    return;
  }
  next();
};

export const serviceListQueryValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const includeInactive = req.query.include_inactive;
  if (
    includeInactive !== undefined &&
    includeInactive !== "true" &&
    includeInactive !== "false"
  ) {
    res
      .status(400)
      .json(createResponseHelper(false, {}, "ERROR.SERVICE.INVALID_QUERY"));
    return;
  }
  next();
};

export const updateBarbershopServiceValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const schema = z
    .object({
      service_name: z.string().trim().min(1).max(150).optional(),
      service_duration: serviceDurationSchema.optional(),
      price: priceSchema.optional(),
      service_icon: serviceIconSchema.nullable().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0);
  const result = schema.safeParse(req.body);
  if (!result.success) {
    res
      .status(400)
      .json(createResponseHelper(false, {}, "ERROR.SERVICE.INVALID_UPDATE_DATA"));
    return;
  }
  req.body = result.data;
  next();
};
