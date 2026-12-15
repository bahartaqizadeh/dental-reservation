import mongoose from "mongoose";
const S = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  appointment: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment" },
  diagnosis: String,
  treatment: String,
  prescription: String,
  teeth: [String],                                 // شماره دندان‌ها
  images: [{ url: String, kind: { type: String, default: "radiograph" }, uploadedAt: { type: Date, default: Date.now } }],
}, { timestamps: true });
export default mongoose.models.MedicalRecord || mongoose.model("MedicalRecord", S);
