"use client";

import { useEffect } from "react";

export function LegacyRecovery() {
  useEffect(() => {
    window.location.replace(`/account-recovery/change-password${window.location.hash}`);
  }, []);

  return <p className="type-body p-6">Opening password recovery...</p>;
}
