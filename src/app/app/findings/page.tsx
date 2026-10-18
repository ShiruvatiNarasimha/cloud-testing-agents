import type { Metadata } from "next";
import { FindingsPage } from "@/components/app/pages";

export const instant = false;

export const metadata: Metadata = { title: "Findings" };

export default function Page() {
  return <FindingsPage />;
}
