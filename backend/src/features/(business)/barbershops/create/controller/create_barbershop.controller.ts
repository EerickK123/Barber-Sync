import { Request, Response, NextFunction } from "express";
import {
  createResponseHelper,
  throwErrorHelper,
} from "../../../../../global/helpers";
import {
  cleanupBarbershopUploads,
  createBarbershopService,
} from "../service/create_barbershop.service";

export const createBarbershopController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const files = req.files as Record<string, Express.Multer.File[]> | undefined;
  const profileFile = files?.barbershop_profile?.[0];
  const coverFile = files?.barbershop_cover?.[0];
  const uploadedFiles = [profileFile, coverFile].filter(
    (file): file is Express.Multer.File => Boolean(file),
  );

  try {
    const adminUserUuid = req.userPayload?.uuid;
    if (!adminUserUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const barbershop = await createBarbershopService(
      adminUserUuid,
      req.body,
      profileFile ?? null,
      coverFile ?? null,
    );

    res
      .status(201)
      .json(
        createResponseHelper(
          true,
          { barbershop },
          "SUCCESS.BARBERSHOP.CREATED",
        ),
      );
  } catch (error) {
    next(error);
  } finally {
    await cleanupBarbershopUploads(uploadedFiles);
  }
};
