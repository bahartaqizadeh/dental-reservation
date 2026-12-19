import mongoose from "mongoose";
// نقش‌ها: patient | doctor | secretary | admin
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true },
  email: { type: String, lowercase: true, sparse: true },
  passwordHash: { type: String, required: true },
  recoveryHash: String,                       // هش کد بازیابی رمز (بدون نیاز به پیامک)
  role: { type: String, enum: ["patient", "doctor", "secretary", "admin"], default: "patient" },
  nationalId: String,
  birthDate: Date,
  gender: { type: String, enum: ["male", "female"] },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
export default mongoose.models.User || mongoose.model("User", UserSchema);
