import mongoose from "mongoose";
const S = new mongoose.Schema({
  title: { type: String, required: true },       // مثلاً ایمپلنت، ارتودنسی
  description: String,
  visitFee: { type: Number, default: 0 },         // تومان
  durationMin: { type: Number, default: 30 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
export default mongoose.models.Specialty || mongoose.model("Specialty", S);
