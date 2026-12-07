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

function shiftDateStr(dateStr, deltaDays) {
    const ms = dateStrToUtcDayMs(dateStr) + deltaDays * 86400000;
    return new Date(ms).toISOString().slice(0, 10);
}

function isGapBridgedByFreeze(lastDateStr, todayStr, frozenSet) {
    if (!lastDateStr || !frozenSet || frozenSet.size === 0) return false;
    const ONE_DAY_MS = 86400000;
    const lastMs = dateStrToUtcDayMs(lastDateStr);
    const todayMs = dateStrToUtcDayMs(todayStr);
    const gapDays = Math.round((todayMs - lastMs) / ONE_DAY_MS);
    if (gapDays < 2 || gapDays > 5) return false;

    for (let offset = 1; offset < gapDays; offset++) {
        const probe = new Date(lastMs + offset * ONE_DAY_MS).toISOString().slice(0, 10);
        if (!frozenSet.has(probe)) return false;
    }
    return true;
}

function computeTrailingActiveStreakEndingAt(dateStr, activitySet, frozenSet) {
    let cursor = dateStr;
    let count = 0;
    for (let i = 0; i < 400; i++) {
        if (activitySet.has(cursor)) {
            count += 1;
            cursor = shiftDateStr(cursor, -1);
        } else if (frozenSet.has(cursor)) {
            cursor = shiftDateStr(cursor, -1);
        } else {
            break;
        }
    }
    return count;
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

function calculateStreaksFromSortedDates(dateStrings, frozenDates = [], todayOverride = null) {
    if (dateStrings.length === 0) {
        return { current: 0, max: 0 };
    }

    const ONE_DAY_MS = 86400000;
    const activitySet = new Set(dateStrings);
    const frozenSet = new Set(
        (frozenDates || []).filter((d) => DATE_STR_REGEX.test(d) && !activitySet.has(d))
    );
    const allDates =
        frozenSet.size > 0
            ? Array.from(new Set([...activitySet, ...frozenSet])).sort()
            : dateStrings;

    let maxStreak = 0;
    let run = 0;

    for (let i = 0; i < allDates.length; i++) {
        const d = allDates[i];
        const isConsecutive =
            i > 0 && dateStrToUtcDayMs(d) - dateStrToUtcDayMs(allDates[i - 1]) === ONE_DAY_MS;
        if (!isConsecutive) {
            run = 0;
        }
        if (activitySet.has(d)) {
            run += 1;
        }
        if (run > maxStreak) maxStreak = run;
    }

    const todayStr =
        todayOverride && DATE_STR_REGEX.test(todayOverride)
            ? todayOverride
            : new Date().toISOString().slice(0, 10);
    const todayMs = dateStrToUtcDayMs(todayStr);
    const lastMs = dateStrToUtcDayMs(allDates[allDates.length - 1]);
    const gapFromToday = Math.round((todayMs - lastMs) / ONE_DAY_MS);

    let currentStreak = 0;
    if (gapFromToday <= 1) {
        for (let i = allDates.length - 1; i >= 0; i--) {
            if (
                i < allDates.length - 1 &&
                dateStrToUtcDayMs(allDates[i + 1]) - dateStrToUtcDayMs(allDates[i]) !== ONE_DAY_MS
            ) {
                break;
            }
            if (activitySet.has(allDates[i])) {
                currentStreak += 1;
            }
        }
    }

    return { current: currentStreak, max: maxStreak };
}

function computeTrailingHabitStreak(sortedDescDates, frozenDates = []) {
    if (sortedDescDates.length === 0) return 0;
    const activitySet = new Set(sortedDescDates);
    const frozenSet = new Set(
        (frozenDates || []).filter((d) => DATE_STR_REGEX.test(d) && !activitySet.has(d))
    );
    return computeTrailingActiveStreakEndingAt(sortedDescDates[0], activitySet, frozenSet);
}

const getUserStats = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    if (!isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid user ID");
    }

    const targetUser = await User.findById(userId).select("privacy streakFreeze").lean();
    if (!targetUser) {
        throw new ApiError(404, "User not found");
    }

    const isOwner = req.user && req.user._id.toString() === userId.toString();
    if (targetUser.privacy?.isPublicProfile === false && !isOwner) {
        throw new ApiError(403, "This profile is private");
    }

    const oneYearAgo = new Date();
    oneYearAgo.setUTCFullYear(oneYearAgo.getUTCFullYear() - 1);
    oneYearAgo.setUTCHours(0, 0, 0, 0);
    const oneYearAgoStr = oneYearAgo.toISOString().slice(0, 10);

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

    const rawLocalDate =
        typeof req.query.localDate === "string" && DATE_STR_REGEX.test(req.query.localDate)
            ? req.query.localDate
            : new Date().toISOString().slice(0, 10);

    const allFrozenDates = Array.isArray(targetUser.streakFreeze?.frozenDates)
        ? targetUser.streakFreeze.frozenDates.filter((d) => DATE_STR_REGEX.test(d))
        : [];
    const recentFrozenDates = allFrozenDates.filter((d) => d >= oneYearAgoStr);

    const dates = stats.map((s) => s._id);
    const streaks = calculateStreaksFromSortedDates(dates, recentFrozenDates, rawLocalDate);
    const totalContributions = stats.reduce((sum, s) => sum + s.count, 0);

    let streakFreeze = null;
    if (isOwner) {
        const allowance = targetUser.streakFreeze?.monthlyAllowance || 2;
        const monthPrefix = rawLocalDate.slice(0, 7);
        const usedThisMonth = allFrozenDates.filter((d) => d.startsWith(monthPrefix)).length;
        const remainingThisMonth = Math.max(0, allowance - usedThisMonth);

        const activitySet = new Set(dates);
        const frozenSet = new Set(allFrozenDates);
        const yesterdayStr = shiftDateStr(rawLocalDate, -1);
        const twoDaysAgoStr = shiftDateStr(rawLocalDate, -2);
        const yesterdayFrozen = frozenSet.has(yesterdayStr);

        const atRiskStreak =
            !activitySet.has(yesterdayStr) && !yesterdayFrozen
                ? computeTrailingActiveStreakEndingAt(twoDaysAgoStr, activitySet, frozenSet)
                : 0;

        streakFreeze = {
            allowance,
            usedThisMonth,
            remainingThisMonth,
            canRecoverYesterday: remainingThisMonth > 0 && atRiskStreak > 0,
            atRiskStreak,
            yesterdayDate: yesterdayStr,
            yesterdayFrozen,
        };
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                stats,
                streaks,
                frozenDates: recentFrozenDates,
                totalContributions,
                activeDays: stats.length,
                ...(streakFreeze ? { streakFreeze } : {}),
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

    const lastCompletedStr = habit.lastCompletedDate
        ? new Date(habit.lastCompletedDate).toISOString().slice(0, 10)
        : null;
    const lastCompletedMs = lastCompletedStr ? dateStrToUtcDayMs(lastCompletedStr) : null;
    const todayStr = new Date(todayUtcMidnight).toISOString().slice(0, 10);
    const frozenSet = new Set(req.user?.streakFreeze?.frozenDates || []);

    if (
        lastCompletedMs === yesterdayUtcMidnight ||
        isGapBridgedByFreeze(lastCompletedStr, todayStr, frozenSet)
    ) {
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
        habit.currentStreak = computeTrailingHabitStreak(
            uniqueDescDates,
            req.user?.streakFreeze?.frozenDates || []
        );
    }

    await habit.save();

    return res
        .status(200)
        .json(new ApiResponse(200, { habit }, "Today's check-in undone"));
});

const WEEKDAY_META = [
    { day: "Mon", full: "Monday" },
    { day: "Tue", full: "Tuesday" },
    { day: "Wed", full: "Wednesday" },
    { day: "Thu", full: "Thursday" },
    { day: "Fri", full: "Friday" },
    { day: "Sat", full: "Saturday" },
    { day: "Sun", full: "Sunday" },
];

function parseTzOffset(tzOffsetRaw) {
    return Number.isFinite(Number(tzOffsetRaw))
        ? Math.max(-840, Math.min(840, Number(tzOffsetRaw)))
        : 0;
}

function getLocalDateParts(tzOffsetMinutes, localDateRaw = null) {
    const parsed = localDateRaw ? parseDateParts(localDateRaw) : null;
    if (parsed) {
        const daysInMonth = new Date(Date.UTC(parsed.year, parsed.month, 0)).getUTCDate();
        return {
            ...parsed,
            daysInMonth,
            localDateStr: `${parsed.year}-${String(parsed.month).padStart(2, "0")}-${String(
                parsed.day
            ).padStart(2, "0")}`,
        };
    }

    const localNow = new Date(Date.now() - tzOffsetMinutes * 60000);
    const year = localNow.getUTCFullYear();
    const month = localNow.getUTCMonth() + 1;
    const day = localNow.getUTCDate();
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

    return {
        year,
        month,
        day,
        daysInMonth,
        localDateStr: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    };
}

function formatDateStr(year, month, day) {
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function evaluateMonthlyLock(targetYear, targetMonth, local) {
    if (targetYear < local.year || (targetYear === local.year && targetMonth < local.month)) {
        return {
            locked: false,
            isDropWindow: false,
            isCurrentPeriod: false,
            daysUntilUnlock: 0,
            daysLeftInMonth: 0,
            unlockDate: null,
        };
    }

    const targetDaysInMonth = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
    const unlockDay = targetDaysInMonth - 6;
    const unlockDate = formatDateStr(targetYear, targetMonth, unlockDay);

    if (targetYear === local.year && targetMonth === local.month) {
        if (local.day >= unlockDay) {
            return {
                locked: false,
                isDropWindow: true,
                isCurrentPeriod: true,
                daysUntilUnlock: 0,
                daysLeftInMonth: local.daysInMonth - local.day,
                unlockDate,
            };
        }
        return {
            locked: true,
            isDropWindow: false,
            isCurrentPeriod: true,
            daysUntilUnlock: unlockDay - local.day,
            daysLeftInMonth: local.daysInMonth - local.day,
            unlockDate,
        };
    }

    const todayMs = Date.UTC(local.year, local.month - 1, local.day);
    const unlockMs = Date.UTC(targetYear, targetMonth - 1, unlockDay);
    const daysUntilUnlock = Math.max(1, Math.ceil((unlockMs - todayMs) / 86400000));

    return {
        locked: true,
        isDropWindow: false,
        isCurrentPeriod: false,
        daysUntilUnlock,
        daysLeftInMonth: targetDaysInMonth,
        unlockDate,
    };
}

function evaluateYearlyLock(targetYear, local) {
    if (targetYear < local.year) {
        return {
            locked: false,
            isDropWindow: false,
            isCurrentPeriod: false,
            daysUntilUnlock: 0,
            unlockDate: null,
        };
    }

    const unlockDate = `${targetYear}-12-01`;
    if (targetYear === local.year) {
        if (local.month === 12) {
            return {
                locked: false,
                isDropWindow: true,
                isCurrentPeriod: true,
                daysUntilUnlock: 0,
                unlockDate,
            };
        }
        const todayMs = Date.UTC(local.year, local.month - 1, local.day);
        const unlockMs = Date.UTC(targetYear, 11, 1);
        const daysUntilUnlock = Math.max(1, Math.ceil((unlockMs - todayMs) / 86400000));
        return {
            locked: true,
            isDropWindow: false,
            isCurrentPeriod: true,
            daysUntilUnlock,
            unlockDate,
        };
    }

    const todayMs = Date.UTC(local.year, local.month - 1, local.day);
    const unlockMs = Date.UTC(targetYear, 11, 1);
    const daysUntilUnlock = Math.max(1, Math.ceil((unlockMs - todayMs) / 86400000));
    return {
        locked: true,
        isDropWindow: false,
        isCurrentPeriod: false,
        daysUntilUnlock,
        unlockDate,
    };
}

function computeLongestStreakRange(sortedDateStrings) {
    if (sortedDateStrings.length === 0) {
        return { length: 0, startDate: null, endDate: null };
    }

    const ONE_DAY_MS = 86400000;
    let bestLen = 1;
    let bestStart = sortedDateStrings[0];
    let bestEnd = sortedDateStrings[0];
    let runLen = 1;
    let runStart = sortedDateStrings[0];

    for (let i = 1; i < sortedDateStrings.length; i++) {
        const diff =
            dateStrToUtcDayMs(sortedDateStrings[i]) - dateStrToUtcDayMs(sortedDateStrings[i - 1]);
        if (diff === ONE_DAY_MS) {
            runLen += 1;
        } else if (diff > ONE_DAY_MS) {
            runLen = 1;
            runStart = sortedDateStrings[i];
        }
        if (runLen > bestLen) {
            bestLen = runLen;
            bestStart = runStart;
            bestEnd = sortedDateStrings[i];
        }
    }

    return { length: bestLen, startDate: bestStart, endDate: bestEnd };
}

function computeTier({
    periodType,
    completionRate,
    longestStreak,
    total,
    totalFocusMinutes,
    activeMonthsCount = 1,
}) {
    const score =
        periodType === "yearly"
            ? Math.min(
                  100,
                  Math.round(
                      completionRate * 0.45 +
                          Math.min(1, longestStreak / 45) * 25 +
                          Math.min(1, activeMonthsCount / 12) * 15 +
                          Math.min(1, (total / 365) * 0.65 + (totalFocusMinutes / 3600) * 0.35) *
                              15
                  )
              )
            : Math.min(
                  100,
                  Math.round(
                      completionRate * 0.52 +
                          Math.min(1, longestStreak / 14) * 26 +
                          Math.min(1, (total / 45) * 0.65 + (totalFocusMinutes / 480) * 0.35) * 22
                  )
              );

    if (score >= 90) {
        return {
            level: 5,
            roman: "V",
            name: "RELENTLESS",
            tagline: "Top-echelon daily execution. Unbroken craft.",
            accent: "#bfdbfe",
            score,
            nextTierName: null,
            pointsToNext: 0,
        };
    }
    if (score >= 75) {
        return {
            level: 4,
            roman: "IV",
            name: "ARCHITECT",
            tagline: "High-precision discipline across habits and deep work.",
            accent: "#60a5fa",
            score,
            nextTierName: "RELENTLESS",
            pointsToNext: 90 - score,
        };
    }
    if (score >= 55) {
        return {
            level: 3,
            roman: "III",
            name: "VELOCITY",
            tagline: "Sustained momentum with rare breaks in the chain.",
            accent: "#3b82f6",
            score,
            nextTierName: "ARCHITECT",
            pointsToNext: 75 - score,
        };
    }
    if (score >= 35) {
        return {
            level: 2,
            roman: "II",
            name: "CADENCE",
            tagline: "Steady rhythm taking shape across your calendar.",
            accent: "#38bdf8",
            score,
            nextTierName: "VELOCITY",
            pointsToNext: 55 - score,
        };
    }

    return {
        level: 1,
        roman: "I",
        name: "IGNITION",
        tagline: "Signal established. The streak starts with showing up.",
        accent: "#94a3b8",
        score,
        nextTierName: "CADENCE",
        pointsToNext: Math.max(1, 35 - score),
    };
}

function computeMonthlyMilestones({
    completionRate,
    longestStreakInMonth,
    total,
    totalFocusMinutes,
    totalFocusHours,
    weekendCommits,
    peakHour,
    productiveTime,
}) {
    const stamps = [];

    if (completionRate >= 90) {
        stamps.push({
            id: "perfect_cadence",
            title: "Near-Perfect Cadence",
            metric: `${completionRate}% days`,
            desc: "Showed up on 90%+ of calendar days this month.",
            icon: "award",
        });
    }
    if (longestStreakInMonth >= 14) {
        stamps.push({
            id: "fortnight_chain",
            title: "Fortnight Chain",
            metric: `${longestStreakInMonth}d streak`,
            desc: "Maintained an unbroken 14+ day run.",
            icon: "flame",
        });
    } else if (longestStreakInMonth >= 7) {
        stamps.push({
            id: "iron_week",
            title: "7-Day Lock",
            metric: `${longestStreakInMonth}d streak`,
            desc: "Held a full week without breaking the chain.",
            icon: "flame",
        });
    }
    if (total >= 100) {
        stamps.push({
            id: "centurion",
            title: "Centurion",
            metric: `${total} commits`,
            desc: "Logged 100+ total commits inside a single month.",
            icon: "zap",
        });
    } else if (total >= 45) {
        stamps.push({
            id: "high_output",
            title: "High Output",
            metric: `${total} commits`,
            desc: "Cleared 45+ habit commits this month.",
            icon: "layers",
        });
    }
    if (totalFocusMinutes >= 1200) {
        stamps.push({
            id: "flow_state",
            title: "Flow State",
            metric: `${totalFocusHours}h focus`,
            desc: "20+ hours of uninterrupted deep focus logged.",
            icon: "clock",
        });
    } else if (totalFocusMinutes >= 300) {
        stamps.push({
            id: "deep_work",
            title: "Deep Work Block",
            metric: `${totalFocusHours}h focus`,
            desc: "Logged 5+ hours inside the focus timer.",
            icon: "clock",
        });
    }
    if (weekendCommits >= 6) {
        stamps.push({
            id: "weekend_keeper",
            title: "Weekend Keeper",
            metric: `${weekendCommits} weekend`,
            desc: "Kept momentum alive across Saturdays and Sundays.",
            icon: "shield",
        });
    }
    if (peakHour >= 5 && peakHour <= 8) {
        stamps.push({
            id: "dawn_patrol",
            title: "Early Signal",
            metric: productiveTime,
            desc: "Peak output landed before morning rush.",
            icon: "sun",
        });
    } else if (peakHour >= 22 || peakHour <= 3) {
        stamps.push({
            id: "night_shipper",
            title: "Midnight Shipper",
            metric: productiveTime,
            desc: "Locked in strongest execution after dark.",
            icon: "moon",
        });
    }

    if (stamps.length === 0 && total >= 1) {
        stamps.push({
            id: "first_signal",
            title: "First Signal",
            metric: `${total} commits`,
            desc: "Put measurable proof on your contribution graph.",
            icon: "zap",
        });
    }

    return stamps.slice(0, 6);
}

function computeYearlyMilestones({
    activeMonthsCount,
    activeQuarters,
    longestStreakInYear,
    total,
    totalFocusMinutes,
    totalFocusHours,
    topHabit,
    weekendCommits,
}) {
    const stamps = [];

    if (activeMonthsCount >= 10) {
        stamps.push({
            id: "year_round",
            title: "Year-Round Builder",
            metric: `${activeMonthsCount}/12 months`,
            desc: "Logged active streaks across at least 10 months.",
            icon: "award",
        });
    } else if (activeQuarters === 4) {
        stamps.push({
            id: "four_seasons",
            title: "All Four Quarters",
            metric: "4/4 quarters",
            desc: "Recorded commits in every quarter of the year.",
            icon: "layers",
        });
    }
    if (longestStreakInYear >= 60) {
        stamps.push({
            id: "century_chain",
            title: "Iron Discipline",
            metric: `${longestStreakInYear}d streak`,
            desc: "Sustained a 60+ day unbroken streak.",
            icon: "flame",
        });
    } else if (longestStreakInYear >= 30) {
        stamps.push({
            id: "month_chain",
            title: "30-Day Lock",
            metric: `${longestStreakInYear}d streak`,
            desc: "Held an unbroken streak for an entire month.",
            icon: "flame",
        });
    }
    if (total >= 1000) {
        stamps.push({
            id: "kilo_commits",
            title: "1K Commits",
            metric: `${total} logged`,
            desc: "Crossed 1,000 verified commits in one calendar year.",
            icon: "zap",
        });
    } else if (total >= 365) {
        stamps.push({
            id: "half_k",
            title: "Daily Pace",
            metric: `${total} logged`,
            desc: "Averaged at least one commit per day across the year.",
            icon: "zap",
        });
    }
    if (totalFocusMinutes >= 6000) {
        stamps.push({
            id: "focus_vault",
            title: "100h Deep Work",
            metric: `${totalFocusHours}h focus`,
            desc: "Surpassed 100 hours in dedicated focus sessions.",
            icon: "clock",
        });
    } else if (totalFocusMinutes >= 1200) {
        stamps.push({
            id: "deep_focus_year",
            title: "Deep Work Vault",
            metric: `${totalFocusHours}h focus`,
            desc: "Logged 20+ hours of deliberate focus blocks.",
            icon: "clock",
        });
    }
    if (topHabit?.count >= 100) {
        stamps.push({
            id: "habit_anchor",
            title: "Signature Anchor",
            metric: `${topHabit.count} on #1`,
            desc: "Committed over 100 times to your top habit.",
            icon: "award",
        });
    }
    if (weekendCommits >= 40) {
        stamps.push({
            id: "weekend_keeper",
            title: "Weekend Keeper",
            metric: `${weekendCommits} weekend`,
            desc: "Stayed consistent through 40+ weekend check-ins.",
            icon: "shield",
        });
    }

    if (stamps.length === 0 && total >= 1) {
        stamps.push({
            id: "year_logged",
            title: "Year Logged",
            metric: `${total} commits`,
            desc: "Recorded verified habit telemetry this year.",
            icon: "zap",
        });
    }

    return stamps.slice(0, 6);
}

function selectPeriodPersona({
    periodType,
    completionRate,
    totalFocusDuration,
    peakHour,
    longestStreak,
    activeMonthsCount = 1,
}) {
    if (
        (periodType === "yearly" && (completionRate >= 70 || activeMonthsCount >= 10)) ||
        (periodType === "monthly" && completionRate >= 85 && longestStreak >= 14)
    ) {
        return {
            persona: "Relentless Architect",
            personaDesc:
                "You built a near-unbreakable baseline. Showing up became automatic infrastructure.",
        };
    }
    if (completionRate >= 75) {
        return {
            persona: "Steady Builder",
            personaDesc:
                "You showed up almost every day. Consistency did the heavy lifting.",
        };
    }
    if (
        (periodType === "yearly" && totalFocusDuration >= 1800) ||
        (periodType === "monthly" && totalFocusDuration >= 300)
    ) {
        return {
            persona: "Deep Work Specialist",
            personaDesc:
                "Long uninterrupted focus blocks anchored the strongest stretches of your output.",
        };
    }
    if (peakHour >= 5 && peakHour < 10) {
        return {
            persona: "Early Committer",
            personaDesc:
                "Most of your check-ins landed before the rest of the day started.",
        };
    }
    if (peakHour >= 21 || peakHour < 4) {
        return {
            persona: "Late-Night Shipper",
            personaDesc:
                "Your quietest hours after dark produced your strongest output.",
        };
    }
    return {
        persona: "Consistent Finisher",
        personaDesc:
            "Steady check-ins kept your active habits moving forward.",
    };
}

function formatMaskedHabitTitle(category, rank) {
    const cleanCat = typeof category === "string" ? category.trim() : "";
    if (cleanCat && cleanCat.toLowerCase() !== "general") {
        return `${cleanCat} · #${rank}`;
    }
    return `Private Habit #${rank}`;
}

function aggregateLogsForPeriod(
    logs,
    tzOffsetMinutes,
    { hideHabitNames = false, isPublicView = false } = {}
) {
    const habitCounts = new Map();
    const habitFocusMinutes = new Map();
    const habitMeta = new Map();
    const hourCounts = new Map();
    const dailyCountsMap = new Map();
    const categoryCounts = new Map();
    const moodCounts = new Map();
    const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
    const timeBuckets = { morning: 0, afternoon: 0, evening: 0, night: 0 };

    let totalFocusDuration = 0;
    let weekendCommits = 0;
    let weekdayCommits = 0;

    for (const log of logs) {
        const dateObj = new Date(log.date);
        const dayStr = dateObj.toISOString().slice(0, 10);
        dailyCountsMap.set(dayStr, (dailyCountsMap.get(dayStr) || 0) + 1);

        const utcDay = dateObj.getUTCDay();
        const monIdx = (utcDay + 6) % 7;
        weekdayTotals[monIdx] += 1;
        if (utcDay === 0 || utcDay === 6) {
            weekendCommits += 1;
        } else {
            weekdayCommits += 1;
        }

        const mins = log.duration || 0;
        totalFocusDuration += mins;

        const timestamp = log.createdAt ? new Date(log.createdAt) : dateObj;
        const localAdjusted = new Date(timestamp.getTime() - tzOffsetMinutes * 60000);
        const hour = localAdjusted.getUTCHours();
        hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);

        if (hour >= 5 && hour <= 11) timeBuckets.morning += 1;
        else if (hour >= 12 && hour <= 16) timeBuckets.afternoon += 1;
        else if (hour >= 17 && hour <= 20) timeBuckets.evening += 1;
        else timeBuckets.night += 1;

        if (log.mood && typeof log.mood === "string" && log.mood.trim()) {
            const m = log.mood.trim();
            moodCounts.set(m, (moodCounts.get(m) || 0) + 1);
        }

        if (log.habitId && log.habitId._id) {
            const id = log.habitId._id.toString();
            habitCounts.set(id, (habitCounts.get(id) || 0) + 1);
            if (mins > 0) {
                habitFocusMinutes.set(id, (habitFocusMinutes.get(id) || 0) + mins);
            }
            if (!habitMeta.has(id)) {
                habitMeta.set(id, log.habitId);
            }
            const cat = log.habitId.category || "General";
            categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
        }
    }

    const sortedDays = Array.from(dailyCountsMap.keys()).sort();

    let peakDay = null;
    for (const d of sortedDays) {
        const count = dailyCountsMap.get(d) || 0;
        if (!peakDay || count > peakDay.count) {
            peakDay = { date: d, count };
        }
    }

    const sortedHabits = Array.from(habitCounts.entries())
        .map(([id, count]) => ({ id, count, meta: habitMeta.get(id) }))
        .sort((a, b) => b.count - a.count);

    const maskedTitleMap = new Map();
    let anyHabitMasked = Boolean(hideHabitNames);
    const topHabits = sortedHabits.slice(0, 5).map(({ id, count, meta }, idx) => {
        const category = meta?.category || "General";
        const isHabitPrivate = Boolean(meta?.isPrivate);
        const shouldMask = hideHabitNames || (isPublicView && isHabitPrivate);
        if (shouldMask) anyHabitMasked = true;

        const title = shouldMask
            ? formatMaskedHabitTitle(category, idx + 1)
            : decrypt(meta?.title) || "Habit";
        if (shouldMask) {
            maskedTitleMap.set(id, title);
        }
        return {
            habitId: shouldMask ? `masked-${idx + 1}` : id,
            title,
            color: meta?.color || "#3b82f6",
            category,
            isPrivate: isHabitPrivate,
            count,
            streak: meta?.maxStreak || meta?.currentStreak || 0,
        };
    });

    const topHabit = topHabits[0] || { title: "No habit", count: 0, streak: 0 };

    const topFocusHabits = Array.from(habitFocusMinutes.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([id, mins], idx) => {
            const meta = habitMeta.get(id);
            const category = meta?.category || "General";
            const isHabitPrivate = Boolean(meta?.isPrivate);
            const shouldMask = hideHabitNames || (isPublicView && isHabitPrivate);
            if (shouldMask) anyHabitMasked = true;

            const title = shouldMask
                ? maskedTitleMap.get(id) || formatMaskedHabitTitle(category, idx + 1)
                : decrypt(meta?.title) || "Habit";
            return {
                habitId: shouldMask ? `masked-focus-${idx + 1}` : id,
                title,
                color: meta?.color || "#3b82f6",
                isPrivate: isHabitPrivate,
                totalMinutes: mins,
                totalHours: parseFloat((mins / 60).toFixed(1)),
            };
        });

    const totalCategorized = Array.from(categoryCounts.values()).reduce((s, c) => s + c, 0) || 1;
    const categoryBreakdown = Array.from(categoryCounts.entries())
        .map(([category, count]) => ({
            category,
            count,
            pct: Math.round((count / totalCategorized) * 100),
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 4);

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

    const weekdayCounts = WEEKDAY_META.map((meta, idx) => ({
        day: meta.day,
        full: meta.full,
        count: weekdayTotals[idx],
    }));

    let busiestWeekday = weekdayCounts[0];
    for (const wc of weekdayCounts) {
        if (wc.count > busiestWeekday.count) {
            busiestWeekday = wc;
        }
    }

    let moodSummary = null;
    if (moodCounts.size > 0) {
        const sortedMoods = Array.from(moodCounts.entries()).sort((a, b) => b[1] - a[1]);
        moodSummary = {
            topMood: sortedMoods[0][0],
            counts: Object.fromEntries(sortedMoods),
        };
    }

    const dailyCounts = sortedDays.map((date) => ({
        date,
        count: dailyCountsMap.get(date) || 0,
    }));

    return {
        sortedDays,
        dailyCounts,
        totalFocusDuration,
        topHabits,
        topHabit,
        topFocusHabits,
        categoryBreakdown,
        peakHour,
        productiveTime,
        peakDay,
        weekdayCounts,
        busiestWeekday,
        timeBuckets,
        weekendCommits,
        weekdayCommits,
        moodSummary,
        anyHabitMasked,
    };
}

async function computeMonthlyWrapped(
    userId,
    yearStr,
    monthStr,
    tzOffsetRaw,
    localDateRaw,
    { hideHabitNames = false, isPublicView = false } = {}
) {
    const y = parseInt(yearStr, 10);
    const monthNumber = parseInt(monthStr, 10);
    const m = monthNumber - 1;

    if (!Number.isInteger(y) || y < 2020 || y > 2100 || !Number.isInteger(m) || m < 0 || m > 11) {
        throw new ApiError(400, "Invalid year or month parameters");
    }

    const tzOffsetMinutes = parseTzOffset(tzOffsetRaw);
    const local = getLocalDateParts(tzOffsetMinutes, localDateRaw);
    const monthName = new Date(Date.UTC(y, m, 1)).toLocaleString("en-US", {
        month: "long",
        timeZone: "UTC",
    });

    const lockInfo = evaluateMonthlyLock(y, monthNumber, local);
    if (lockInfo.locked) {
        return {
            hasData: false,
            locked: true,
            periodType: "monthly",
            month: monthName,
            monthNumber,
            year: y,
            unlockDate: lockInfo.unlockDate,
            daysUntilUnlock: lockInfo.daysUntilUnlock,
        };
    }

    const startDate = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(y, m + 1, 1, 0, 0, 0, 0));
    const totalDaysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

    const prevMonthNumber = monthNumber === 1 ? 12 : monthNumber - 1;
    const prevYear = monthNumber === 1 ? y - 1 : y;
    const prevStartDate = new Date(Date.UTC(prevYear, prevMonthNumber - 1, 1, 0, 0, 0, 0));

    const [logs, prevLogs] = await Promise.all([
        ActivityLog.find({
            userId,
            date: { $gte: startDate, $lt: endDate },
        })
            .populate("habitId", "title currentStreak maxStreak color category isPrivate")
            .lean(),
        ActivityLog.find({
            userId,
            date: { $gte: prevStartDate, $lt: startDate },
        })
            .select("date duration")
            .lean(),
    ]);

    if (logs.length === 0) {
        return {
            hasData: false,
            locked: false,
            periodType: "monthly",
            month: monthName,
            monthNumber,
            year: y,
            totalDaysInMonth,
        };
    }

    const aggregated = aggregateLogsForPeriod(logs, tzOffsetMinutes, {
        hideHabitNames,
        isPublicView,
    });
    const activeDays = aggregated.sortedDays.length;
    const { max: longestStreakInMonth } = calculateStreaksFromSortedDates(aggregated.sortedDays);
    const longestStreakRange = computeLongestStreakRange(aggregated.sortedDays);
    const completionRate = Math.min(100, Math.round((activeDays / totalDaysInMonth) * 100));
    const averagePerActiveDay =
        activeDays > 0 ? parseFloat((logs.length / activeDays).toFixed(1)) : 0;

    let delta = null;
    if (prevLogs.length > 0) {
        const prevDaysSet = new Set();
        let prevFocusMinutes = 0;
        for (const p of prevLogs) {
            prevDaysSet.add(new Date(p.date).toISOString().slice(0, 10));
            prevFocusMinutes += p.duration || 0;
        }
        const prevTotal = prevLogs.length;
        const prevActiveDays = prevDaysSet.size;
        delta = {
            prevTotal,
            totalDiff: logs.length - prevTotal,
            totalPctChange: Math.round(((logs.length - prevTotal) / prevTotal) * 100),
            prevActiveDays,
            activeDaysDiff: activeDays - prevActiveDays,
            prevFocusMinutes,
            focusMinutesDiff: aggregated.totalFocusDuration - prevFocusMinutes,
        };
    }

    const { persona, personaDesc } = selectPeriodPersona({
        periodType: "monthly",
        completionRate,
        totalFocusDuration: aggregated.totalFocusDuration,
        peakHour: aggregated.peakHour,
        longestStreak: longestStreakInMonth,
    });

    const tier = computeTier({
        periodType: "monthly",
        completionRate,
        longestStreak: longestStreakInMonth,
        total: logs.length,
        totalFocusMinutes: aggregated.totalFocusDuration,
        activeMonthsCount: 1,
    });

    const totalFocusHours = parseFloat((aggregated.totalFocusDuration / 60).toFixed(1));
    const milestones = computeMonthlyMilestones({
        completionRate,
        longestStreakInMonth,
        total: logs.length,
        totalFocusMinutes: aggregated.totalFocusDuration,
        totalFocusHours,
        weekendCommits: aggregated.weekendCommits,
        peakHour: aggregated.peakHour,
        productiveTime: aggregated.productiveTime,
    });

    const peakDay = aggregated.peakDay
        ? {
              date: aggregated.peakDay.date,
              dayOfMonth: parseInt(aggregated.peakDay.date.slice(8, 10), 10),
              count: aggregated.peakDay.count,
          }
        : null;

    return {
        hasData: true,
        locked: false,
        habitNamesHidden: Boolean(aggregated.anyHabitMasked),
        periodType: "monthly",
        month: monthName,
        monthNumber,
        year: y,
        total: logs.length,
        activeDays,
        totalDaysInMonth,
        longestStreakInMonth,
        longestStreakRange,
        averagePerActiveDay,
        totalFocusMinutes: aggregated.totalFocusDuration,
        totalFocusHours,
        topHabit: aggregated.topHabit,
        topHabits: aggregated.topHabits,
        topFocusHabits: aggregated.topFocusHabits,
        categoryBreakdown: aggregated.categoryBreakdown,
        completionRate,
        productiveTime: aggregated.productiveTime,
        peakHour: aggregated.peakHour,
        peakDay,
        weekdayCounts: aggregated.weekdayCounts,
        busiestWeekday: aggregated.busiestWeekday,
        timeBuckets: aggregated.timeBuckets,
        weekendCommits: aggregated.weekendCommits,
        weekdayCommits: aggregated.weekdayCommits,
        moodSummary: aggregated.moodSummary,
        dailyCounts: aggregated.dailyCounts,
        delta,
        tier,
        milestones,
        persona,
        personaDesc,
    };
}

async function computeYearlyWrapped(
    userId,
    yearStr,
    tzOffsetRaw,
    localDateRaw,
    { hideHabitNames = false, isPublicView = false } = {}
) {
    const y = parseInt(yearStr, 10);
    if (!Number.isInteger(y) || y < 2020 || y > 2100) {
        throw new ApiError(400, "Invalid year parameter");
    }

    const tzOffsetMinutes = parseTzOffset(tzOffsetRaw);
    const local = getLocalDateParts(tzOffsetMinutes, localDateRaw);
    const lockInfo = evaluateYearlyLock(y, local);

    if (lockInfo.locked) {
        return {
            hasData: false,
            locked: true,
            periodType: "yearly",
            year: y,
            unlockDate: lockInfo.unlockDate,
            daysUntilUnlock: lockInfo.daysUntilUnlock,
        };
    }

    const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const daysInYear = isLeap ? 366 : 365;
    const startDate = new Date(Date.UTC(y, 0, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(y + 1, 0, 1, 0, 0, 0, 0));
    const prevStartDate = new Date(Date.UTC(y - 1, 0, 1, 0, 0, 0, 0));

    const [logs, prevLogs] = await Promise.all([
        ActivityLog.find({
            userId,
            date: { $gte: startDate, $lt: endDate },
        })
            .populate("habitId", "title currentStreak maxStreak color category isPrivate")
            .lean(),
        ActivityLog.find({
            userId,
            date: { $gte: prevStartDate, $lt: startDate },
        })
            .select("date duration")
            .lean(),
    ]);

    if (logs.length === 0) {
        return {
            hasData: false,
            locked: false,
            periodType: "yearly",
            year: y,
            daysInYear,
        };
    }

    const aggregated = aggregateLogsForPeriod(logs, tzOffsetMinutes, {
        hideHabitNames,
        isPublicView,
    });
    const activeDays = aggregated.sortedDays.length;
    const { max: longestStreakInYear } = calculateStreaksFromSortedDates(aggregated.sortedDays);
    const longestStreakRange = computeLongestStreakRange(aggregated.sortedDays);
    const completionRate = Math.min(100, Math.round((activeDays / daysInYear) * 100));
    const averagePerActiveDay =
        activeDays > 0 ? parseFloat((logs.length / activeDays).toFixed(1)) : 0;

    // Monthly breakdown (Jan..Dec)
    const monthBuckets = Array.from({ length: 12 }, (_, idx) => {
        const d = new Date(Date.UTC(y, idx, 1));
        return {
            monthNumber: idx + 1,
            shortName: d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
            monthName: d.toLocaleString("en-US", { month: "long", timeZone: "UTC" }),
            count: 0,
            activeDaysSet: new Set(),
            focusMinutes: 0,
        };
    });

    for (const log of logs) {
        const dateObj = new Date(log.date);
        const mIdx = dateObj.getUTCMonth();
        const dayStr = dateObj.toISOString().slice(0, 10);
        const bucket = monthBuckets[mIdx];
        if (bucket) {
            bucket.count += 1;
            bucket.activeDaysSet.add(dayStr);
            bucket.focusMinutes += log.duration || 0;
        }
    }

    const monthlyBreakdown = monthBuckets.map((b) => ({
        monthNumber: b.monthNumber,
        shortName: b.shortName,
        monthName: b.monthName,
        count: b.count,
        activeDays: b.activeDaysSet.size,
        focusMinutes: b.focusMinutes,
    }));

    const activeMonthsCount = monthlyBreakdown.filter((m) => m.count > 0).length;
    const activeQuarters = [0, 1, 2, 3].filter((q) =>
        monthlyBreakdown.slice(q * 3, q * 3 + 3).some((m) => m.count > 0)
    ).length;

    let peakMonth = monthlyBreakdown[0];
    for (const mb of monthlyBreakdown) {
        if (mb.count > peakMonth.count) {
            peakMonth = mb;
        }
    }

    let delta = null;
    if (prevLogs.length > 0) {
        const prevDaysSet = new Set();
        let prevFocusMinutes = 0;
        for (const p of prevLogs) {
            prevDaysSet.add(new Date(p.date).toISOString().slice(0, 10));
            prevFocusMinutes += p.duration || 0;
        }
        const prevTotal = prevLogs.length;
        const prevActiveDays = prevDaysSet.size;
        delta = {
            prevTotal,
            totalDiff: logs.length - prevTotal,
            totalPctChange: Math.round(((logs.length - prevTotal) / prevTotal) * 100),
            prevActiveDays,
            activeDaysDiff: activeDays - prevActiveDays,
            prevFocusMinutes,
            focusMinutesDiff: aggregated.totalFocusDuration - prevFocusMinutes,
        };
    }

    const { persona, personaDesc } = selectPeriodPersona({
        periodType: "yearly",
        completionRate,
        totalFocusDuration: aggregated.totalFocusDuration,
        peakHour: aggregated.peakHour,
        longestStreak: longestStreakInYear,
        activeMonthsCount,
    });

    const tier = computeTier({
        periodType: "yearly",
        completionRate,
        longestStreak: longestStreakInYear,
        total: logs.length,
        totalFocusMinutes: aggregated.totalFocusDuration,
        activeMonthsCount,
    });

    const totalFocusHours = parseFloat((aggregated.totalFocusDuration / 60).toFixed(1));
    const milestones = computeYearlyMilestones({
        activeMonthsCount,
        activeQuarters,
        longestStreakInYear,
        total: logs.length,
        totalFocusMinutes: aggregated.totalFocusDuration,
        totalFocusHours,
        topHabit: aggregated.topHabit,
        weekendCommits: aggregated.weekendCommits,
    });

    return {
        hasData: true,
        locked: false,
        habitNamesHidden: Boolean(aggregated.anyHabitMasked),
        periodType: "yearly",
        year: y,
        daysInYear,
        total: logs.length,
        activeDays,
        activeMonthsCount,
        completionRate,
        longestStreakInYear,
        longestStreakRange,
        averagePerActiveDay,
        totalFocusMinutes: aggregated.totalFocusDuration,
        totalFocusHours,
        monthlyBreakdown,
        peakMonth,
        peakDay: aggregated.peakDay,
        topHabit: aggregated.topHabit,
        topHabits: aggregated.topHabits,
        topFocusHabits: aggregated.topFocusHabits,
        categoryBreakdown: aggregated.categoryBreakdown,
        weekdayCounts: aggregated.weekdayCounts,
        busiestWeekday: aggregated.busiestWeekday,
        timeBuckets: aggregated.timeBuckets,
        productiveTime: aggregated.productiveTime,
        peakHour: aggregated.peakHour,
        weekendCommits: aggregated.weekendCommits,
        weekdayCommits: aggregated.weekdayCommits,
        moodSummary: aggregated.moodSummary,
        dailyCounts: aggregated.dailyCounts,
        delta,
        tier,
        milestones,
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
        req.query.tzOffset,
        req.query.localDate
    );
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                data,
                data.locked
                    ? "Monthly Wrapped is sealed until the final week of the month"
                    : data.hasData
                    ? "Monthly Wrapped generated successfully"
                    : "No activity found for this month"
            )
        );
});

const getYearlyWrapped = asyncHandler(async (req, res) => {
    const { year } = req.params;
    const data = await computeYearlyWrapped(
        req.user._id,
        year,
        req.query.tzOffset,
        req.query.localDate
    );
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                data,
                data.locked
                    ? "Yearly Wrapped is sealed until December"
                    : data.hasData
                    ? "Yearly Wrapped generated successfully"
                    : "No activity found for this year"
            )
        );
});

const getPublicWrapped = asyncHandler(async (req, res) => {
    const { username, year, month } = req.params;
    if (typeof username !== "string" || !username.trim()) {
        throw new ApiError(400, "Invalid username");
    }

    const user = await User.findOne({ username: username.trim().toLowerCase() })
        .select("_id username privacy")
        .lean();
    if (!user) {
        throw new ApiError(404, "User not found");
    }

    if (user.privacy?.allowPublicWrapped === false) {
        throw new ApiError(403, "This user has disabled public Wrapped sharing");
    }

    const hideHabitNames = user.privacy?.hideHabitNamesOnShare !== false;
    const data = await computeMonthlyWrapped(
        user._id,
        year,
        month,
        req.query.tzOffset,
        req.query.localDate,
        { hideHabitNames, isPublicView: true }
    );

    return res.status(200).json(
        new ApiResponse(
            200,
            { ...data, username: user.username },
            data.locked
                ? "Monthly Wrapped is sealed until the final week of the month"
                : data.hasData
                ? "Monthly Wrapped generated successfully"
                : "No activity found for this month"
        )
    );
});

const getPublicYearlyWrapped = asyncHandler(async (req, res) => {
    const { username, year } = req.params;
    if (typeof username !== "string" || !username.trim()) {
        throw new ApiError(400, "Invalid username");
    }

    const user = await User.findOne({ username: username.trim().toLowerCase() })
        .select("_id username privacy")
        .lean();
    if (!user) {
        throw new ApiError(404, "User not found");
    }

    if (user.privacy?.allowPublicWrapped === false) {
        throw new ApiError(403, "This user has disabled public Wrapped sharing");
    }

    const hideHabitNames = user.privacy?.hideHabitNamesOnShare !== false;
    const data = await computeYearlyWrapped(
        user._id,
        year,
        req.query.tzOffset,
        req.query.localDate,
        { hideHabitNames, isPublicView: true }
    );

    return res.status(200).json(
        new ApiResponse(
            200,
            { ...data, username: user.username },
            data.locked
                ? "Yearly Wrapped is sealed until December"
                : data.hasData
                ? "Yearly Wrapped generated successfully"
                : "No activity found for this year"
        )
    );
});

const getWrappedAvailability = asyncHandler(async (req, res) => {
    const tzOffsetMinutes = parseTzOffset(req.query.tzOffset);
    const local = getLocalDateParts(tzOffsetMinutes, req.query.localDate);

    const grouped = await ActivityLog.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(req.user._id) } },
        {
            $group: {
                _id: {
                    year: { $year: "$date" },
                    month: { $month: "$date" },
                },
                totalCommits: { $sum: 1 },
                uniqueDays: {
                    $addToSet: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                },
            },
        },
        {
            $project: {
                _id: 0,
                year: "$_id.year",
                month: "$_id.month",
                totalCommits: 1,
                activeDays: { $size: "$uniqueDays" },
            },
        },
        { $sort: { year: -1, month: -1 } },
    ]);

    const yearSummaryMap = new Map();
    const availableMonths = [];
    let currentMonthStats = { totalCommits: 0, activeDays: 0 };

    for (const row of grouped) {
        const y = row.year;
        const m = row.month;

        const yearEntry = yearSummaryMap.get(y) || { year: y, totalCommits: 0, activeDays: 0 };
        yearEntry.totalCommits += row.totalCommits;
        yearEntry.activeDays += row.activeDays;
        yearSummaryMap.set(y, yearEntry);

        if (y === local.year && m === local.month) {
            currentMonthStats = { totalCommits: row.totalCommits, activeDays: row.activeDays };
        }

        const mLock = evaluateMonthlyLock(y, m, local);
        if (!mLock.locked && row.totalCommits > 0 && !(y === local.year && m === local.month)) {
            const monthName = new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", {
                month: "long",
                timeZone: "UTC",
            });
            availableMonths.push({
                year: y,
                month: m,
                monthName,
                totalCommits: row.totalCommits,
                activeDays: row.activeDays,
            });
        }
    }

    const availableYears = Array.from(yearSummaryMap.values())
        .filter((item) => {
            const yLock = evaluateYearlyLock(item.year, local);
            return !yLock.locked && item.totalCommits > 0 && item.year !== local.year;
        })
        .sort((a, b) => b.year - a.year);

    const currentMonthName = new Date(Date.UTC(local.year, local.month - 1, 1)).toLocaleString(
        "en-US",
        { month: "long", timeZone: "UTC" }
    );
    const currentMonthLock = evaluateMonthlyLock(local.year, local.month, local);
    const currentYearLock = evaluateYearlyLock(local.year, local);
    const currentYearStats = yearSummaryMap.get(local.year) || {
        totalCommits: 0,
        activeDays: 0,
    };

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                localDate: local.localDateStr,
                currentMonth: {
                    year: local.year,
                    month: local.month,
                    monthName: currentMonthName,
                    daysInMonth: local.daysInMonth,
                    dayOfMonth: local.day,
                    ...currentMonthLock,
                    hasData: currentMonthStats.totalCommits > 0,
                    totalCommits: currentMonthStats.totalCommits,
                    activeDays: currentMonthStats.activeDays,
                },
                currentYear: {
                    year: local.year,
                    ...currentYearLock,
                    hasData: currentYearStats.totalCommits > 0,
                    totalCommits: currentYearStats.totalCommits,
                    activeDays: currentYearStats.activeDays,
                },
                availableMonths,
                availableYears,
            },
            "Wrapped availability retrieved"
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

const useStreakFreeze = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const rawLocalDate = req.body?.localDate;

    if (rawLocalDate !== undefined && !parseDateParts(rawLocalDate)) {
        throw new ApiError(400, "Invalid localDate format (expected YYYY-MM-DD)");
    }

    const todayStr = rawLocalDate || new Date().toISOString().slice(0, 10);
    const yesterdayStr = shiftDateStr(todayStr, -1);
    const twoDaysAgoStr = shiftDateStr(todayStr, -2);

    const userDoc = await User.findById(userId).select("streakFreeze").lean();
    if (!userDoc) {
        throw new ApiError(404, "User not found");
    }

    const allowance = userDoc.streakFreeze?.monthlyAllowance || 2;
    const allFrozenDates = Array.isArray(userDoc.streakFreeze?.frozenDates)
        ? userDoc.streakFreeze.frozenDates.filter((d) => DATE_STR_REGEX.test(d))
        : [];
    const monthPrefix = todayStr.slice(0, 7);
    const usedThisMonth = allFrozenDates.filter((d) => d.startsWith(monthPrefix)).length;
    const remainingThisMonth = Math.max(0, allowance - usedThisMonth);

    if (remainingThisMonth <= 0) {
        throw new ApiError(400, "No recovery passes remaining this month");
    }

    const frozenSet = new Set(allFrozenDates);
    if (frozenSet.has(yesterdayStr)) {
        throw new ApiError(400, "Yesterday is already protected by a recovery pass");
    }

    const lookbackStart = new Date(dateStrToUtcDayMs(todayStr) - 400 * 86400000);
    const recentLogs = await ActivityLog.find({
        userId,
        date: { $gte: lookbackStart },
    })
        .select("date")
        .lean();

    const activitySet = new Set(
        recentLogs.map((l) => new Date(l.date).toISOString().slice(0, 10))
    );

    if (activitySet.has(yesterdayStr)) {
        throw new ApiError(400, "Yesterday already has a logged commit");
    }

    const atRiskStreak = computeTrailingActiveStreakEndingAt(
        twoDaysAgoStr,
        activitySet,
        frozenSet
    );
    if (atRiskStreak <= 0) {
        throw new ApiError(400, "No active streak is at risk for yesterday");
    }

    await User.findByIdAndUpdate(userId, {
        $addToSet: { "streakFreeze.frozenDates": yesterdayStr },
    });

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                frozenDate: yesterdayStr,
                remainingThisMonth: remainingThisMonth - 1,
                allowance,
                protectedStreak: atRiskStreak,
            },
            "Yesterday protected with a recovery pass"
        )
    );
});

export {
    getUserStats,
    createActivityLog,
    undoTodayLog,
    getActivitiesByDate,
    getMonthlyWrapped,
    getYearlyWrapped,
    getPublicWrapped,
    getPublicYearlyWrapped,
    getWrappedAvailability,
    getFocusStats,
    useStreakFreeze,
    calculateStreaksFromSortedDates,
};
