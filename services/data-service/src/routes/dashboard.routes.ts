import { Router } from "express";

import { getDashboard } from "../controllers/dashboard.controller";

const router = Router();

router.get("/executive-pulse", getDashboard);
router.get("/execution-delivery", getDashboard);
router.get("/mandays", getDashboard);
router.get("/cost-roi", getDashboard);

export default router;
