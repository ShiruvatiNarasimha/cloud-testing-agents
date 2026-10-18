import type { Metadata } from "next";
import { FindingPage } from "@/components/app/pages";

export const instant = false;

export const metadata: Metadata = { title: "Finding" };

export default function Page() {
  return <FindingPage />;
}
