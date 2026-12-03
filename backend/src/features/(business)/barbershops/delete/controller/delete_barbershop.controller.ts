import { NextFunction, Request, Response } from "express";
import { createResponseHelper, throwErrorHelper } from "../../../../../global/helpers";
import { deleteBarbershop } from "../service/delete_barbershop.service";

export const deleteBarbershopController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userUuid = req.userPayload?.uuid;
    if (!userUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const barbershopId = Number(req.params.barbershop_id);
    await deleteBarbershop(userUuid, barbershopId);

    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { deleted: true, barbershopId },
          "SUCCESS.BARBERSHOP.DELETED",
        ),
      );
  } catch (error) {
    next(error);
  }
};
