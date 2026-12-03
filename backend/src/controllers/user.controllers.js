import { User } from "../models/user.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";

const USERNAME_REGEX = /^[a-z0-9_-]{3,24}$/;
const RESERVED_USERNAMES = new Set([
    "admin",
    "api",
    "login",
    "signup",
    "dashboard",
    "focus",
    "wrapped",
    "profile",
    "about",
    "u",
    "onboarding",
    "settings",
    "health",
    "commit",
]);

const getUserByUsername = asyncHandler(async (req, res) => {
    const rawUsername = req.params.username;
    if (typeof rawUsername !== "string" || !rawUsername.trim()) {
        throw new ApiError(400, "Invalid username");
    }

    const username = rawUsername.trim().toLowerCase();
    const user = await User.findOne({ username }).select(
        "username fullName avatar currentMotive createdAt"
    );

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    return res.status(200).json(
        new ApiResponse(200, user, "User profile fetched successfully")
    );
});

const updateUsername = asyncHandler(async (req, res) => {
    const { username } = req.body;
    const userId = req.user._id;

    if (typeof username !== "string") {
        throw new ApiError(400, "Username is required");
    }

    const normalized = username.trim().toLowerCase();
    if (!USERNAME_REGEX.test(normalized)) {
        throw new ApiError(
            400,
            "Username must be 3-24 characters using lowercase letters, numbers, _ or -"
        );
    }

    if (RESERVED_USERNAMES.has(normalized)) {
        throw new ApiError(409, "This username is reserved");
    }

    const existingUser = await User.findOne({
        username: normalized,
        _id: { $ne: userId },
    });

    if (existingUser) {
        throw new ApiError(409, "Username already taken");
    }

    const updatedUser = await User.findByIdAndUpdate(
        userId,
        {
            $set: {
                username: normalized,
                isOnboardingComplete: true,
            },
        },
        { new: true }
    ).select("-password -googleId -cliTokens");

    return res.status(200).json(
        new ApiResponse(200, updatedUser, "Username updated successfully")
    );
});

export { getUserByUsername, updateUsername };
