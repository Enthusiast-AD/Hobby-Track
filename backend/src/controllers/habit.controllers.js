import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError} from '../utils/ApiError.js';
import {ApiResponse} from '../utils/ApiResponse.js';
import { Habit } from '../models/habit.js';
import { ActivityLog } from '../models/activityLog.js';

const createHabit = asyncHandler(async (req, res) => {
    const {title, description, type, category, color} = req.body;
    const userId = req.user._id;

    if (!title) {
        throw new ApiError(400, 'Title is required');
    }

    const newHabit = await Habit.create({
        userId,
        title,
        description,
        type,
        category: category || 'General',
        color: color || '#10b981'
    });

    return res.status(201).json(new ApiResponse(201,newHabit, 'Habit created successfully',));
});

const getHabits = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const { archived } = req.query;
    
    const isArchived = archived === 'true';
    
    const habits = await Habit.find({userId, isArchived}).sort({createdAt: -1});
    const logs = await ActivityLog.find({ userId });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const habitsWithStatus = habits.map((habit) => {
        let lastCompleted = habit.lastCompletedDate ? new Date(habit.lastCompletedDate) : null;
        if (lastCompleted) lastCompleted.setHours(0, 0, 0, 0);

        let isCompleted = false;
        if (habit.type === 'daily') {
             isCompleted = !!(lastCompleted && lastCompleted.getTime() === today.getTime());
        } else {
             // For todo, if it has a lastCompletedDate, it is done.
             isCompleted = !!habit.lastCompletedDate;
        }
        
        let displayStreak = 0;
        if (habit.type === 'daily') {
             if (lastCompleted && (lastCompleted.getTime() === today.getTime() || lastCompleted.getTime() === yesterday.getTime())) {
                displayStreak = habit.currentStreak;
            }
        }

        const habitLogs = logs.filter(log => log.habitId.toString() === habit._id.toString());
        const completionsCount = habitLogs.length;
        const totalFocusMinutes = habitLogs.reduce((acc, log) => acc + (log.duration || 0), 0);
        const focusHours = parseFloat((totalFocusMinutes / 60).toFixed(1));

        return {
            ...habit.toObject(),
            completedToday: isCompleted,
            currentStreak: displayStreak,
            completionsCount,
            totalFocusMinutes,
            focusHours
        };
    });

    return res.status(200).json(new ApiResponse(200, habitsWithStatus, 'Habits retrieved successfully'));
});

const toggleArchiveHabit = asyncHandler(async(req,res) => {
    const {habitId} = req.params;
    const userId = req.user._id;

    const habit = await Habit.findOne({ _id: habitId, userId });

    if(!habit) {
        throw new ApiError(404, 'Habit not found');
    }
    
    habit.isArchived = !habit.isArchived;
    await habit.save();

    return res.status(200).json(new ApiResponse(200,habit, habit.isArchived ? 'Habit archived successfully' : 'Habit unarchived successfully'));
})

const deleteHabit = asyncHandler(async (req, res) => {
    const { habitId } = req.params;
    const userId = req.user._id;

    const habit = await Habit.findOneAndDelete({ _id: habitId, userId });

    if (!habit) {
        throw new ApiError(404, 'Habit not found');
    }

    // Optional: Delete associated activity logs? 
    // Usually better to keep logs for history, but if the user deletes the habit, they might expect logs to go.
    // However, for a contribution graph, we might want to keep them. 
    // Given the user's request "archiving... not shown... delete them", delete implies permanent removal.
    // Let's delete the logs too to be clean.
    await ActivityLog.deleteMany({ habitId });

    return res.status(200).json(new ApiResponse(200, {}, 'Habit deleted successfully'));
});

export {createHabit, getHabits, toggleArchiveHabit, deleteHabit};