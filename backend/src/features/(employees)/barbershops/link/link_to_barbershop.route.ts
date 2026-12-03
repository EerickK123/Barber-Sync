import { Router } from "express";
import { joinEmployeeToBarbershopbyCodeValidator } from "./validator/link_to_barbershop.validator";
import { joinEmployeeToBarbershopByCodeController } from "./controller/link_to_barbershop.controller";
import {
  resolveEmployeeJoinScope,
  subscriptionLimitMiddleware,
} from "../../../../global/middlewares";

const router = Router();

router.post(
  "/",
  joinEmployeeToBarbershopbyCodeValidator,
  subscriptionLimitMiddleware("employees", resolveEmployeeJoinScope),
  joinEmployeeToBarbershopByCodeController,
);

export default router;
