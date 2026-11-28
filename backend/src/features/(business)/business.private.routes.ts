import { Router } from "express";
import createBarbershopRoute from "./create_barbershop/create_barbershop.route";

const router = Router();

router.use("/createBarbershop", createBarbershopRoute);

export default router;