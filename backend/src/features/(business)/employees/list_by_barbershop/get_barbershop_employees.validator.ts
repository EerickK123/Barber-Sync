import { NextFunction, Request, Response } from "express";
import { createResponseHelper } from "../../../../global/helpers";

export const getBarbershopEmployeesValidator = (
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
      .json(
        createResponseHelper(false, {}, "ERROR.EMPLOYEE.INVALID_QUERY"),
      );
    return;
  }
  next();
};
