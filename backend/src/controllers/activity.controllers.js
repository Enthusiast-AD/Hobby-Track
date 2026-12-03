import mongoose, { isValidObjectId } from "mongoose";
import { ActivityLog } from "../models/activityLog.js";
import { Habit } from "../models/habit.js";
import { User } from "../models/user.js";
import { decrypt } from "../utils/crypto.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";

const DATE_STR_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseDateParts(dateStr) {
    if (typeof dateStr !== "string" || !DATE_STR_REGEX.test(dateStr)) {
        return null;
    }
    const [year, month, day] = dateStr.split("-").map(Number);
    const probe = new Date(Date.UTC(year, month - 1, day, 12, 0, 0, 0));
    if (
        probe.getUTCFullYear() !== year ||
        probe.getUTCMonth() !== month - 1 ||
        probe.getUTCDate() !== day
    ) {
        return null;
    }
    return { year, month, day };
}

function dateStrToUtcDayMs(dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
}

function getDayBoundsFromLocalDate(localDate) {
    const parts = localDate ? parseDateParts(localDate) : null;
    if (localDate && !parts) {
        throw new ApiError(400, "Invalid localDate format (expected YYYY-MM-DD)");
    }

    const now = new Date();
    const y = parts ? parts.year : now.getUTCFullYear();
    const m = parts ? parts.month - 1 : now.getUTCMonth();
    const d = parts ? parts.day : now.getUTCDate();

    return {
        start: new Date(Date.UTC(y, m, d, 0, 0, 0, 0)),
        end: new Date(Date.UTC(y, m, d, 23, 59, 59, 999)),
        midday: new Date(Date.UTC(y, m, d, 12, 0, 0, 0)),
        todayUtcMidnight: Date.UTC(y, m, d),
        yesterdayUtcMidnight: Date.UTC(y, m, d - 1),
    };
}

function calculateStreaksFromSortedDates(dateStrings) {
    if (dateStrings.length === 0) {
        return { current: 0, max: 0 };
    }

    const ONE_DAY_MS = 86400000;
    let maxStreak = 1;
    let run = 1;

    for (let i = 1; i < dateStrings.length; i++) {
        const diff = dateStrToUtcDayMs(dateStrings[i]) - dateStrToUtcDayMs(dateStrings[i - 1]);
        if (diff === ONE_DAY_MS) {
            run += 1;
        } else if (diff > ONE_DAY_MS) {
            run = 1;
        }
        if (run > maxStreak) maxStreak = run;
    }

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const todayMs = dateStrToUtcDayMs(todayStr);
    const lastMs = dateStrToUtcDayMs(dateStrings[dateStrings.length - 1]);
    const gapFromToday = Math.round((todayMs - lastMs) / ONE_DAY_MS);

    let currentStreak = 0;
    if (gapFromToday <= 1) {
        currentStreak = 1;
        for (let i = dateStrings.length - 1; i > 0; i--) {
            const diff = dateStrToUtcDayMs(dateStrings[i]) - dateStrToUtcDayMs(dateStrings[i - 1]);
            if (diff === ONE_DAY_MS) {
                currentStreak += 1;
            } else {
                break;
            }
        }
    }

    return { current: currentStreak, max: maxStreak };
}

function computeTrailingHabitStreak(sortedDescDates) {
    if (sortedDescDates.length === 0) return 0;
    const ONE_DAY_MS = 86400000;
    let streak = 1;
    for (let i = 0; i < sortedDescDates.length - 1; i++) {
        const currMs = dateStrToUtcDayMs(sortedDescDates[i]);
        const prevMs = dateStrToUtcDayMs(sortedDescDates[i + 1]);
        if (currMs - prevMs === ONE_DAY_MS) {
            streak += 1;
        } else if (currMs - prevMs > ONE_DAY_MS) {
            break;
        }
    }
    return streak;
}

const getUserStats = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    if (!isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid user ID");
    }

    const oneYearAgo = new Date();
    oneYearAgo.setUTCFullYear(oneYearAgo.getUTCFullYear() - 1);
    oneYearAgo.setUTCHours(0, 0, 0, 0);

    const stats = await ActivityLog.aggregate([
        {
            $match: {
                userId: new mongoose.Types.ObjectId(userId),
                date: { $gte: oneYearAgo },
            },
        },
        {
            $group: {
                _id: {
                    $dateToString: { format: "%Y-%m-%d", date: "$date" },
                },
                count: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    const dates = stats.map((s) => s._id);
    const streaks = calculateStreaksFromSortedDates(dates);
    const totalContributions = stats.reduce((sum, s) => sum + s.count, 0);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                stats,
                streaks,
                totalContributions,
                activeDays: stats.length,
            },
            "User activity stats retrieved successfully"
        )
    );
});

const getActivitiesByDate = asyncHandler(async (req, res) => {
    const { userId, date } = req.params;

    if (!isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid user ID");
    }

    if (req.user._id.toString() !== userId) {
        throw new ApiError(403, "You are not authorized to view these detailed activity logs");
    }

    const parts = parseDateParts(date);
    if (!parts) {
        throw new ApiError(400, "Invalid date format (expected YYYY-MM-DD)");
    }

    const start = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 0, 0, 0, 0));
    const end = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 23, 59, 59, 999));

    const activities = await ActivityLog.find({
        userId,
        date: { $gte: start, $lte: end },
    })
        .populate("habitId", "title type isArchived color category")
        .sort({ createdAt: -1 });

    return res
        .status(200)
        .json(new ApiResponse(200, activities, "Activities retrieved successfully"));
});

const createActivityLog = asyncHandler(async (req, res) => {
    const { userId: bodyUserId, habitId, duration, note, mood, localDate } = req.body;
    const userId = req.user._id;

    if (bodyUserId && bodyUserId.toString() !== userId.toString()) {
        throw new ApiError(403, "You cannot log activity for another user");
    }

    if (!isValidObjectId(habitId)) {
        throw new ApiError(400, "Valid habit ID is required");
    }

    const habit = await Habit.findOne({ _id: habitId, userId });
    if (!habit) {
        throw new ApiError(404, "Habit not found");
    }

    const parsedDuration =
        duration !== undefined && duration !== null ? Number(duration) : 0;
    if (!Number.isFinite(parsedDuration) || parsedDuration < 0 || parsedDuration > 1440) {
        throw new ApiError(400, "Duration must be between 0 and 1440 minutes");
    }

    const cleanNote = typeof note === "string" ? note.trim().slice(0, 500) : "";
    const cleanMood = typeof mood === "string" ? mood.trim().slice(0, 24) : "";

    const { start, end, midday, todayUtcMidnight, yesterdayUtcMidnight } =
        getDayBoundsFromLocalDate(localDate);

    if (habit.type === "daily") {
        const existingLog = await ActivityLog.findOne({
            userId,
            habitId,
            date: { $gte: start, $lte: end },
        });

        if (existingLog) {
            if (parsedDuration > 0) {
                existingLog.duration = (existingLog.duration || 0) + parsedDuration;
                if (cleanNote) {
                    existingLog.note = existingLog.note
                        ? `${existingLog.note}\n${cleanNote}`
                        : cleanNote;
                }
                if (cleanMood) {
                    existingLog.mood = cleanMood;
                }
                await existingLog.save();
                return res
                    .status(200)
                    .json(new ApiResponse(200, existingLog, "Activity log updated successfully"));
            }
            throw new ApiError(400, "You have already completed this daily habit today");
        }
    } else if (habit.type === "todo") {
        const existingLog = await ActivityLog.findOne({ userId, habitId });
        if (existingLog) {
            throw new ApiError(400, "This task is already completed");
        }
    }

    const newLog = await ActivityLog.create({
        userId,
        habitId,
        date: midday,
        count: 1,
        duration: parsedDuration,
        note: cleanNote,
        mood: cleanMood,
    });

    const lastCompletedMs = habit.lastCompletedDate
        ? dateStrToUtcDayMs(new Date(habit.lastCompletedDate).toISOString().slice(0, 10))
        : null;

    if (lastCompletedMs === yesterdayUtcMidnight) {
        habit.currentStreak += 1;
    } else if (lastCompletedMs !== todayUtcMidnight) {
        habit.currentStreak = 1;
    }

    if (habit.currentStreak > habit.maxStreak) {
        habit.maxStreak = habit.currentStreak;
    }

    habit.lastCompletedDate = midday;
    await habit.save();

    return res
        .status(201)
        .json(new ApiResponse(201, newLog, "Activity log created successfully"));
});

const undoTodayLog = asyncHandler(async (req, res) => {
    const { habitId } = req.params;
    const userId = req.user._id;
    const localDate = req.query.localDate || req.body?.localDate;

    if (!isValidObjectId(habitId)) {
        throw new ApiError(400, "Invalid habit ID");
    }

    const habit = await Habit.findOne({ _id: habitId, userId });
    if (!habit) {
        throw new ApiError(404, "Habit not found");
    }

    if (habit.type === "todo") {
        const deleted = await ActivityLog.findOneAndDelete({ userId, habitId });
        if (!deleted) {
            throw new ApiError(404, "No completion found to undo");
        }
        habit.lastCompletedDate = null;
        habit.currentStreak = 0;
        await habit.save();
        return res
            .status(200)
            .json(new ApiResponse(200, { habit }, "Task completion undone"));
    }

    const { start, end } = getDayBoundsFromLocalDate(localDate);
    const deleted = await ActivityLog.findOneAndDelete({
        userId,
        habitId,
        date: { $gte: start, $lte: end },
    });

    if (!deleted) {
        throw new ApiError(404, "No completion logged for this habit today");
    }

    const remainingLogs = await ActivityLog.find({ userId, habitId })
        .select("date")
        .sort({ date: -1 })
        .lean();

    if (remainingLogs.length === 0) {
        habit.lastCompletedDate = null;
        habit.currentStreak = 0;
    } else {
        habit.lastCompletedDate = remainingLogs[0].date;
        const uniqueDescDates = Array.from(
            new Set(remainingLogs.map((l) => new Date(l.date).toISOString().slice(0, 10)))
        );
        habit.currentStreak = computeTrailingHabitStreak(uniqueDescDates);
    }

    await habit.save();

    return res
        .status(200)
        .json(new ApiResponse(200, { habit }, "Today's check-in undone"));
});

async function computeMonthlyWrapped(userId, yearStr, monthStr, tzOffsetRaw) {
    const y = parseInt(yearStr, 10);
    const monthNumber = parseInt(monthStr, 10);
    const m = monthNumber - 1;

    if (!Number.isInteger(y) || !Number.isInteger(m) || m < 0 || m > 11) {
        throw new ApiError(400, "Invalid year or month parameters");
    }

    const tzOffsetMinutes = Number.isFinite(Number(tzOffsetRaw))
        ? Math.max(-840, Math.min(840, Number(tzOffsetRaw)))
        : 0;

    const startDate = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(y, m + 1, 1, 0, 0, 0, 0));
    const totalDaysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const monthName = new Date(Date.UTC(y, m, 1)).toLocaleString("en-US", {
        month: "long",
        timeZone: "UTC",
    });

    const logs = await ActivityLog.find({
        userId,
        date: { $gte: startDate, $lt: endDate },
    })
        .populate("habitId", "title currentStreak maxStreak color category")
        .lean();

    if (logs.length === 0) {
        return {
            hasData: false,
            month: monthName,
            monthNumber,
            year: y,
        };
    }

    const habitCounts = new Map();
    const habitFocusMinutes = new Map();
    const habitMeta = new Map();
    const hourCounts = new Map();
    const dailyCountsMap = new Map();

    let totalFocusDuration = 0;

    for (const log of logs) {
        const dayStr = new Date(log.date).toISOString().slice(0, 10);
        dailyCountsMap.set(dayStr, (dailyCountsMap.get(dayStr) || 0) + 1);

        const mins = log.duration || 0;
        totalFocusDuration += mins;

        const timestamp = log.createdAt ? new Date(log.createdAt) : new Date(log.date);
        const localAdjusted = new Date(timestamp.getTime() - tzOffsetMinutes * 60000);
        const hour = localAdjusted.getUTCHours();
        hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);

        if (log.habitId && log.habitId._id) {
            const id = log.habitId._id.toString();
            habitCounts.set(id, (habitCounts.get(id) || 0) + 1);
            if (mins > 0) {
                habitFocusMinutes.set(id, (habitFocusMinutes.get(id) || 0) + mins);
            }
            if (!habitMeta.has(id)) {
                habitMeta.set(id, log.habitId);
            }
        }
    }

    const sortedDays = Array.from(dailyCountsMap.keys()).sort();
    const activeDays = sortedDays.length;
    const { max: longestStreakInMonth } = calculateStreaksFromSortedDates(sortedDays);
    const completionRate = Math.min(100, Math.round((activeDays / totalDaysInMonth) * 100));

    const topHabits = Array.from(habitCounts.entries())
        .map(([id, count]) => {
            const meta = habitMeta.get(id);
            return {
                habitId: id,
                title: decrypt(meta?.title) || "Habit",
                color: meta?.color || "#3b82f6",
                category: meta?.category || "General",
                count,
                streak: meta?.maxStreak || meta?.currentStreak || 0,
            };
        })
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    const topHabit = topHabits[0] || { title: "No habit", count: 0, streak: 0 };

    const topFocusHabits = Array.from(habitFocusMinutes.entries())
        .map(([id, mins]) => {
            const meta = habitMeta.get(id);
            return {
                habitId: id,
                title: decrypt(meta?.title) || "Habit",
                color: meta?.color || "#3b82f6",
                totalMinutes: mins,
                totalHours: parseFloat((mins / 60).toFixed(1)),
            };
        })
        .sort((a, b) => b.totalMinutes - a.totalMinutes)
        .slice(0, 3);

    let peakHour = 9;
    let maxHourCount = -1;
    for (const [hour, count] of hourCounts.entries()) {
        if (count > maxHourCount) {
            maxHourCount = count;
            peakHour = hour;
        }
    }

    const startHourStr = String(peakHour).padStart(2, "0");
    const endHourStr = String((peakHour + 3) % 24).padStart(2, "0");
    const productiveTime = `${startHourStr}:00 - ${endHourStr}:00`;

    let persona = "Consistent Finisher";
    let personaDesc = "Steady check-ins kept your active habits moving forward.";

    if (completionRate >= 80) {
        persona = "Steady Builder";
        personaDesc = "You showed up almost every day. Consistency did the heavy lifting.";
    } else if (totalFocusDuration >= 300) {
        persona = "Deep Focus";
        personaDesc = "Long uninterrupted blocks made up the core of your month.";
    } else if (peakHour >= 5 && peakHour < 10) {
        persona = "Early Committer";
        personaDesc = "Most of your check-ins landed before the rest of the day started.";
    } else if (peakHour >= 21 || peakHour < 4) {
        persona = "Late-Night Shipper";
        personaDesc = "Your quietest hours after dark produced your strongest output.";
    }

    const dailyCounts = sortedDays.map((date) => ({
        date,
        count: dailyCountsMap.get(date) || 0,
    }));

    return {
        hasData: true,
        month: monthName,
        monthNumber,
        year: y,
        total: logs.length,
        activeDays,
        totalDaysInMonth,
        longestStreakInMonth,
        totalFocusMinutes: totalFocusDuration,
        totalFocusHours: parseFloat((totalFocusDuration / 60).toFixed(1)),
        topHabit,
        topHabits,
        topFocusHabits,
        completionRate,
        productiveTime,
        peakHour,
        dailyCounts,
        persona,
        personaDesc,
    };
}

const getMonthlyWrapped = asyncHandler(async (req, res) => {
    const { year, month } = req.params;
    const data = await computeMonthlyWrapped(
        req.user._id,
        year,
        month,
        req.query.tzOffset
    );
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                data,
                data.hasData
                    ? "Monthly Wrapped generated successfully"
                    : "No activity found for this month"
            )
        );
});

const getPublicWrapped = asyncHandler(async (req, res) => {
    const { username, year, month } = req.params;
    if (typeof username !== "string" || !username.trim()) {
        throw new ApiError(400, "Invalid username");
    }

    const user = await User.findOne({ username: username.trim().toLowerCase() }).select(
        "_id username"
    );
    if (!user) {
        throw new ApiError(404, "User not found");
    }

    const data = await computeMonthlyWrapped(user._id, year, month, req.query.tzOffset);

    return res.status(200).json(
        new ApiResponse(
            200,
            { ...data, username: user.username },
            data.hasData
                ? "Monthly Wrapped generated successfully"
                : "No activity found for this month"
        )
    );
});

const getFocusStats = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    const logs = await ActivityLog.find({
        userId,
        duration: { $gt: 0 },
    })
        .populate("habitId", "title color category type")
        .sort({ date: -1 })
        .lean();

    let totalFocusMinutes = 0;
    const habitMap = new Map();

    for (const log of logs) {
        const mins = log.duration || 0;
        totalFocusMinutes += mins;

        if (log.habitId && log.habitId._id) {
            const hId = log.habitId._id.toString();
            let entry = habitMap.get(hId);
            if (!entry) {
                entry = {
                    habitId: hId,
                    title: decrypt(log.habitId.title) || "Habit",
                    color: log.habitId.color || "#3b82f6",
                    category: log.habitId.category || "General",
                    totalMinutes: 0,
                    totalHours: "0.0",
                    sessionsCount: 0,
                };
                habitMap.set(hId, entry);
            }
            entry.totalMinutes += mins;
            entry.totalHours = (entry.totalMinutes / 60).toFixed(1);
            entry.sessionsCount += 1;
        }
    }

    const totalFocusHours = (totalFocusMinutes / 60).toFixed(1);
    const habitStats = Array.from(habitMap.values()).sort(
        (a, b) => b.totalMinutes - a.totalMinutes
    );

    const recentSessions = logs.slice(0, 15).map((log) => ({
        _id: log._id,
        habitTitle: log.habitId ? decrypt(log.habitId.title) || "Focus Session" : "Focus Session",
        habitColor: log.habitId ? log.habitId.color || "#3b82f6" : "#3b82f6",
        durationMinutes: log.duration,
        durationHours: (log.duration / 60).toFixed(1),
        date: log.date,
        note: log.note || "Focus Session",
    }));

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                totalFocusMinutes,
                totalFocusHours,
                totalSessions: logs.length,
                habitStats,
                recentSessions,
            },
            "Focus stats retrieved successfully"
        )
    );
});

export {
    getUserStats,
    createActivityLog,
    undoTodayLog,
    getActivitiesByDate,
    getMonthlyWrapped,
    getPublicWrapped,
    getFocusStats,
};
