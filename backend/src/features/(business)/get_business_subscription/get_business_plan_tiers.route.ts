import { Router } from "express";
import { getBusinessPlanTiersController } from "./get_business_subscription.controller";

const router = Router();

router.get("/plans", getBusinessPlanTiersController);

export default router;
