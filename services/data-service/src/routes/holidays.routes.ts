import { Router } from "express";

import { getHolidays, postHoliday } from "../controllers/holiday.controller";

const router = Router();

router.get("/", getHolidays);
router.post("/", postHoliday);

export default router;
