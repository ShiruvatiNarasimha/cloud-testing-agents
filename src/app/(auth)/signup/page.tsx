import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout, SignupForm } from "@/components/app/auth";

export const metadata: Metadata = { title: "Create your account · Feena" };

export default function SignupPage() {
  return (
    <AuthLayout>
      <Suspense>
        <SignupForm />
      </Suspense>
    </AuthLayout>
  );
}
