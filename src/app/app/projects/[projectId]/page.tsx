import type { Metadata } from "next";
import { ProjectPage } from "@/components/app/pages";

export const instant = false;

export const metadata: Metadata = { title: "Project" };

export default function Page() {
  return <ProjectPage />;
}
