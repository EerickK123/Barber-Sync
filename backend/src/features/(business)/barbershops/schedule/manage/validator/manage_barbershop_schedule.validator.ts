import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  createResponseHelper,
  throwErrorHelper,
} from "../../../../../../global/helpers";

const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

const scheduleEntrySchema = z
  .object({
    day_of_week: z.number().int().min(0).max(6),
    open_time: z.string().regex(timePattern),
    close_time: z.string().regex(timePattern),
  })
  .strict()
  .superRefine((entry, context) => {
    const [openHour, openMinute] = entry.open_time.split(":").map(Number);
    const [closeHour, closeMinute] = entry.close_time.split(":").map(Number);
    const openMinutes = openHour * 60 + openMinute;
    const closeMinutes = closeHour * 60 + closeMinute;

    if (openMinute % 5 !== 0) {
      context.addIssue({
        code: "custom",
        path: ["open_time"],
        message: "Opening time must align to a five-minute slot.",
      });
    }

    if (closeMinute % 5 !== 0) {
      context.addIssue({
        code: "custom",
        path: ["close_time"],
        message: "Closing time must align to a five-minute slot.",
      });
    }

    if (closeMinutes <= openMinutes) {
      context.addIssue({
        code: "custom",
        path: ["close_time"],
        message: "Closing time must be after opening time.",
      });
    }
  });

const scheduleSchema = z
  .object({
    schedule: z.array(scheduleEntrySchema).max(7),
  })
  .strict()
  .superRefine((data, context) => {
    const days = new Set<number>();
    data.schedule.forEach((entry, index) => {
      if (days.has(entry.day_of_week)) {
        context.addIssue({
          code: "custom",
          path: ["schedule", index, "day_of_week"],
          message: "Each weekday can only appear once.",
        });
      }
      days.add(entry.day_of_week);
    });
  });

export const barbershopScheduleParamsValidator = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  try {
    const result = z
      .object({ barbershop_id: z.coerce.number().int().positive() })
      .safeParse(req.params);

    if (!result.success) {
      return throwErrorHelper("ERROR.BARBERSHOP.INVALID_ID", 400);
    }

    req.params.barbershop_id = String(result.data.barbershop_id);
    next();
  } catch (error) {
    next(error);
  }
};

export const updateBarbershopScheduleValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const result = scheduleSchema.safeParse(req.body);
  if (!result.success) {
    res
      .status(400)
      .json(
        createResponseHelper(
          false,
          {},
          "ERROR.BARBERSHOP.INVALID_SCHEDULE",
        ),
      );
    return;
  }

  req.body = result.data;
  next();
};
