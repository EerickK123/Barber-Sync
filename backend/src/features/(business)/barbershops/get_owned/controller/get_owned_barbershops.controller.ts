import { NextFunction, Request, Response } from "express";
import {
  createResponseHelper,
  throwErrorHelper,
} from "../../../../../global/helpers";
import {
  getOwnedBarbershopDetail,
  getOwnedBarbershops,
} from "../service/get_owned_barbershops.service";

export const getOwnedBarbershopsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userUuid = req.userPayload?.uuid;
    if (!userUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const barbershops = await getOwnedBarbershops(userUuid);
    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { barbershops },
          "SUCCESS.BARBERSHOPS.RECOVERED",
        ),
      );
  } catch (error) {
    next(error);
  }
};

export const getOwnedBarbershopDetailController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userUuid = req.userPayload?.uuid;
    if (!userUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const barbershop = await getOwnedBarbershopDetail(
      userUuid,
      Number(req.params.barbershop_id),
    );
    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { barbershop },
          "SUCCESS.BARBERSHOP.DETAIL_RECOVERED",
        ),
      );
  } catch (error) {
    next(error);
  }
};
