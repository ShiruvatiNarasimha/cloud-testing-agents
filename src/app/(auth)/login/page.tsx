import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout, LoginForm } from "@/components/app/auth";

export const metadata: Metadata = { title: "Log in · Feena" };

export default function LoginPage() {
  return (
    <AuthLayout>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
