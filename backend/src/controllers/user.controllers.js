import { User } from "../models/user.js";
import { ActivityLog } from "../models/activityLog.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { calculateStreaksFromSortedDates } from "./activity.controllers.js";
import {
    renderCommitReadmeCardSvg,
    renderPrivateReadmeCardSvg,
} from "../utils/readmeCardSvg.js";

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

function normalizePrivacy(privacy = {}) {
    return {
        hideHabitNamesOnShare: privacy?.hideHabitNamesOnShare !== false,
        isPublicProfile: privacy?.isPublicProfile !== false,
        allowPublicWrapped: privacy?.allowPublicWrapped !== false,
    };
}

const getUserByUsername = asyncHandler(async (req, res) => {
    const rawUsername = req.params.username;
    if (typeof rawUsername !== "string" || !rawUsername.trim()) {
        throw new ApiError(400, "Invalid username");
    }

    const username = rawUsername.trim().toLowerCase();
    const user = await User.findOne({ username })
        .select("username fullName avatar currentMotive createdAt privacy")
        .lean();

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    const privacy = normalizePrivacy(user.privacy);
    if (!privacy.isPublicProfile) {
        throw new ApiError(403, "This profile is private");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                _id: user._id,
                username: user.username,
                fullName: user.fullName,
                avatar: user.avatar,
                currentMotive: user.currentMotive,
                createdAt: user.createdAt,
                privacy: {
                    hideHabitNamesOnShare: privacy.hideHabitNamesOnShare,
                    allowPublicWrapped: privacy.allowPublicWrapped,
                },
            },
            "User profile fetched successfully"
        )
    );
});

const getPrivacySettings = asyncHandler(async (req, res) => {
    return res.status(200).json(
        new ApiResponse(
            200,
            normalizePrivacy(req.user?.privacy),
            "Privacy settings retrieved successfully"
        )
    );
});

const updatePrivacySettings = asyncHandler(async (req, res) => {
    const allowedKeys = ["hideHabitNamesOnShare", "isPublicProfile", "allowPublicWrapped"];
    const updateFields = {};

    for (const key of allowedKeys) {
        if (req.body[key] !== undefined) {
            if (typeof req.body[key] !== "boolean") {
                throw new ApiError(400, `${key} must be a boolean`);
            }
            updateFields[`privacy.${key}`] = req.body[key];
        }
    }

    if (Object.keys(updateFields).length === 0) {
        throw new ApiError(400, "At least one privacy setting is required");
    }

    const updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { $set: updateFields },
        { new: true }
    ).select("-password -googleId -cliTokens");

    if (!updatedUser) {
        throw new ApiError(404, "User not found");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                privacy: normalizePrivacy(updatedUser.privacy),
                user: updatedUser,
            },
            "Privacy settings updated successfully"
        )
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

const getPublicReadmeCardSvg = asyncHandler(async (req, res) => {
    const rawUsername = req.params.username;
    const username =
        typeof rawUsername === "string" ? rawUsername.trim().toLowerCase() : "";

    res.set({
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cross-Origin-Resource-Policy": "cross-origin",
        "Cache-Control": "public, max-age=1800, s-maxage=1800",
        "X-Content-Type-Options": "nosniff",
    });

    if (!username) {
        return res.status(404).send(renderPrivateReadmeCardSvg("", true));
    }

    const user = await User.findOne({ username })
        .select("_id username fullName privacy streakFreeze")
        .lean();

    if (!user) {
        return res.status(404).send(renderPrivateReadmeCardSvg(username, true));
    }

    const privacy = normalizePrivacy(user.privacy);
    if (!privacy.isPublicProfile) {
        return res.status(200).send(renderPrivateReadmeCardSvg(user.username, false));
    }

    const oneYearAgo = new Date();
    oneYearAgo.setUTCFullYear(oneYearAgo.getUTCFullYear() - 1);
    oneYearAgo.setUTCHours(0, 0, 0, 0);
    const oneYearAgoStr = oneYearAgo.toISOString().slice(0, 10);

    const stats = await ActivityLog.aggregate([
        {
            $match: {
                userId: user._id,
                date: { $gte: oneYearAgo },
            },
        },
        {
            $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                count: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    const countMap = new Map(stats.map((s) => [s._id, s.count]));
    const dates = stats.map((s) => s._id);
    const frozenDates = Array.isArray(user.streakFreeze?.frozenDates)
        ? user.streakFreeze.frozenDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= oneYearAgoStr)
        : [];
    const frozenSet = new Set(frozenDates);

    const streaks = calculateStreaksFromSortedDates(dates, frozenDates);
    const totalCommits = stats.reduce((sum, s) => sum + s.count, 0);

    // Build 20-week x 7-day Sunday-to-Saturday grid ending on current week's Saturday
    const now = new Date();
    const todayUtc = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    const endSaturday = new Date(todayUtc);
    endSaturday.setUTCDate(endSaturday.getUTCDate() + (6 - endSaturday.getUTCDay()));

    const startSunday = new Date(endSaturday);
    startSunday.setUTCDate(startSunday.getUTCDate() - (20 * 7 - 1));

    const gridColumns = [];
    const cursor = new Date(startSunday);
    for (let w = 0; w < 20; w++) {
        const col = [];
        for (let d = 0; d < 7; d++) {
            const iso = cursor.toISOString().slice(0, 10);
            const isFuture = cursor > todayUtc;
            col.push({
                date: iso,
                count: isFuture ? 0 : countMap.get(iso) || 0,
                frozen: !isFuture && frozenSet.has(iso),
            });
            cursor.setUTCDate(cursor.getUTCDate() + 1);
        }
        gridColumns.push(col);
    }

    const svg = renderCommitReadmeCardSvg({
        username: user.username,
        currentStreak: streaks.current,
        maxStreak: streaks.max,
        totalCommits,
        activeDays: dates.length,
        gridColumns,
    });

    return res.status(200).send(svg);
});

export {
    getUserByUsername,
    updateUsername,
    getPrivacySettings,
    updatePrivacySettings,
    getPublicReadmeCardSvg,
};
