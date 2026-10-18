import type { Metadata } from "next";
import { RunsPage } from "@/components/app/pages";

export const instant = false;

export const metadata: Metadata = { title: "Runs" };

export default function Page() {
  return <RunsPage />;
}
