import { NextFunction, Request, Response } from "express";
import {
  createResponseHelper,
  throwErrorHelper,
} from "../../../../global/helpers";
import {
  getBusinessPlanTiersService,
  getBusinessSubscription,
  getBusinessSubscriptionHistory,
} from "./get_business_subscription.service";

const requireUserUuid = (req: Request): string => {
  const userUuid = req.userPayload?.uuid;
  if (!userUuid) {
    return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
  }
  return userUuid;
};

export const getBusinessSubscriptionController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const subscription = await getBusinessSubscription(requireUserUuid(req));
    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { subscription },
          "SUCCESS.SUBSCRIPTION.RECOVERED",
        ),
      );
  } catch (error) {
    next(error);
  }
};

export const getBusinessSubscriptionHistoryController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const history = await getBusinessSubscriptionHistory(requireUserUuid(req));
    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          { history },
          "SUCCESS.SUBSCRIPTION.HISTORY_RECOVERED",
        ),
      );
  } catch (error) {
    next(error);
  }
};

export const getBusinessPlanTiersController = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const plans = await getBusinessPlanTiersService();
    res
      .status(200)
      .json(
        createResponseHelper(true, { plans }, "SUCCESS.SUBSCRIPTION.PLANS_RECOVERED"),
      );
  } catch (error) {
    next(error);
  }
};
