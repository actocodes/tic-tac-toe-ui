import type { ReactNode } from "react";
import type { Metadata } from "next";
import { QueryProvider } from "@/shared/components/query-provider";
import { TelemetryProvider } from "@/shared/components/telemetry-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "tic-tac-toe-ui",
  icons: {
    icon: [
      {
        url: "/brand/light-mode-icon-only.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/brand/dark-mode-icon-only.png",
        media: "(prefers-color-scheme: dark)",
      },
    ],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>
          <TelemetryProvider>{children}</TelemetryProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
