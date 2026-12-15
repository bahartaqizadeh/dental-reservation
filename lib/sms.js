// ارسال پیامک با کاوه‌نگار. بدون KAVENEGAR_API_KEY فقط در کنسول چاپ می‌شود.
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
