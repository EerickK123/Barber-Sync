import { Router } from "express";
import { revokeSessionValidator } from "./validator/revoke_session.validator";
import { revokeSessionController } from "./controller/revoke_session.controller";

const router = Router();

router.delete("/revoke", revokeSessionValidator, revokeSessionController);

export default router;
