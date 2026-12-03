import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { User } from "../models/user.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const generateToken = (user, { expiresIn = "7d", scope = null, jti = null } = {}) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new ApiError(500, "Server authentication is not configured");
    }

    const payload = {
        _id: user._id,
        email: user.email,
        tokenVersion: user.tokenVersion ?? 0,
        ...(scope ? { scope } : {}),
        ...(jti ? { jti } : {}),
    };

    return jwt.sign(payload, secret, { expiresIn });
};

const googleLogin = asyncHandler(async (req, res) => {
    const { idToken } = req.body;

    if (typeof idToken !== "string" || !idToken.trim()) {
        throw new ApiError(400, "Google ID Token is required");
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
        throw new ApiError(500, "Google OAuth is not configured");
    }

    let ticket;
    try {
        ticket = await googleClient.verifyIdToken({
            idToken: idToken.trim(),
            audience: process.env.GOOGLE_CLIENT_ID,
        });
    } catch {
        throw new ApiError(401, "Invalid Google token");
    }

    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) {
        throw new ApiError(401, "Google account email is not verified");
    }

    const email = payload.email.trim().toLowerCase();
    const name = (payload.name || email.split("@")[0]).trim().slice(0, 80);
    const picture = payload.picture || "";
    const sub = payload.sub;

    let user = await User.findOne({ email });

    if (!user) {
        user = await User.create({
            email,
            fullName: name,
            avatar: picture,
            googleId: sub,
            isOnboardingComplete: false,
        });
    } else if (!user.googleId) {
        user.googleId = sub;
        if (!user.avatar && picture) {
            user.avatar = picture;
        }
        await user.save();
    }

    const token = generateToken(user);
    const loggedInUser = await User.findById(user._id).select("-password -googleId -cliTokens");

    return res.status(200).json(
        new ApiResponse(200, { user: loggedInUser, token }, "Google login successful")
    );
});

const signup = asyncHandler(async (req, res) => {
    const { fullName, email, password } = req.body;

    if (
        typeof fullName !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string"
    ) {
        throw new ApiError(400, "Full name, email, and password are required");
    }

    const trimmedName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!trimmedName || trimmedName.length > 80) {
        throw new ApiError(400, "Full name must be between 1 and 80 characters");
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
        throw new ApiError(400, "Please enter a valid email address");
    }

    if (password.length < 8 || password.length > 128) {
        throw new ApiError(400, "Password must be between 8 and 128 characters");
    }

    const existedUser = await User.findOne({ email: normalizedEmail });
    if (existedUser) {
        throw new ApiError(409, "An account with this email already exists");
    }

    const user = await User.create({
        fullName: trimmedName,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(trimmedName)}&background=0a192f&color=e2e8f0`,
        email: normalizedEmail,
        password,
        isOnboardingComplete: false,
    });

    const createdUser = await User.findById(user._id).select("-password -googleId -cliTokens");
    if (!createdUser) {
        throw new ApiError(500, "Could not create user account");
    }

    const token = generateToken(createdUser);

    return res.status(201).json(
        new ApiResponse(201, { user: createdUser, token }, "User registered successfully")
    );
});

const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
        throw new ApiError(400, "Email and password are required");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
        throw new ApiError(401, "Invalid email or password");
    }

    if (!user.password && user.googleId) {
        throw new ApiError(
            400,
            "This account uses Google Sign-In. Sign in on the web or use a CLI token from your profile."
        );
    }

    const isPasswordValid = await user.isPasswordCorrect(password);
    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid email or password");
    }

    const loggedInUser = await User.findById(user._id).select("-password -googleId -cliTokens");
    const token = generateToken(loggedInUser);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                user: loggedInUser,
                token,
            },
            "User logged in successfully"
        )
    );
});

const getMe = asyncHandler(async (req, res) => {
    return res.status(200).json(new ApiResponse(200, req.user, "Current user fetched"));
});

const createCliToken = asyncHandler(async (req, res) => {
    const rawName = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const name = rawName.slice(0, 40) || "CLI Token";
    const tokenId = crypto.randomBytes(12).toString("hex");
    const token = generateToken(req.user, {
        expiresIn: "90d",
        scope: "cli",
        jti: tokenId,
    });

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 90 * 86400000);
    const prefix = `${token.slice(0, 12)}...${token.slice(-6)}`;
    const tokenMeta = {
        tokenId,
        name,
        prefix,
        createdAt: now,
        expiresAt,
        lastUsedAt: null,
    };

    const userDoc = await User.findById(req.user._id).select("cliTokens");
    if (!userDoc) {
        throw new ApiError(404, "User not found");
    }

    const active = (userDoc.cliTokens || [])
        .filter((t) => new Date(t.expiresAt).getTime() > now.getTime())
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 9);

    userDoc.cliTokens = [tokenMeta, ...active];
    await userDoc.save();

    return res.status(200).json(
        new ApiResponse(
            200,
            { token, tokenMeta, expiresIn: "90d" },
            "CLI access token generated"
        )
    );
});

const listCliTokens = asyncHandler(async (req, res) => {
    const userDoc = await User.findById(req.user._id).select("cliTokens").lean();
    if (!userDoc) {
        throw new ApiError(404, "User not found");
    }

    const now = Date.now();
    const tokens = (userDoc.cliTokens || [])
        .filter((t) => new Date(t.expiresAt).getTime() > now)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(({ tokenId, name, prefix, createdAt, expiresAt, lastUsedAt }) => ({
            tokenId,
            name,
            prefix,
            createdAt,
            expiresAt,
            lastUsedAt,
        }));

    return res
        .status(200)
        .json(new ApiResponse(200, { tokens }, "CLI tokens retrieved"));
});

const revokeCliToken = asyncHandler(async (req, res) => {
    const { tokenId } = req.params;
    if (typeof tokenId !== "string" || !/^[a-f0-9]{16,32}$/.test(tokenId)) {
        throw new ApiError(400, "Invalid token ID");
    }

    const updated = await User.findOneAndUpdate(
        { _id: req.user._id, "cliTokens.tokenId": tokenId },
        { $pull: { cliTokens: { tokenId } } },
        { new: true }
    ).select("_id");

    if (!updated) {
        throw new ApiError(404, "CLI token not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, { tokenId }, "CLI token revoked"));
});

const revokeTokens = asyncHandler(async (req, res) => {
    const updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { $inc: { tokenVersion: 1 }, $set: { cliTokens: [] } },
        { new: true }
    ).select("-password -googleId -cliTokens");

    if (!updatedUser) {
        throw new ApiError(404, "User not found");
    }

    const token = generateToken(updatedUser);

    return res.status(200).json(
        new ApiResponse(
            200,
            { user: updatedUser, token },
            "All previous CLI and web tokens have been revoked"
        )
    );
});

export {
    googleLogin,
    signup,
    login,
    getMe,
    createCliToken,
    listCliTokens,
    revokeCliToken,
    revokeTokens,
};
