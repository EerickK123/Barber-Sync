import { Router } from "express";
import createAdminRoutes from "./create_business_admin/create_business_admin.route";

const router = Router();

router.use("/register", createAdminRoutes);

export default router;
