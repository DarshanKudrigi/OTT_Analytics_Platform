import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ThemeProvider } from "@/components/ThemeContext";

export const metadata: Metadata = {
  title: "OTT Analytics Platform",
  description: "Advanced Multi-Streaming OTT Data Analytics Platform",
  keywords: [
    "OTT Analytics Platform",
    "Streaming Analytics",
    "Data Science",
    "EDA",
    "Netflix",
    "Amazon Prime Video",
    "JioHotstar",
    "FastAPI",
    "Next.js"
  ],
  authors: [{ name: "OTT Analytics Platform" }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="light" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#08090D] dark:text-slate-100 transition-colors duration-200 flex flex-col antialiased selection:bg-red-500 selection:text-white">
        <ThemeProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
