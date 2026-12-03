import { NextFunction, Request, Response } from "express";
import {
  createResponseHelper,
  throwErrorHelper,
} from "../../../../../global/helpers";
import { createBarbershopService } from "../service/create_barbershop_service.service";

export const createBarbershopServiceController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userUuid = req.userPayload?.uuid;
    if (!userUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const service = await createBarbershopService(
      userUuid,
      Number(req.params.barbershop_id),
      req.body,
    );

    res
      .status(201)
      .json(createResponseHelper(true, { service }, "SUCCESS.SERVICES.CREATED"));
  } catch (error) {
    next(error);
  }
};
