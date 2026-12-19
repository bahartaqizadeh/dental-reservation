// پیامک با کاوه‌نگار. بدون KAVENEGAR_API_KEY هیچ چیزی ارسال نمی‌شود و فقط در کنسول چاپ می‌شود.
// سایت برای کار کردن به پیامک نیاز ندارد.
export const smsEnabled = () => !!process.env.KAVENEGAR_API_KEY;
export async function sendSms(phone, message) {
  const k = process.env.KAVENEGAR_API_KEY;
  if (!k) { console.log("[SMS:dev]", phone, message); return false; }
  try {
    const r = await fetch(`https://api.kavenegar.com/v1/${k}/sms/send.json`, {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ receptor: phone, message }),
    });
    return r.ok;
  } catch { return false; }
}
// اطلاع به مطب (اختیاری)
export const notifyClinic = (msg) => { const p = process.env.CLINIC_NOTIFY_PHONE; return p ? sendSms(p, msg) : Promise.resolve(false); };
