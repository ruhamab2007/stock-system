import type { Metadata } from "next";
import "../public/red-wyvern-ui-kit/css/font.css";
import "../public/red-wyvern-ui-kit/css/coreui-theme.min.css";
import "../public/red-wyvern-ui-kit/css/kit.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "ระบบคลังวัสดุ",
  description: "จ่ายวัสดุตามใบขอเบิก",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
