import { Router } from "express";
import createAdminRoutes from "./admins/create_business_admin.route";
import getBusinessPlanTiersRoute from "./subscriptions/get_business_plan_tiers.route";

const router = Router();

router.use("/register", createAdminRoutes);
router.use(getBusinessPlanTiersRoute);

export default router;
