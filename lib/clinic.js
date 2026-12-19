// اطلاعات مطب؛ از متغیرهای محیطی خوانده می‌شود تا نیازی به تغییر کد نباشد.
export const CLINIC = {
  name: process.env.NEXT_PUBLIC_CLINIC_NAME || "Dr. Name",
  doctor: process.env.NEXT_PUBLIC_DOCTOR_NAME || "دکتر [نام پزشک]",
  address: process.env.NEXT_PUBLIC_CLINIC_ADDRESS || "",
  phone: process.env.NEXT_PUBLIC_CLINIC_PHONE || "",
};
