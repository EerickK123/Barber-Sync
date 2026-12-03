import { Router } from "express";
import {
  getBusinessSubscriptionController,
  getBusinessSubscriptionHistoryController,
} from "./manage/get_business_subscription.controller";

const router = Router();

router.get("/subscription", getBusinessSubscriptionController);
router.get(
  "/subscription/history",
  getBusinessSubscriptionHistoryController,
);

export default router;
