import { Request, Response, NextFunction } from "express";
import {
  createResponseHelper,
  throwErrorHelper,
} from "../../../../../global/helpers";
import { getBarbershopPrivateCodeService } from "../service/get_barbershop_private_code.service";

export const getBarbershopPrivateCodeController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const adminUuid = req.userPayload?.uuid;
    if (!adminUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const result = await getBarbershopPrivateCodeService(
      adminUuid,
      Number(req.params.barbershop_id),
    );

    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { barbershop: result },
          "SUCCESS.BARBERSHOP.PRIVATE_CODE_RECOVERED",
        ),
      );
  } catch (error) {
    next(error);
  }
};
