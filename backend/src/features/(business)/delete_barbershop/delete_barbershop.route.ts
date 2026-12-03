import { Router } from "express";
import { ownedBarbershopIdValidator } from "../get_owned_barbershops/validator/get_owned_barbershops.validator";
import { deleteBarbershopController } from "./delete_barbershop.controller";

const router = Router();

router.delete(
  "/barbershops/:barbershop_id",
  ownedBarbershopIdValidator,
  deleteBarbershopController,
);

export default router;
