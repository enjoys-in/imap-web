import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Google_Sans_Flex } from "next/font/google";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { SessionProvider } from "@/components/providers/SessionProvider";
import { CrossTabSyncProvider } from "@/components/providers/CrossTabSyncProvider";
import { ConfigProvider } from "@/components/providers/ConfigProvider";
import { getClientSafeConfig } from "@/config/env";
import { AppShell } from "@/components/layout/AppShell";
import { THEME_BOOTSTRAP_SCRIPT } from "@/lib/themes/themeBootstrap";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const googleSans = Google_Sans_Flex({ variable: "--font-google-sans", subsets: ["latin", "latin-ext"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AirSend - Modern Web Mail, Calendar & Productivity Client",
  description:
    "AirSend is a high-performance web mail, calendar, and productivity client with seamless IMAP/SMTP support.",
  applicationName: "AirSend - by Enjoys In",
  // AirSend's logo and favicon, as airsend.in publishes them (copies in public/ for the manifest and offline use).
  icons: {
    // icon.svg is airsend.in/logo.svg, white on a dark browser theme.
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "16x16 32x32" },
    ],
    shortcut: "/favicon.ico",
    apple: "/icons/icon-192.png",
  },
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const initialConfig = getClientSafeConfig();

  return (
    <html
      lang="en"
      className={`dark ${googleSans.variable} ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script src="/config.js" />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        <link rel="canonical" href="https://airsend.in" />
      </head>
      <body
        suppressHydrationWarning
        className="h-full overflow-hidden flex flex-col bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 transition-colors duration-150"
      >
        <ConfigProvider initialConfig={initialConfig}>
          <QueryProvider>
            <Suspense fallback={null}>
              <SessionProvider>
                <CrossTabSyncProvider>
                  <AppShell>{children}</AppShell>
                </CrossTabSyncProvider>
              </SessionProvider>
            </Suspense>
          </QueryProvider>
        </ConfigProvider>
      </body>
    </html>
  );
}
