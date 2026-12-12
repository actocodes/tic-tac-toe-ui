"use client";

import { useEffect, type ReactNode } from "react";
// @todo Install @actocodes/core-web from the configured private npm registry.
import { initWebTelemetry } from "@actocodes/core-web";

/** Initialize Faro telemetry once after the static page loads. */
export function TelemetryProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (["/play", "/account-recovery/change-password"].includes(window.location.pathname.replace(/\/+$/, ""))) return;
    initWebTelemetry({
      serviceName: "tic-tac-toe-ui",
      // @todo Provision Alloy Faro receiver and replace this public endpoint.
      endpoint: process.env.NEXT_PUBLIC_FARO_URL ?? "",
      enabled: process.env.NODE_ENV !== "development"
        && Boolean(process.env.NEXT_PUBLIC_FARO_URL),
    });
  }, []);

  return children;
}
