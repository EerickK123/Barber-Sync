import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { createResponseHelper } from "../../../../global/helpers";
import {
  isAllowedImageFile,
  MAX_IMAGE_FILE_SIZE,
} from "../../../../global/lib/multer";
import { cleanupBarbershopUploads } from "../../create_barbershop/service/create_barbershop.service";

const updateBarbershopParamsSchema = z.object({
  barbershop_id: z.coerce.number().int().positive(),
});

const updateBarbershopDataSchema = z.object({
  barbershop_name: z.string().trim().min(2).max(150).optional(),
  barbershop_phone: z
    .string()
    .trim()
    .min(7)
    .max(20)
    .regex(/^[0-9+]+$/)
    .optional(),
  barbershop_address: z.string().trim().min(5).max(200).optional(),
  barbershop_description: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .transform((value) =>
      value === undefined ? undefined : value || null,
    ),
});

export const updateBarbershopParamsValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const result = updateBarbershopParamsSchema.safeParse(req.params);
  if (!result.success) {
    res
      .status(400)
      .json(
        createResponseHelper(false, {}, "ERROR.BARBERSHOP.INVALID_ID"),
      );
    return;
  }

  req.params.barbershop_id = String(result.data.barbershop_id);
  next();
};

export const updateBarbershopDataValidator = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const uploadedFiles = getUploadedFiles(req);
  try {
    const body = req.body ?? {};
    const rawBody =
      typeof body.data === "string"
        ? JSON.parse(body.data)
        : body.data ?? body;
    const input =
      rawBody && typeof rawBody === "object"
        ? rawBody.update_barbershop_data ?? rawBody
        : rawBody;
    const result = updateBarbershopDataSchema.safeParse(input);

    if (
      !result.success ||
      (!Object.values(result.data ?? {}).some(
        (value) => value !== undefined,
      ) &&
        uploadedFiles.length === 0)
    ) {
      await cleanupBarbershopUploads(uploadedFiles);
      res
        .status(400)
        .json(
          createResponseHelper(
            false,
            {},
            "ERROR.BARBERSHOP.INVALID_UPDATE_DATA",
          ),
        );
      return;
    }

    const invalidFile = uploadedFiles.find(
      (file) =>
        !isAllowedImageFile(file.originalname, file.mimetype) ||
        file.size > MAX_IMAGE_FILE_SIZE,
    );
    if (invalidFile) {
      await cleanupBarbershopUploads(uploadedFiles);
      res
        .status(400)
        .json(
          createResponseHelper(false, {}, "ERROR.BARBERSHOP.INVALID_IMAGE"),
        );
      return;
    }

    req.body = result.data;
    next();
  } catch (error) {
    await cleanupBarbershopUploads(uploadedFiles);
    if (error instanceof SyntaxError) {
      res
        .status(400)
        .json(
          createResponseHelper(
            false,
            {},
            "ERROR.BARBERSHOP.INVALID_UPDATE_DATA",
          ),
        );
      return;
    }
    next(error);
  }
};

const getUploadedFiles = (req: Request): Express.Multer.File[] => {
  const files = req.files as
    | Record<string, Express.Multer.File[]>
    | undefined;
  return Object.values(files ?? {}).flat();
};
