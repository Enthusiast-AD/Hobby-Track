import { Router } from "express";
import {
    getUserStats,
    createActivityLog,
    undoTodayLog,
    getActivitiesByDate,
    getMonthlyWrapped,
    getPublicWrapped,
    getFocusStats,
} from "../controllers/activity.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/stats/:userId", getUserStats);
router.get("/date/:userId/:date", verifyJWT, getActivitiesByDate);
router.get("/focus-stats", verifyJWT, getFocusStats);
router.post("/log", verifyJWT, createActivityLog);
router.delete("/log/:habitId/today", verifyJWT, undoTodayLog);
router.get("/wrapped/:year/:month", verifyJWT, getMonthlyWrapped);
router.get("/public/wrapped/:username/:year/:month", getPublicWrapped);

export default router;
