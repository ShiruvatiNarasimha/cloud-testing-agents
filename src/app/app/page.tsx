import type { Metadata } from "next";
import { OverviewPage } from "@/components/app/pages";

export const instant = false;

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return <OverviewPage />;
}
