import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Playpen_Sans } from "next/font/google";
import { QueryProvider } from "@/shared/components/query-provider";
import { TelemetryProvider } from "@/shared/components/telemetry-provider";
import "./globals.css";

const playpenSans = Playpen_Sans({
  subsets: ["latin"],
  variable: "--font-sans-override",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tic-tac-toe",
  icons: {
    icon: { url: "/brand/tic-tac-toe.svg", type: "image/svg+xml" },
    apple: { url: "/brand/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${playpenSans.className} ${playpenSans.variable}`}>
      <body>
        <QueryProvider>
          <TelemetryProvider>{children}</TelemetryProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
