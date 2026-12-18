import { Suspense } from "react";
import LoginClient from "./login-client";
import "./login.css";

export default function LoginPage() {
  const googleAuthEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

  return (
    <Suspense fallback={<div className="mx-auto max-w-sm px-4 py-20 text-center text-[var(--muted-2)]">Loading...</div>}>
      <LoginClient googleAuthEnabled={googleAuthEnabled} />
    </Suspense>
  );
}
