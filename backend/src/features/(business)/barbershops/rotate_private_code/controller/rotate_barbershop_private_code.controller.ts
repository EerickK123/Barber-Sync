import { Request, Response, NextFunction } from "express";
import {
  createResponseHelper,
  throwErrorHelper,
} from "../../../../../global/helpers";
import { rotateBarbershopPrivateCodeService } from "../service/rotate_barbershop_private_code.service";

export const rotateBarbershopPrivateCodeController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const adminUuid = req.userPayload?.uuid;
    if (!adminUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const barbershop = await rotateBarbershopPrivateCodeService(
      adminUuid,
      Number(req.params.barbershop_id),
    );

    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { barbershop },
          "SUCCESS.BARBERSHOP.PRIVATE_CODE_ROTATED",
        ),
      );
  } catch (error) {
    next(error);
  }
};
