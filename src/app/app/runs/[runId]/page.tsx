import type { Metadata } from "next";
import { RunPage } from "@/components/app/pages";

export const instant = false;

export const metadata: Metadata = { title: "Run" };

export default function Page() {
  return <RunPage />;
}
