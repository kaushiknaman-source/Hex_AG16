import type { Metadata } from "next";
import { Work_Sans } from "next/font/google";
import "./globals.css";
import { SessionWrapper } from "@/components/session-wrapper";

const workSans = Work_Sans({ subsets: ["latin"], variable: "--font-work-sans" });

export const metadata: Metadata = {
  title: "HEXAGON_AG16 — Intelligent Workforce Automation Suite",
  description: "AI-powered employee lifecycle documentation and approval workflows for Hexagon Geosystems India.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={workSans.variable}>
      <body className="font-sans antialiased min-h-screen">
        <SessionWrapper>{children}</SessionWrapper>
      </body>
    </html>
  );
}
