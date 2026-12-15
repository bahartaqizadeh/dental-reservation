import mongoose from "mongoose";
const uri = process.env.MONGODB_URI;
let cached = global._mongoose || (global._mongoose = { conn: null, p: null });
export async function connectDB() {
  if (!uri) throw new Error("MONGODB_URI تنظیم نشده است");
  if (cached.conn) return cached.conn;
  cached.p ||= mongoose.connect(uri, { bufferCommands: false });
  cached.conn = await cached.p;
  return cached.conn;
}
