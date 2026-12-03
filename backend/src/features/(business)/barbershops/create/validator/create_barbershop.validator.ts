import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { createResponseHelper } from "../../../../../global/helpers";
import {
  isAllowedImageFile,
  MAX_IMAGE_FILE_SIZE,
} from "../../../../../global/lib/multer";
import { cleanupBarbershopUploads } from "../service/create_barbershop.service";

const createBarbershopSchema = z.object({
  barbershop_name: z.string().trim().min(2).max(150),
  barbershop_phone: z
    .string()
    .trim()
    .min(7)
    .max(20)
    .regex(/^[0-9+]+$/),
  barbershop_address: z.string().trim().min(5).max(200),
  barbershop_description: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .transform((value) => value || null),
});

export const createBarbershopValidator = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const rawBody =
      typeof req.body.data === "string"
        ? JSON.parse(req.body.data)
        : req.body.data ?? req.body;
    const input =
      rawBody && typeof rawBody === "object"
        ? rawBody.create_barbershop_data ?? rawBody
        : rawBody;
    const result = createBarbershopSchema.safeParse(input);

    if (!result.success) {
      await cleanupBarbershopUploads(getUploadedFiles(req));
      res
        .status(400)
        .json(
          createResponseHelper(
            false,
            {},
            "ERROR.BARBERSHOP.INVALID_CREATE_DATA",
          ),
        );
      return;
    }

    const invalidFile = getUploadedFiles(req).find(
      (file) =>
        !isAllowedImageFile(file.originalname, file.mimetype) ||
        file.size > MAX_IMAGE_FILE_SIZE,
    );

    if (invalidFile) {
      await cleanupBarbershopUploads(getUploadedFiles(req));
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
    await cleanupBarbershopUploads(getUploadedFiles(req));
    if (error instanceof SyntaxError) {
      res
        .status(400)
        .json(
          createResponseHelper(
            false,
            {},
            "ERROR.BARBERSHOP.INVALID_CREATE_DATA",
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