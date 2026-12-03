import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { createResponseHelper } from "../../../../../global/helpers";

const removeEmployeeSchema = z.object({
  barbershop_id: z.coerce.number().int().positive(),
  employee_id: z.coerce.number().int().positive(),
});

export const removeEmployeeFromBarbershopValidator = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const result = removeEmployeeSchema.safeParse(req.params);
  if (!result.success) {
    const invalidField = result.error.issues[0]?.path[0];
    const errorCode =
      invalidField === "barbershop_id"
        ? "ERROR.BARBERSHOP.INVALID_ID"
        : "ERROR.EMPLOYEE.INVALID_ID";

    res.status(400).json(createResponseHelper(false, {}, errorCode));
    return;
  }

  req.params.barbershop_id = String(result.data.barbershop_id);
  req.params.employee_id = String(result.data.employee_id);
  next();
};
