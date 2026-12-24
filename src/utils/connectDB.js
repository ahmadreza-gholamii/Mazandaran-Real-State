import dns from "node:dns";
dns.setServers(["1.1.1.1", "1.0.0.1"]);

import mongoose from "mongoose";

const cached =
  globalThis.mongoose ||
  (globalThis.mongoose = {
    conn: null,
    promise: null,
  });

async function connectDB() {
  const MONGO_URL = process.env.MONGO_URL;

  if (!MONGO_URL) {
    throw new Error("MONGO_URL is not configured");
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGO_URL, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 10000,
      })
      .then((mongoose) => mongoose)
      .catch((error) => {
        cached.promise = null;
        throw error;
      });
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;

    console.error("MongoDB connection failed:", error);
    throw error;
  }
}

export default connectDB;
