import { Router } from "express";
import {
    createHabit,
    getHabits,
    updateHabit,
    toggleArchiveHabit,
    deleteHabit,
} from "../controllers/habit.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyJWT);

router.route("/").post(createHabit).get(getHabits);
router.route("/:habitId").patch(updateHabit).delete(deleteHabit);
router.route("/:habitId/archive").patch(toggleArchiveHabit);

export default router;
