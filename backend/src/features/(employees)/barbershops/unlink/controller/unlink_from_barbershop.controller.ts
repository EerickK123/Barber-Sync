import { NextFunction, Request, Response } from "express";
import { createResponseHelper, throwErrorHelper } from "../../../../../global/helpers";
import { unlinkEmployeeFromBarbershop } from "../service/unlink_from_barbershop.service";

export const unlinkEmployeeFromBarbershopController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const employeeUuid = req.userPayload?.uuid;
    if (!employeeUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    await unlinkEmployeeFromBarbershop(
      employeeUuid,
      Number(req.params.barbershop_id),
    );

    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { unlinked: true },
          "SUCCESS.EMPLOYEE.UNLINKED",
        ),
      );
  } catch (error) {
    next(error);
  }
};
