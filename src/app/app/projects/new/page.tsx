import type { Metadata } from "next";
import { NewProjectPage } from "@/components/app/pages";

export const instant = false;

export const metadata: Metadata = { title: "Add a staging app" };

export default function Page() {
  return <NewProjectPage />;
}
