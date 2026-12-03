import { NextFunction, Request, Response } from "express";
import {
  createResponseHelper,
  throwErrorHelper,
} from "../../../../global/helpers";
import { getBarbershopEmployees } from "./get_barbershop_employees.service";

export const getBarbershopEmployeesController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userUuid = req.userPayload?.uuid;
    if (!userUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const employees = await getBarbershopEmployees(
      userUuid,
      Number(req.params.barbershop_id),
      req.query.include_inactive === "true",
    );
    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { employees },
          "SUCCESS.EMPLOYEES.RECOVERED",
        ),
      );
  } catch (error) {
    next(error);
  }
};
