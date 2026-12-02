import { Router } from "express";
import createAdminRoutes from "./create_business_admin/create_business_admin.route";
import getBusinessPlanTiersRoute from "./get_business_subscription/get_business_plan_tiers.route";

const router = Router();

router.use("/register", createAdminRoutes);
router.use(getBusinessPlanTiersRoute);

export default router;
