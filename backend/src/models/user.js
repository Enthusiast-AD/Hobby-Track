import mongoose, { Schema } from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new Schema(
    {
        username: { type: String, unique: true, sparse: true, trim: true, lowercase: true },
        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
        },
        fullName: {
            type: String,
            required: true,
            trim: true,
            index: true,
        },
        avatar: { type: String },
        password: {
            type: String,
            required: [
                function () {
                    return !this.googleId;
                },
                "Password is required if not using Google Auth",
            ],
        },
        googleId: { type: String },
        currentMotive: { type: String, default: "" },
        isOnboardingComplete: { type: Boolean, default: false },
        tokenVersion: { type: Number, default: 0 },
        privacy: {
            hideHabitNamesOnShare: { type: Boolean, default: true },
            isPublicProfile: { type: Boolean, default: true },
            allowPublicWrapped: { type: Boolean, default: true },
        },
        streakFreeze: {
            frozenDates: { type: [String], default: [] },
            monthlyAllowance: { type: Number, default: 2 },
        },
        cliTokens: [
            {
                tokenId: { type: String, required: true },
                name: { type: String, default: "CLI Token" },
                prefix: { type: String, required: true },
                createdAt: { type: Date, default: Date.now },
                expiresAt: { type: Date, required: true },
                lastUsedAt: { type: Date, default: null },
            },
        ],
    },
    { timestamps: true }
);

userSchema.index({ googleId: 1 }, { sparse: true });

userSchema.pre("save", async function () {
    if (!this.isModified("password") || !this.password) return;
    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.isPasswordCorrect = async function (password) {
    if (!this.password || typeof password !== "string") return false;
    return await bcrypt.compare(password, this.password);
};

export const User = mongoose.model("User", userSchema);
