import { NextFunction, Request, Response } from "express";
import { createResponseHelper, throwErrorHelper } from "../../../../global/helpers";
import { cleanupBarbershopUploads } from "../../create_barbershop/service/create_barbershop.service";
import { updateBarbershop } from "../service/update_barbershop.service";

export const updateBarbershopController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const files = req.files as
    | Record<string, Express.Multer.File[]>
    | undefined;
  const profileFile = files?.barbershop_profile?.[0] ?? null;
  const coverFile = files?.barbershop_cover?.[0] ?? null;
  const uploadedFiles = [profileFile, coverFile].filter(
    (file): file is Express.Multer.File => Boolean(file),
  );

  try {
    const adminUuid = req.userPayload?.uuid;
    if (!adminUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }

    const result = await updateBarbershop(
      adminUuid,
      Number(req.params.barbershop_id),
      req.body,
      profileFile,
      coverFile,
    );

    res
      .status(200)
      .json(
        createResponseHelper(
          true,
          result,
          result.cleanupPending.length > 0
            ? "WARNING.BARBERSHOP.UPDATED_IMAGE_CLEANUP_PENDING"
            : "SUCCESS.BARBERSHOP.UPDATED",
        ),
      );
  } catch (error) {
    next(error);
  } finally {
    await cleanupBarbershopUploads(uploadedFiles);
  }
};
