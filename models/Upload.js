import mongoose from "mongoose";
// تصاویر پرونده (رادیوگرافی) داخل خود MongoDB ذخیره می‌شوند؛ نیازی به سرویس ذخیره‌ی فایل جدا نیست و خصوصی می‌ماند.
const S = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  record: { type: mongoose.Schema.Types.ObjectId, ref: "MedicalRecord", index: true },
  name: String, mime: String, size: Number,
  by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  data: { type: Buffer, required: true, select: false },
}, { timestamps: true });
export default mongoose.models.Upload || mongoose.model("Upload", S);
