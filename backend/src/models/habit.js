import mongoose, {Schema} from "mongoose";
import { encrypt, decrypt } from "../utils/crypto.js";

const habitSchema = new Schema({
    userId: {type: Schema.Types.ObjectId, ref: 'User', required: true},
    title: {
        type: String,
        required: true,
        get: decrypt,
        set: encrypt
    },
    description: {type: String, default: ''},
    type: {type: String, enum: ['daily', 'todo'], default: 'daily'},
    isArchived: {type: Boolean, default: false},
    currentStreak: {type: Number, default: 0},
    maxStreak: {type: Number, default: 0},
    lastCompletedDate: {type: Date, default: null},
    category: {type: String, default: 'General'},
    color: {type: String, default: '#10b981'}
}, {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true }
});

export const Habit = mongoose.model('Habit', habitSchema);