import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { throwErrorHelper } from "../../../../../global/helpers";

export const rotateBarbershopPrivateCodeValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const schema = z.object({
      barbershop_id: z.coerce.number().int().positive(),
    });
    const result = schema.safeParse(req.params);

    if (!result.success) {
      throwErrorHelper("ERROR.BARBERSHOP.INVALID_ID", 400);
    } else {
      req.params.barbershop_id = String(result.data.barbershop_id);
    }

    next();
  } catch (error) {
    next(error);
  }
};
