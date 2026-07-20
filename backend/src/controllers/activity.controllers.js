import {ActivityLog} from "../models/activityLog.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js"
import {ApiError} from "../utils/ApiError.js"
import mongoose from "mongoose"; 
import { isValidObjectId } from "mongoose";
import {Habit} from "../models/habit.js";
import {User} from "../models/user.js";

const getUserStats = asyncHandler(async (req, res) => {
    const userId = req.params.userId;

    
    if(!isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid user ID");
    }

    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const stats = await ActivityLog.aggregate([
        {
            $match: {
                userId: new mongoose.Types.ObjectId(userId), 
                date: { 
                    $gte: oneYearAgo,
                }
            }
        },
        {
            $group: {
                _id: { 
                    $dateToString: { format: "%Y-%m-%d", date: "$date" } 
                },
                count: { $sum: 1 }
            }
        },
        {
            $sort: { _id: 1 }
        }
    
    ])

    // Calculate Streaks
    const dates = stats.map(s => s._id);
    
    // Max Streak
    let maxStreak = 0;
    let currentSequence = 0;
    
    for (let i = 0; i < dates.length; i++) {
        if (i === 0) {
            currentSequence = 1;
        } else {
            const prev = new Date(dates[i-1]);
            const curr = new Date(dates[i]);
            prev.setHours(12, 0, 0, 0);
            curr.setHours(12, 0, 0, 0);
            const diffTime = curr - prev;
            const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); 
            
            if (diffDays === 1) {
                currentSequence++;
            } else {
                currentSequence = 1;
            }
        }
        if (currentSequence > maxStreak) maxStreak = currentSequence;
    }
    
    // Current Streak
    let currentStreak = 0;
    if (dates.length > 0) {
        const today = new Date();
        today.setUTCHours(12, 0, 0, 0);
        
        const lastDateStr = dates[dates.length - 1];
        const lastDate = new Date(lastDateStr);
        lastDate.setUTCHours(12, 0, 0, 0);
        
        const diffTime = today - lastDate;
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays <= 1) {
            currentStreak = 1;
            let i = dates.length - 1;
            while (i > 0) {
                const curr = new Date(dates[i]);
                const prev = new Date(dates[i-1]);
                curr.setHours(12, 0, 0, 0);
                prev.setHours(12, 0, 0, 0);
                const diff = curr - prev;
                const gap = Math.round(diff / (1000 * 60 * 60 * 24));
                
                if (gap === 1) {
                    currentStreak++;
                    i--;
                } else {
                    break;
                }
            }
        }
    }

    return res.status(200).json(new ApiResponse(200, { stats, streaks: { current: currentStreak, max: maxStreak } }, "User activity stats retrieved successfully"))
});

const getActivitiesByDate = asyncHandler(async (req, res) => {
    const { userId, date } = req.params;
    
    if(!isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid user ID");
    }

    // Secure daily logs details to owner only
    if (req.user._id.toString() !== userId) {
        throw new ApiError(403, "You are not authorized to view these detailed activity logs");
    }

    const start = new Date(date);
    if (isNaN(start.getTime())) {
        throw new ApiError(400, "Invalid date format");
    }
    
    start.setUTCHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setUTCHours(23, 59, 59, 999);

    const activities = await ActivityLog.find({
        userId,
        date: { $gte: start, $lte: end }
    }).populate("habitId", "title type isArchived");

    return res.status(200).json(new ApiResponse(200, activities, "Activities retrieved successfully"));
});

const createActivityLog = asyncHandler(async (req, res) => {
    const { userId, habitId, duration, note, mood, localDate } = req.body;
    
    if(!isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid user ID");
    }

    // Secure log creation to owner only
    if (req.user._id.toString() !== userId) {
        throw new ApiError(403, "You cannot log activity for another user");
    }

    if (!habitId) {
        throw new ApiError(400, "Habit ID is required");
    }

    const habit = await Habit.findById(habitId);
    if (!habit) {
        throw new ApiError(404, "Habit not found");
    }

    // Removed check for archived habit to allow logging in archive mode

    let checkDateStart, checkDateEnd;
    let logDate;

    if (localDate) {
        const [year, month, day] = localDate.split('-').map(Number);
        checkDateStart = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
        checkDateEnd = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
        logDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0, 0)); // Midday UTC for safety
    } else {
        checkDateStart = new Date();
        checkDateStart.setHours(0, 0, 0, 0);
        checkDateEnd = new Date();
        checkDateEnd.setHours(23, 59, 59, 999);
        logDate = new Date();
    }

    if (habit.type === 'daily') {
        const existingLog = await ActivityLog.findOne({
            userId,
            habitId,
            date: { $gte: checkDateStart, $lte: checkDateEnd }
        });

        if (existingLog) {
            // If duration is provided (e.g. from timer), allow updating existing log
            if (duration) {
                existingLog.duration = (existingLog.duration || 0) + Number(duration);
                if (note) {
                    existingLog.note = existingLog.note ? existingLog.note + '\n' + note : note;
                }
                if (mood) {
                    existingLog.mood = mood; // Update mood if provided
                }
                await existingLog.save();
                return res.status(200).json(new ApiResponse(200, existingLog, "Activity log updated successfully"));
            }
            throw new ApiError(400, "You have already completed this daily habit today!");
        }
    } else if (habit.type === 'todo') {
        const existingLog = await ActivityLog.findOne({
            userId,
            habitId
        });

        if (existingLog) {
            throw new ApiError(400, "This To-Do is already completed!");
        }
    }

    const newLog  = await ActivityLog.create({
        userId,
        habitId,
        date: logDate,
        count: 1,
        duration: duration ? Number(duration) : 0,
        note: note || '',
        mood: mood || ''
    });

    // Update Streak Logic
    let clientToday, clientYesterday;
    if (localDate) {
        const [year, month, day] = localDate.split('-').map(Number);
        clientToday = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
        clientYesterday = new Date(Date.UTC(year, month - 1, day - 1, 0, 0, 0, 0));
    } else {
        const now = new Date();
        clientToday = new Date(now);
        clientToday.setHours(0, 0, 0, 0);
        clientYesterday = new Date(clientToday);
        clientYesterday.setDate(clientYesterday.getDate() - 1);
    }

    let lastCompleted = habit.lastCompletedDate ? new Date(habit.lastCompletedDate) : null;
    if (lastCompleted) {
        lastCompleted.setUTCHours(0, 0, 0, 0);
    }

    const lastCompletedTime = lastCompleted ? lastCompleted.getTime() : null;
    const yesterdayTime = clientYesterday.getTime();
    const todayTime = clientToday.getTime();

    if (lastCompletedTime && lastCompletedTime === yesterdayTime) {
        habit.currentStreak += 1;
    } else if (lastCompletedTime && lastCompletedTime === todayTime) {
        // Already done today, keep streak same
    } else {
        // Missed a day or first time
        habit.currentStreak = 1;
    }

    if (habit.currentStreak > habit.maxStreak) {
        habit.maxStreak = habit.currentStreak;
    }

    habit.lastCompletedDate = logDate;
    await habit.save();

    return res.status(201).json(new ApiResponse(201, newLog, "Activity log created successfully"));
});

const getMonthlyWrapped = asyncHandler(async (req, res) => {
    const { year, month } = req.params;
    const userId = req.user._id;

    const y = parseInt(year);
    const m = parseInt(month) - 1; // JS Date month is 0-indexed (0 = Jan)

    if (isNaN(y) || isNaN(m) || m < 0 || m > 11) {
        throw new ApiError(400, "Invalid year or month parameters");
    }

    const startDate = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(y, m + 1, 1, 0, 0, 0, 0)); // Start of next month
    const totalDaysInMonth = new Date(y, m + 1, 0).getDate(); // last day of current month

    // Match logs in the month
    const logs = await ActivityLog.find({
        userId,
        date: { $gte: startDate, $lt: endDate }
    }).populate("habitId", "title currentStreak maxStreak");

    if (logs.length === 0) {
        return res.status(200).json(new ApiResponse(200, {
            hasData: false,
            month: new Date(y, m).toLocaleString("en-US", { month: "long" }),
            year: y
        }, "No activity found for this month"));
    }

    // 1. Total check-ins
    const totalCompletions = logs.length;

    // 2. MVP Habit (most logs)
    const habitCounts = {};
    let totalFocusDuration = 0;
    logs.forEach(log => {
        const id = log.habitId?._id?.toString();
        if (id) {
            habitCounts[id] = (habitCounts[id] || 0) + 1;
        }
        totalFocusDuration += log.duration || 0;
    });

    let mvpHabitId = null;
    let mvpCount = 0;
    Object.entries(habitCounts).forEach(([id, count]) => {
        if (count > mvpCount) {
            mvpCount = count;
            mvpHabitId = id;
        }
    });

    let topHabit = { title: "No habit", count: 0, streak: 0 };
    if (mvpHabitId) {
        const targetLog = logs.find(log => log.habitId?._id?.toString() === mvpHabitId);
        if (targetLog && targetLog.habitId) {
            topHabit = {
                title: targetLog.habitId.title,
                count: mvpCount,
                streak: targetLog.habitId.maxStreak || targetLog.habitId.currentStreak || 0
            };
        }
    }

    // 3. Completion Rate: unique active days / total days
    const uniqueDays = new Set(logs.map(log => new Date(log.date).toISOString().split('T')[0]));
    const completionRate = Math.round((uniqueDays.size / totalDaysInMonth) * 100);

    // 4. Power Hours (peak hour range)
    const hourCounts = {};
    logs.forEach(log => {
        const hour = new Date(log.date).getHours();
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    });

    let peakHour = 9; // Default 9 AM
    let maxHourCount = 0;
    Object.entries(hourCounts).forEach(([hour, count]) => {
        if (count > maxHourCount) {
            maxHourCount = count;
            peakHour = parseInt(hour);
        }
    });

    const startHourStr = String(peakHour).padStart(2, '0');
    const endHourStr = String((peakHour + 3) % 24).padStart(2, '0');
    const productiveTime = `${startHourStr}:00 – ${endHourStr}:00`;

    // 5. Persona determination
    let persona = "The Catalyst";
    let personaDesc = "You are constantly building momentum. Each check-in is a vote for the person you want to become.";

    if (completionRate >= 85) {
        persona = "The Consistency Machine";
        personaDesc = "You don’t rely on motivation. You rely on discipline. Your progress compounds daily.";
    } else if (totalFocusDuration >= 120) {
        persona = "The Deep Worker";
        personaDesc = "You lock in and avoid distractions. Your focus blocks are paving the way to mastery.";
    } else if (peakHour >= 5 && peakHour < 9) {
        persona = "The Early Bird";
        personaDesc = "You win the morning, you win the day. Checking off habits before others wake up is your superpower.";
    } else if (peakHour >= 21 || peakHour < 4) {
        persona = "The Night Owl";
        personaDesc = "You thrive when the world goes quiet. Late-night sessions are where your best work happens.";
    }

    // Calculate top habits by focus duration (Top 3)
    const habitFocusMinutes = {};
    logs.forEach(log => {
        const id = log.habitId?._id?.toString();
        if (id && log.duration) {
            habitFocusMinutes[id] = (habitFocusMinutes[id] || 0) + log.duration;
        }
    });

    const topFocusHabits = Object.entries(habitFocusMinutes)
        .map(([id, mins]) => {
            const targetLog = logs.find(log => log.habitId?._id?.toString() === id);
            return {
                habitId: id,
                title: targetLog?.habitId?.title || 'Habit',
                totalMinutes: mins,
                totalHours: parseFloat((mins / 60).toFixed(1))
            };
        })
        .sort((a, b) => b.totalMinutes - a.totalMinutes)
        .slice(0, 3);

    const monthName = new Date(y, m).toLocaleString("en-US", { month: "long" });

    return res.status(200).json(new ApiResponse(200, {
        hasData: true,
        month: monthName,
        year: y,
        total: totalCompletions,
        totalFocusHours: parseFloat((totalFocusDuration / 60).toFixed(1)),
        topHabit,
        topFocusHabits,
        completionRate,
        productiveTime,
        persona,
        personaDesc
    }, "Monthly Wrapped generated successfully"));
});

const getPublicWrapped = asyncHandler(async (req, res) => {
    const { username, year, month } = req.params;

    const user = await User.findOne({ username });
    if (!user) {
        throw new ApiError(404, "User not found");
    }

    const userId = user._id;

    const y = parseInt(year);
    const m = parseInt(month) - 1; // JS Date month is 0-indexed (0 = Jan)

    if (isNaN(y) || isNaN(m) || m < 0 || m > 11) {
        throw new ApiError(400, "Invalid year or month parameters");
    }

    const startDate = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(y, m + 1, 1, 0, 0, 0, 0)); // Start of next month
    const totalDaysInMonth = new Date(y, m + 1, 0).getDate(); // last day of current month

    // Match logs in the month
    const logs = await ActivityLog.find({
        userId,
        date: { $gte: startDate, $lt: endDate }
    }).populate("habitId", "title currentStreak maxStreak");

    if (logs.length === 0) {
        return res.status(200).json(new ApiResponse(200, {
            hasData: false,
            month: new Date(y, m).toLocaleString("en-US", { month: "long" }),
            year: y,
            username: user.username
        }, "No activity found for this month"));
    }

    // 1. Total check-ins
    const totalCompletions = logs.length;

    // 2. MVP Habit (most logs)
    const habitCounts = {};
    let totalFocusDuration = 0;
    logs.forEach(log => {
        const id = log.habitId?._id?.toString();
        if (id) {
            habitCounts[id] = (habitCounts[id] || 0) + 1;
        }
        totalFocusDuration += log.duration || 0;
    });

    let mvpHabitId = null;
    let mvpCount = 0;
    Object.entries(habitCounts).forEach(([id, count]) => {
        if (count > mvpCount) {
            mvpCount = count;
            mvpHabitId = id;
        }
    });

    let topHabit = { title: "No habit", count: 0, streak: 0 };
    if (mvpHabitId) {
        const targetLog = logs.find(log => log.habitId?._id?.toString() === mvpHabitId);
        if (targetLog && targetLog.habitId) {
            topHabit = {
                title: targetLog.habitId.title,
                count: mvpCount,
                streak: targetLog.habitId.maxStreak || targetLog.habitId.currentStreak || 0
            };
        }
    }

    // 3. Completion Rate: unique active days / total days
    const uniqueDays = new Set(logs.map(log => new Date(log.date).toISOString().split('T')[0]));
    const completionRate = Math.round((uniqueDays.size / totalDaysInMonth) * 100);

    // 4. Power Hours (peak hour range)
    const hourCounts = {};
    logs.forEach(log => {
        const hour = new Date(log.date).getHours();
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    });

    let peakHour = 9; // Default 9 AM
    let maxHourCount = 0;
    Object.entries(hourCounts).forEach(([hour, count]) => {
        if (count > maxHourCount) {
            maxHourCount = count;
            peakHour = parseInt(hour);
        }
    });

    const startHourStr = String(peakHour).padStart(2, '0');
    const endHourStr = String((peakHour + 3) % 24).padStart(2, '0');
    const productiveTime = `${startHourStr}:00 – ${endHourStr}:00`;

    // 5. Persona determination
    let persona = "The Catalyst";
    let personaDesc = "You are constantly building momentum. Each check-in is a vote for the person you want to become.";

    if (completionRate >= 85) {
        persona = "The Consistency Machine";
        personaDesc = "You don’t rely on motivation. You rely on discipline. Your progress compounds daily.";
    } else if (totalFocusDuration >= 120) {
        persona = "The Deep Worker";
        personaDesc = "You lock in and avoid distractions. Your focus blocks are paving the way to mastery.";
    } else if (peakHour >= 5 && peakHour < 9) {
        persona = "The Early Bird";
        personaDesc = "You win the morning, you win the day. Checking off habits before others wake up is your superpower.";
    } else if (peakHour >= 21 || peakHour < 4) {
        persona = "The Night Owl";
        personaDesc = "You thrive when the world goes quiet. Late-night sessions are where your best work happens.";
    }

    // Calculate top habits by focus duration (Top 3)
    const habitFocusMinutes = {};
    logs.forEach(log => {
        const id = log.habitId?._id?.toString();
        if (id && log.duration) {
            habitFocusMinutes[id] = (habitFocusMinutes[id] || 0) + log.duration;
        }
    });

    const topFocusHabits = Object.entries(habitFocusMinutes)
        .map(([id, mins]) => {
            const targetLog = logs.find(log => log.habitId?._id?.toString() === id);
            return {
                habitId: id,
                title: targetLog?.habitId?.title || 'Habit',
                totalMinutes: mins,
                totalHours: parseFloat((mins / 60).toFixed(1))
            };
        })
        .sort((a, b) => b.totalMinutes - a.totalMinutes)
        .slice(0, 3);

    const monthName = new Date(y, m).toLocaleString("en-US", { month: "long" });

    return res.status(200).json(new ApiResponse(200, {
        hasData: true,
        month: monthName,
        year: y,
        username: user.username,
        total: totalCompletions,
        totalFocusHours: parseFloat((totalFocusDuration / 60).toFixed(1)),
        topHabit,
        topFocusHabits,
        completionRate,
        productiveTime,
        persona,
        personaDesc
    }, "Monthly Wrapped generated successfully"));
});

const getFocusStats = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    // Retrieve all activity logs with focus duration for this user
    const logs = await ActivityLog.find({
        userId,
        duration: { $gt: 0 }
    }).populate("habitId", "title color category type").sort({ date: -1 });

    let totalFocusMinutes = 0;
    const habitMap = {};

    logs.forEach(log => {
        const mins = log.duration || 0;
        totalFocusMinutes += mins;

        if (log.habitId && log.habitId._id) {
            const hId = log.habitId._id.toString();
            if (!habitMap[hId]) {
                habitMap[hId] = {
                    habitId: hId,
                    title: log.habitId.title,
                    color: log.habitId.color || '#10b981',
                    category: log.habitId.category || 'General',
                    totalMinutes: 0,
                    totalHours: "0.0",
                    sessionsCount: 0
                };
            }
            habitMap[hId].totalMinutes += mins;
            habitMap[hId].totalHours = (habitMap[hId].totalMinutes / 60).toFixed(1);
            habitMap[hId].sessionsCount += 1;
        }
    });

    const totalFocusHours = (totalFocusMinutes / 60).toFixed(1);
    const habitStats = Object.values(habitMap).sort((a, b) => b.totalMinutes - a.totalMinutes);

    // Format recent sessions (last 15 sessions)
    const recentSessions = logs.slice(0, 15).map(log => ({
        _id: log._id,
        habitTitle: log.habitId ? log.habitId.title : 'Focus Session',
        habitColor: log.habitId ? (log.habitId.color || '#10b981') : '#10b981',
        durationMinutes: log.duration,
        durationHours: (log.duration / 60).toFixed(1),
        date: log.date,
        note: log.note || 'Focus Session'
    }));

    return res.status(200).json(new ApiResponse(200, {
        totalFocusMinutes,
        totalFocusHours,
        totalSessions: logs.length,
        habitStats,
        recentSessions
    }, "Focus stats retrieved successfully"));
});

export { getUserStats, createActivityLog, getActivitiesByDate, getMonthlyWrapped, getPublicWrapped, getFocusStats };