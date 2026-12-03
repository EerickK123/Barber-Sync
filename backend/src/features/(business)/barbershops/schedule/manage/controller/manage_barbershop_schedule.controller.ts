import { NextFunction, Request, Response } from "express";
import {
  createResponseHelper,
  throwErrorHelper,
} from "../../../../../../global/helpers";
import {
  getBarbershopScheduleService,
  saveBarbershopScheduleService,
} from "../service/manage_barbershop_schedule.service";
import { ManageBarbershopScheduleDTO } from "../types/manage_barbershop_schedule.types";

export const getBarbershopScheduleController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userUuid = req.userPayload?.uuid;
    if (!userUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const schedule = await getBarbershopScheduleService(
      userUuid,
      Number(req.params.barbershop_id),
    );
    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { schedule },
          "SUCCESS.BARBERSHOP.SCHEDULE_RECOVERED",
        ),
      );
  } catch (error) {
    next(error);
  }
};

export const saveBarbershopScheduleController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userUuid = req.userPayload?.uuid;
    if (!userUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const { schedule } = req.body as ManageBarbershopScheduleDTO;
    const savedSchedule = await saveBarbershopScheduleService(
      userUuid,
      Number(req.params.barbershop_id),
      schedule,
    );
    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { schedule: savedSchedule },
          "SUCCESS.BARBERSHOP.SCHEDULE_SAVED",
        ),
      );
  } catch (error) {
    next(error);
  }
};
