import mongoose from "mongoose";
const uri = process.env.MONGODB_URI;
const cached = global._mongoose || (global._mongoose = { conn: null, p: null });
export async function connectDB() {
  if (!uri) throw new Error("MONGODB_URI تنظیم نشده است");
  if (cached.conn) return cached.conn;
  cached.p ||= mongoose.connect(uri, { bufferCommands: false, serverSelectionTimeoutMS: 8000 });
  try { cached.conn = await cached.p; }
  catch (e) { cached.p = null; throw e; } // اتصال ناموفق نباید برای همیشه در cache بماند
  return cached.conn;
}
