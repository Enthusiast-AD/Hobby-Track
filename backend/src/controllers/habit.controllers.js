import { isValidObjectId } from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Habit } from "../models/habit.js";
import { ActivityLog } from "../models/activityLog.js";

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const DATE_STR_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function resolveTodayUtcString(localDate) {
    if (typeof localDate === "string" && DATE_STR_REGEX.test(localDate)) {
        return localDate;
    }
    return new Date().toISOString().slice(0, 10);
}

function getPreviousDateString(dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d - 1));
    return dt.toISOString().slice(0, 10);
}

function isChainBridgedByFreeze(lastDateStr, todayStr, frozenSet) {
    if (!lastDateStr || !frozenSet || frozenSet.size === 0) return false;
    const ONE_DAY_MS = 86400000;
    const [ly, lm, ld] = lastDateStr.split("-").map(Number);
    const [ty, tm, td] = todayStr.split("-").map(Number);
    const lastMs = Date.UTC(ly, lm - 1, ld);
    const todayMs = Date.UTC(ty, tm - 1, td);
    const gapDays = Math.round((todayMs - lastMs) / ONE_DAY_MS);
    if (gapDays < 2 || gapDays > 5) return false;

    for (let offset = 1; offset < gapDays; offset++) {
        const probe = new Date(lastMs + offset * ONE_DAY_MS).toISOString().slice(0, 10);
        if (!frozenSet.has(probe)) return false;
    }
    return true;
}

const createHabit = asyncHandler(async (req, res) => {
    const { title, description, type, category, color, isPrivate } = req.body;
    const userId = req.user._id;

    if (typeof title !== "string" || !title.trim()) {
        throw new ApiError(400, "Title is required");
    }

    const cleanTitle = title.trim();
    if (cleanTitle.length > 80) {
        throw new ApiError(400, "Title must be 80 characters or fewer");
    }

    const cleanDescription =
        typeof description === "string" ? description.trim().slice(0, 240) : "";
    const habitType = type === "todo" ? "todo" : "daily";
    const cleanCategory =
        typeof category === "string" && category.trim()
            ? category.trim().slice(0, 32)
            : "General";
    const cleanColor =
        typeof color === "string" && HEX_COLOR_REGEX.test(color.trim())
            ? color.trim()
            : "#3b82f6";

    const newHabit = await Habit.create({
        userId,
        title: cleanTitle,
        description: cleanDescription,
        type: habitType,
        category: cleanCategory,
        color: cleanColor,
        isPrivate: Boolean(isPrivate),
    });

    return res
        .status(201)
        .json(new ApiResponse(201, newHabit, "Habit created successfully"));
});

const getHabits = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const { archived, localDate } = req.query;

    const isArchived = archived === "true";
    const todayStr = resolveTodayUtcString(localDate);
    const yesterdayStr = getPreviousDateString(todayStr);

    const [habits, logStats] = await Promise.all([
        Habit.find({ userId, isArchived }).sort({ createdAt: -1 }),
        ActivityLog.aggregate([
            { $match: { userId } },
            {
                $group: {
                    _id: "$habitId",
                    completionsCount: { $sum: 1 },
                    totalFocusMinutes: { $sum: "$duration" },
                },
            },
        ]),
    ]);

    const statsByHabitId = new Map(
        logStats.map((entry) => [entry._id.toString(), entry])
    );

    const frozenSet = new Set(req.user?.streakFreeze?.frozenDates || []);

    const habitsWithStatus = habits.map((habit) => {
        const lastDateStr = habit.lastCompletedDate
            ? new Date(habit.lastCompletedDate).toISOString().slice(0, 10)
            : null;

        let isCompleted = false;
        let displayStreak = 0;

        if (habit.type === "daily") {
            isCompleted = lastDateStr === todayStr;
            if (
                lastDateStr === todayStr ||
                lastDateStr === yesterdayStr ||
                isChainBridgedByFreeze(lastDateStr, todayStr, frozenSet)
            ) {
                displayStreak = habit.currentStreak || 0;
            }
        } else {
            isCompleted = Boolean(habit.lastCompletedDate);
        }

        const stat = statsByHabitId.get(habit._id.toString());
        const completionsCount = stat?.completionsCount || 0;
        const totalFocusMinutes = stat?.totalFocusMinutes || 0;
        const focusHours = parseFloat((totalFocusMinutes / 60).toFixed(1));

        return {
            ...habit.toObject(),
            completedToday: isCompleted,
            currentStreak: displayStreak,
            completionsCount,
            totalFocusMinutes,
            focusHours,
        };
    });

    return res
        .status(200)
        .json(new ApiResponse(200, habitsWithStatus, "Habits retrieved successfully"));
});

const updateHabit = asyncHandler(async (req, res) => {
    const { habitId } = req.params;
    const userId = req.user._id;

    if (!isValidObjectId(habitId)) {
        throw new ApiError(400, "Invalid habit ID");
    }

    const habit = await Habit.findOne({ _id: habitId, userId });
    if (!habit) {
        throw new ApiError(404, "Habit not found");
    }

    const { title, description, category, color, isPrivate } = req.body;

    if (title !== undefined) {
        if (typeof title !== "string" || !title.trim() || title.trim().length > 80) {
            throw new ApiError(400, "Title must be between 1 and 80 characters");
        }
        habit.title = title.trim();
    }

    if (description !== undefined) {
        if (typeof description !== "string") {
            throw new ApiError(400, "Description must be a string");
        }
        habit.description = description.trim().slice(0, 240);
    }

    if (category !== undefined) {
        if (typeof category !== "string") {
            throw new ApiError(400, "Category must be a string");
        }
        habit.category = category.trim().slice(0, 32) || "General";
    }

    if (color !== undefined) {
        if (typeof color !== "string" || !HEX_COLOR_REGEX.test(color.trim())) {
            throw new ApiError(400, "Color must be a valid hex value");
        }
        habit.color = color.trim();
    }

    if (isPrivate !== undefined) {
        if (typeof isPrivate !== "boolean") {
            throw new ApiError(400, "isPrivate must be a boolean");
        }
        habit.isPrivate = isPrivate;
    }

    await habit.save();

    return res
        .status(200)
        .json(new ApiResponse(200, habit, "Habit updated successfully"));
});

const toggleArchiveHabit = asyncHandler(async (req, res) => {
    const { habitId } = req.params;
    const userId = req.user._id;

    if (!isValidObjectId(habitId)) {
        throw new ApiError(400, "Invalid habit ID");
    }

    const habit = await Habit.findOne({ _id: habitId, userId });
    if (!habit) {
        throw new ApiError(404, "Habit not found");
    }

    habit.isArchived = !habit.isArchived;
    await habit.save();

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                habit,
                habit.isArchived
                    ? "Habit archived successfully"
                    : "Habit unarchived successfully"
            )
        );
});

const deleteHabit = asyncHandler(async (req, res) => {
    const { habitId } = req.params;
    const userId = req.user._id;

    if (!isValidObjectId(habitId)) {
        throw new ApiError(400, "Invalid habit ID");
    }

    const habit = await Habit.findOneAndDelete({ _id: habitId, userId });
    if (!habit) {
        throw new ApiError(404, "Habit not found");
    }

    await ActivityLog.deleteMany({ habitId, userId });

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Habit deleted successfully"));
});

export { createHabit, getHabits, updateHabit, toggleArchiveHabit, deleteHabit };
