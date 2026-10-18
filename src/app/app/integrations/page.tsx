import type { Metadata } from "next";
import { IntegrationsPage } from "@/components/app/pages";

export const instant = false;

export const metadata: Metadata = { title: "Integrations" };

export default function Page() {
  return <IntegrationsPage />;
}
