import type { Metadata } from "next";
import { AgentPage } from "@/components/app/pages";

export const instant = false;

export const metadata: Metadata = { title: "Agent session" };

export default function Page() {
  return <AgentPage />;
}
