import { NextFunction, Request, Response } from "express";
import {
  createResponseHelper,
  throwErrorHelper,
} from "../../../../global/helpers";
import {
  cancelBusinessReservation,
  getBusinessReservations,
} from "./get_business_reservations.service";

export const getBusinessReservationsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userUuid = req.userPayload?.uuid;
    if (!userUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const query = {
      startDate:
        typeof req.query.startDate === "string"
          ? req.query.startDate
          : undefined,
      endDate:
        typeof req.query.endDate === "string" ? req.query.endDate : undefined,
      status:
        typeof req.query.status === "string"
          ? Number(req.query.status)
          : undefined,
      employeeId:
        typeof req.query.employeeId === "string"
          ? Number(req.query.employeeId)
          : undefined,
      page: Number(req.query.page ?? 1),
      limit: Number(req.query.limit ?? 20),
    };
    const result = await getBusinessReservations(
      userUuid,
      Number(req.params.barbershop_id),
      query,
    );
    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          result,
          "SUCCESS.RESERVATIONS.RECOVERED",
        ),
      );
  } catch (error) {
    next(error);
  }
};

export const cancelBusinessReservationController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userUuid = req.userPayload?.uuid;
    if (!userUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    await cancelBusinessReservation(
      userUuid,
      Number(req.params.barbershop_id),
      Number(req.params.reservation_id),
    );
    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { cancelled: true },
          "SUCCESS.RESERVATION.CANCELLED",
        ),
      );
  } catch (error) {
    next(error);
  }
};
