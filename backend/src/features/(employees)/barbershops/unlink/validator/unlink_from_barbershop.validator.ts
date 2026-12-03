import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { createResponseHelper } from "../../../../../global/helpers";

const unlinkEmployeeSchema = z.object({
  barbershop_id: z.coerce.number().int().positive(),
});

export const unlinkEmployeeFromBarbershopValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const result = unlinkEmployeeSchema.safeParse(req.params);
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
