import { Router } from "express";
import { ownedBarbershopIdValidator } from "../get_owned/validator/get_owned_barbershops.validator";
import { deleteBarbershopController } from "./controller/delete_barbershop.controller";

const router = Router();

router.delete(
  "/barbershops/:barbershop_id",
  ownedBarbershopIdValidator,
  deleteBarbershopController,
);

export default router;
