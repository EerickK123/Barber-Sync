import { Router } from "express";
import createEmployeeRoute from "./profiles/create/create_employee.route";

const router = Router();

router.use("/register", createEmployeeRoute);

export default router;
