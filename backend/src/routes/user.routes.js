import { Router } from "express";
import {
    getUserByUsername,
    updateUsername,
    getPrivacySettings,
    updatePrivacySettings,
    getPublicReadmeCardSvg,
} from "../controllers/user.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/u/:username/card.svg", getPublicReadmeCardSvg);
router.get("/u/:username", getUserByUsername);
router.post("/onboarding", verifyJWT, updateUsername);
router.get("/privacy", verifyJWT, getPrivacySettings);
router.patch("/privacy", verifyJWT, updatePrivacySettings);

export default router;
