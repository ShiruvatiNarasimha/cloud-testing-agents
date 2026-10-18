import type { Metadata } from "next";
import { TestsPage } from "@/components/app/pages";

export const instant = false;

export const metadata: Metadata = { title: "Regression tests" };

export default function Page() {
  return <TestsPage />;
}
