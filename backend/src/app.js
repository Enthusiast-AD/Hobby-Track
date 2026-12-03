import dotenv from "dotenv";

dotenv.config({
    path: "./.env",
});

import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";
import connectDB from "./db/index.js";

import activityRoutes from "./routes/activity.routes.js";
import authRoutes from "./routes/auth.routes.js";
import habitRoutes from "./routes/habit.routes.js";
import userRoutes from "./routes/user.routes.js";

const app = express();

app.set("trust proxy", 1);

app.use(
    helmet({
        crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    })
);
app.use(compression());

const allowedOrigins = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

app.use(
    cors({
        origin(origin, callback) {
            if (!origin) {
                return callback(null, true);
            }
            if (allowedOrigins.includes("*")) {
                return callback(null, true);
            }
            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            if (
                process.env.NODE_ENV !== "production" &&
                /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
            ) {
                return callback(null, true);
            }
            return callback(null, false);
        },
        credentials: !allowedOrigins.includes("*"),
    })
);

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));

if (process.env.NODE_ENV !== "production") {
    app.use((req, _res, next) => {
        console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
        next();
    });
}

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many authentication attempts. Please try again shortly.",
    },
});

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Rate limit exceeded. Please slow down.",
    },
});

const ensureDBConnected = async (_req, res, next) => {
    try {
        await connectDB();
        next();
    } catch {
        res.status(503).json({
            success: false,
            message: "Database connection unavailable",
        });
    }
};

app.get("/api/v1/health", (_req, res) => {
    res.status(200).json({ success: true, status: "ok" });
});

app.use("/api/v1", apiLimiter, ensureDBConnected);
app.use("/api/v1/auth", authLimiter, authRoutes);
app.use("/api/v1/activity", activityRoutes);
app.use("/api/v1/habits", habitRoutes);
app.use("/api/v1/users", userRoutes);

app.use((err, _req, res, _next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal Server Error";

    if (err.name === "CastError") {
        statusCode = 400;
        message = "Invalid identifier format";
    } else if (err.code === 11000) {
        statusCode = 409;
        message = "Resource already exists";
    } else if (statusCode >= 500 && process.env.NODE_ENV === "production") {
        message = "Internal Server Error";
    }

    return res.status(statusCode).json({
        success: false,
        message,
        errors: err.errors || [],
    });
});

export { app };
