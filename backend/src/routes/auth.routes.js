import { Router } from "express";
import {
    googleLogin,
    signup,
    login,
    getMe,
    createCliToken,
    listCliTokens,
    revokeCliToken,
    revokeTokens,
} from "../controllers/auth.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/google", googleLogin);
router.post("/signup", signup);
router.post("/login", login);
router.get("/me", verifyJWT, getMe);
router.post("/cli-token", verifyJWT, createCliToken);
router.get("/cli-tokens", verifyJWT, listCliTokens);
router.delete("/cli-tokens/:tokenId", verifyJWT, revokeCliToken);
router.post("/revoke-tokens", verifyJWT, revokeTokens);

export default router;
