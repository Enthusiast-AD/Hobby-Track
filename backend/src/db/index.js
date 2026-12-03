import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

let connectionPromise = null;

const connectDB = async () => {
    mongoose.set("strictQuery", true);

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (connectionPromise) {
        return connectionPromise;
    }

    const uri = process.env.MONGODB_URI;
    if (!uri) {
        throw new Error("MONGODB_URI environment variable is not configured");
    }

    connectionPromise = mongoose
        .connect(`${uri}/${DB_NAME}`, {
            serverSelectionTimeoutMS: 8000,
            maxPoolSize: 10,
        })
        .then((connectionInstance) => {
            console.log(`MongoDB connected: ${connectionInstance.connection.host}`);
            return connectionInstance.connection;
        })
        .catch((error) => {
            connectionPromise = null;
            console.error(`MongoDB connection error: ${error.message}`);
            throw error;
        });

    return connectionPromise;
};

export default connectDB;
