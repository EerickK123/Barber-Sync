import { NextFunction, Request, Response } from "express";
import {
  createResponseHelper,
  throwErrorHelper,
} from "../../../../global/helpers";
import {
  activateBarbershopService,
  deactivateBarbershopService,
  getBarbershopServices,
  updateBarbershopService,
} from "./manage_barbershop_services.service";

const getUserUuid = (req: Request): string => {
  const userUuid = req.userPayload?.uuid;
  if (!userUuid) {
    return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
  }
  return userUuid;
};

export const getBarbershopServicesController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const services = await getBarbershopServices(
      getUserUuid(req),
      Number(req.params.barbershop_id),
      req.query.include_inactive === "true",
    );
    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { services },
          "SUCCESS.SERVICES.RECOVERED",
        ),
      );
  } catch (error) {
    next(error);
  }
};

export const updateBarbershopServiceController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const service = await updateBarbershopService(
      getUserUuid(req),
      Number(req.params.barbershop_id),
      Number(req.params.service_id),
      req.body,
    );
    res
      .status(200)
      .json(
        createResponseHelper(true, { service }, "SUCCESS.SERVICES.UPDATED"),
      );
  } catch (error) {
    next(error);
  }
};

export const deactivateBarbershopServiceController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const service = await deactivateBarbershopService(
      getUserUuid(req),
      Number(req.params.barbershop_id),
      Number(req.params.service_id),
    );
    res
      .status(200)
      .json(
        createResponseHelper(true, { service }, "SUCCESS.SERVICES.DEACTIVATED"),
      );
  } catch (error) {
    next(error);
  }
};

export const activateBarbershopServiceController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const service = await activateBarbershopService(
      getUserUuid(req),
      Number(req.params.barbershop_id),
      Number(req.params.service_id),
    );
    res
      .status(200)
      .json(
        createResponseHelper(true, { service }, "SUCCESS.SERVICES.ACTIVATED"),
      );
  } catch (error) {
    next(error);
  }
};
