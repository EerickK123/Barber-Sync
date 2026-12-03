import { Request, Response, NextFunction } from "express";
import { createResponseHelper } from "../../../../../global/helpers";
import { revokeSessionService } from "../service/revoke_session.service";

export const revokeSessionController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const result = await revokeSessionService(
      req.userPayload!.uuid,
      req.body.refresh_token,
    );

    res
      .status(200)
      .json(
        createResponseHelper(true, result, "SUCCESS.SESSION.REVOKED"),
      );
  } catch (error) {
    next(error);
  }
};
