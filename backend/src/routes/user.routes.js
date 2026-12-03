import { Router } from "express";
import { getUserByUsername, updateUsername } from "../controllers/user.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/u/:username", getUserByUsername);
router.post("/onboarding", verifyJWT, updateUsername);

export default router;
