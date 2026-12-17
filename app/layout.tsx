import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "NICe – Ngoerah Information & Customer Service", template: "%s · NICe" },
  description: "Pencatatan kegiatan Divisi Hukum & Hubungan Masyarakat RSUP Prof. Ngoerah",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0e4a2b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body>{children}</body>
    </html>
  );
}
