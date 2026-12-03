import { Router } from "express";
import createClientRoutes from "./profiles/create/create_client.route";

const router = Router();

router.use("/register", createClientRoutes);

export default router;
