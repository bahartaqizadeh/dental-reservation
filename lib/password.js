import crypto from "node:crypto";
import bcrypt from "bcryptjs";
const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // بدون حروف/ارقام شبیه هم (O,0,I,1,L)
const pick = (n) => Array.from(crypto.randomBytes(n), (b) => A[b % A.length]).join("");
export const MIN_PASS = 8;
export const passError = (p) => (typeof p !== "string" || p.length < MIN_PASS ? `رمز عبور حداقل ${MIN_PASS} کاراکتر باشد` : p.length > 100 ? "رمز عبور خیلی طولانی است" : "");
// کد بازیابی: ۸ کاراکتر، نمایش به‌صورت XXXX-XXXX
export const newRecoveryCode = () => { const c = pick(8); return { plain: `${c.slice(0, 4)}-${c.slice(4)}`, hash: bcrypt.hashSync(c, 10) }; };
export const normCode = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
export const tempPassword = () => pick(8);
// برای جلوگیری از «زمان‌سنجی» وقتی کاربر وجود ندارد
export const DUMMY_HASH = bcrypt.hashSync("dummy-password", 10);
