import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <div className="container-shell flex justify-center py-16">
      <Suspense fallback={<div className="text-[var(--text-secondary)]">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
