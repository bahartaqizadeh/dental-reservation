import mongoose from "mongoose";
const S = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 60 },   // مثلاً ایمپلنت، ارتودنسی
  description: { type: String, trim: true, maxlength: 300 },
  visitFee: { type: Number, default: 0, min: 0 },                         // تومان
  durationMin: { type: Number, default: 30, min: 5, max: 480 },
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
}, { timestamps: true });
export default mongoose.models.Specialty || mongoose.model("Specialty", S);
