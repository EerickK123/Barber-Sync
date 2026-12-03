import { NextFunction, Request, Response } from "express";
import { createResponseHelper, throwErrorHelper } from "../../../../../global/helpers";
import { removeEmployeeFromBarbershop } from "../service/remove_employee_from_barbershop.service";

export const removeEmployeeFromBarbershopController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const adminUuid = req.userPayload?.uuid;
    if (!adminUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    await removeEmployeeFromBarbershop(
      adminUuid,
      Number(req.params.barbershop_id),
      Number(req.params.employee_id),
    );

    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { removed: true },
          "SUCCESS.EMPLOYEE.REMOVED",
        ),
      );
  } catch (error) {
    next(error);
  }
};
