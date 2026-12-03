import { NextFunction, Request, Response } from "express";
import { createResponseHelper } from "../../../../../global/helpers";

export const ownedBarbershopIdValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const barbershopId = Number(req.params.barbershop_id);
  if (!Number.isSafeInteger(barbershopId) || barbershopId < 1) {
    res
      .status(400)
      .json(
        createResponseHelper(false, {}, "ERROR.BARBERSHOP.INVALID_ID"),
      );
    return;
  }
  next();
};
