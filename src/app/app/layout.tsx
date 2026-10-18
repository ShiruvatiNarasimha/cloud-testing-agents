import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell, ShellSkeleton } from "@/components/app/shell";

/* Workspace data lives in the browser, so the server only renders the shell
   skeleton. Nothing here can be validated for instant navigation. */
export const instant = false;

export const metadata: Metadata = {
  title: { template: "%s · Feena", default: "Feena" },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
