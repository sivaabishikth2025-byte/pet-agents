import type { Metadata } from "next";
import { Rajdhani, Nunito } from "next/font/google";
import "./globals.css";

const rajdhani = Rajdhani({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-rajdhani",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-nunito",
});

export const metadata: Metadata = {
  title: "Pet Agents — Command Center",
  description: "Emoji AI agents that wander, work, and get things done",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${rajdhani.variable} ${nunito.variable}`}>
      <body className={`${nunito.className} pa-body`}>{children}</body>
    </html>
  );
}
