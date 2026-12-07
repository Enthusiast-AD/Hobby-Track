import jwt from "jsonwebtoken";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.js";

export const verifyJWT = asyncHandler(async (req, _, next) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new ApiError(500, "Server authentication is not configured");
    }

    const authHeader = req.header("Authorization");
    const bearerToken =
        typeof authHeader === "string" && authHeader.startsWith("Bearer ")
            ? authHeader.slice(7).trim()
            : null;
    const token = req.cookies?.accessToken || bearerToken;

    if (!token) {
        throw new ApiError(401, "Unauthorized request");
    }

    let decodedToken;
    try {
        decodedToken = jwt.verify(token, secret);
    } catch {
        throw new ApiError(401, "Invalid or expired access token");
    }

    const userDoc = await User.findById(decodedToken?._id).select("-password -googleId");
    if (!userDoc) {
        throw new ApiError(401, "Invalid access token");
    }

    if ((decodedToken.tokenVersion ?? 0) !== (userDoc.tokenVersion ?? 0)) {
        throw new ApiError(401, "Access token has been revoked");
    }

    if (decodedToken.scope === "cli" && decodedToken.jti) {
        const now = Date.now();
        const entry = (userDoc.cliTokens || []).find(
            (t) => t.tokenId === decodedToken.jti && new Date(t.expiresAt).getTime() > now
        );
        if (!entry) {
            throw new ApiError(401, "CLI token has been revoked");
        }
        const lastUsedMs = entry.lastUsedAt ? new Date(entry.lastUsedAt).getTime() : 0;
        if (!lastUsedMs || now - lastUsedMs > 5 * 60 * 1000) {
            User.updateOne(
                { _id: userDoc._id, "cliTokens.tokenId": decodedToken.jti },
                { $set: { "cliTokens.$.lastUsedAt": new Date(now) } }
            ).catch(() => {});
        }
    }

    const cleanUser = userDoc.toObject();
    delete cleanUser.cliTokens;
    req.user = cleanUser;
    next();
});

export const optionalVerifyJWT = asyncHandler(async (req, _, next) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        req.user = null;
        return next();
    }

    const authHeader = req.header("Authorization");
    const bearerToken =
        typeof authHeader === "string" && authHeader.startsWith("Bearer ")
            ? authHeader.slice(7).trim()
            : null;
    const token = req.cookies?.accessToken || bearerToken;

    if (!token) {
        req.user = null;
        return next();
    }

    try {
        const decodedToken = jwt.verify(token, secret);
        const userDoc = await User.findById(decodedToken?._id).select("-password -googleId");
        if (
            !userDoc ||
            (decodedToken.tokenVersion ?? 0) !== (userDoc.tokenVersion ?? 0)
        ) {
            req.user = null;
            return next();
        }
        const cleanUser = userDoc.toObject();
        delete cleanUser.cliTokens;
        req.user = cleanUser;
    } catch {
        req.user = null;
    }

    return next();
});
