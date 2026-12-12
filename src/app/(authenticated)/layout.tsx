import type { ReactNode } from "react";
import { AuthenticatedLayout } from "@/features/lobby";

export default function Layout({ children }: { children: ReactNode }) {
  return <AuthenticatedLayout>{children}</AuthenticatedLayout>;
}
