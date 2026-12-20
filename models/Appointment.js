import mongoose from "mongoose";
const S = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  specialty: { type: mongoose.Schema.Types.ObjectId, ref: "Specialty", required: true },
  start: { type: Date, required: true },
  end: { type: Date, required: true },
  status: { type: String, enum: ["pending", "confirmed", "rejected", "cancelled", "attended", "no_show"], default: "pending" },
  note: String,
  payment: {
    status: { type: String, enum: ["unpaid", "paid", "refund_due", "refunded"], default: "unpaid" },
    method: { type: String, enum: ["online", "cash"] },
    amount: Number, refId: String, paidAt: Date, authority: String,
  },
  reminderSent: { type: Boolean, default: false },
}, { timestamps: true });
// جلوگیری از رزرو همزمان یک ساعت (نوبت‌های فعال)
S.index({ start: 1 }, { unique: true, partialFilterExpression: { status: { $in: ["pending", "confirmed"] } }, name: "unique_active_slot" });
S.index({ patient: 1, start: -1 });
S.index({ "payment.authority": 1 }, { sparse: true });
S.index({ status: 1, start: 1 });
export default mongoose.models.Appointment || mongoose.model("Appointment", S);
