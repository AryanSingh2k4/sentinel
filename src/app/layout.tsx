import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { ThemeProvider } from "@/components/theme-provider";
import { LiveAnnouncerProvider } from "@/components/LiveAnnouncer";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

const sentinelSerif = localFont({
  src: [
    {
      path: "../../public/fonts/brand-serif-roman.woff2",
      style: "normal",
    },
    {
      path: "../../public/fonts/brand-serif-italic.woff2",
      style: "italic",
    },
  ],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sentinel | Autonomous Pentesting & Code Remediation",
  description: "Autonomous AI-powered security pentesting and intelligent repository code remediation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html 
      lang="en" 
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${sentinelSerif.variable} h-full antialiased selection:bg-primary selection:text-primary-foreground`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground transition-colors duration-150">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <LiveAnnouncerProvider>
            <AppShell>{children}</AppShell>
          </LiveAnnouncerProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
