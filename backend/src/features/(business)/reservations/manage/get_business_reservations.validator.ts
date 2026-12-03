import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import Dayjs from "../../../../global/lib/dayjs";
import { createResponseHelper } from "../../../../global/helpers";

const validDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Dayjs(value, "YYYY-MM-DD", true).isValid();

export const businessReservationsQueryValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const schema = z
    .object({
      startDate: z.string().refine(validDate).optional(),
      endDate: z.string().refine(validDate).optional(),
      status: z.coerce.number().int().min(1).max(4).optional(),
      employeeId: z.coerce.number().int().positive().optional(),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
    })
    .refine(
      ({ startDate, endDate }) =>
        !startDate || !endDate || startDate <= endDate,
    );
  const result = schema.safeParse(req.query);
  if (!result.success) {
    res
      .status(400)
      .json(
        createResponseHelper(false, {}, "ERROR.RESERVATION.INVALID_QUERY"),
      );
    return;
  }

  next();
};

export const businessReservationIdsValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const reservationId = Number(req.params.reservation_id);
  if (!Number.isSafeInteger(reservationId) || reservationId < 1) {
    res
      .status(400)
      .json(
        createResponseHelper(false, {}, "ERROR.RESERVATION.INVALID_ID"),
      );
    return;
  }
  next();
};
