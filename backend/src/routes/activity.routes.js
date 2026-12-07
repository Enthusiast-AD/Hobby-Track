import { Router } from "express";
import {
    getUserStats,
    createActivityLog,
    undoTodayLog,
    getActivitiesByDate,
    getMonthlyWrapped,
    getYearlyWrapped,
    getPublicWrapped,
    getPublicYearlyWrapped,
    getWrappedAvailability,
    getFocusStats,
    useStreakFreeze,
} from "../controllers/activity.controllers.js";
import { verifyJWT, optionalVerifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/stats/:userId", optionalVerifyJWT, getUserStats);
router.get("/date/:userId/:date", verifyJWT, getActivitiesByDate);
router.get("/focus-stats", verifyJWT, getFocusStats);
router.post("/log", verifyJWT, createActivityLog);
router.post("/streak-freeze", verifyJWT, useStreakFreeze);
router.delete("/log/:habitId/today", verifyJWT, undoTodayLog);
router.get("/wrapped/availability", verifyJWT, getWrappedAvailability);
router.get("/wrapped/year/:year", verifyJWT, getYearlyWrapped);
router.get("/wrapped/:year/:month", verifyJWT, getMonthlyWrapped);
router.get("/public/wrapped/:username/year/:year", getPublicYearlyWrapped);
router.get("/public/wrapped/:username/:year/:month", getPublicWrapped);

export default router;
