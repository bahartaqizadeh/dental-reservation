import "./globals.css";
import FX from "@/components/FX";
import Motion from "@/components/Motion";
import "./theme.css";
export const metadata = { title: "نوبت‌دهی آنلاین دندانپزشکی" };
export default function RootLayout({ children }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}<FX /><Motion /></body>
    </html>
  );
}
