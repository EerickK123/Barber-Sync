import { Router } from "express";
import {
  getOwnedBarbershopDetailController,
  getOwnedBarbershopsController,
} from "./controller/get_owned_barbershops.controller";
import { ownedBarbershopIdValidator } from "./validator/get_owned_barbershops.validator";

const router = Router();

router.get("/barbershops", getOwnedBarbershopsController);
router.get(
  "/barbershops/:barbershop_id",
  ownedBarbershopIdValidator,
  getOwnedBarbershopDetailController,
);

export default router;
