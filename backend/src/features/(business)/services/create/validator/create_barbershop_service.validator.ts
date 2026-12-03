import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { createResponseHelper } from "../../../../../global/helpers";

const createBarbershopServiceSchema = z.object({
  service_name: z.string().trim().min(1).max(150),
  service_duration: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d:00$/)
    .refine((duration) => {
      const [hours, minutes] = duration.split(":").map(Number);
      const totalMinutes = hours * 60 + minutes;
      return totalMinutes > 0 && totalMinutes % 5 === 0;
    }),
  price: z
    .number()
    .finite()
    .min(0)
    .max(99999999.99)
    .refine((price) => Number(price.toFixed(2)) === price),
  service_icon: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/),
});

export const createBarbershopServiceValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const result = createBarbershopServiceSchema.safeParse(req.body);
  if (!result.success) {
    res
      .status(400)
      .json(
        createResponseHelper(
          false,
          {},
          "ERROR.SERVICE.INVALID_CREATE_DATA",
        ),
      );
    return;
  }

  req.body = result.data;
  next();
};
