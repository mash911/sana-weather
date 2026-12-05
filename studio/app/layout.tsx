import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "مولّد نشرة الطقس | سانا",
  description: "أداة داخلية لتحويل نشرة الطقس النصية إلى قالب سانا الجاهز للنشر.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
