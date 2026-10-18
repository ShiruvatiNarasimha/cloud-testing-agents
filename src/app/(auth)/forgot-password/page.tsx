import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout, ForgotForm } from "@/components/app/auth";

export const metadata: Metadata = { title: "Reset password · Feena" };

export default function ForgotPasswordPage() {
  return (
    <AuthLayout>
      <Suspense>
        <ForgotForm />
      </Suspense>
    </AuthLayout>
  );
}
