import type { Metadata } from "next";
import { AuthLayout, Onboarding, OnboardingAside } from "@/components/app/auth";

export const metadata: Metadata = { title: "Set up your workspace · Feena" };

export default function OnboardingPage() {
  return (
    <AuthLayout aside={<OnboardingAside />}>
      <Onboarding />
    </AuthLayout>
  );
}
