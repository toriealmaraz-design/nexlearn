"use client";

import { useEffect, useState } from "react";
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";

type Mode = "sign-in" | "sign-up";
type Phase = "idle" | "out" | "in";

function MailIcon() {
  return <svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>;
}

function LockIcon() {
  return <svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>;
}

function EyeIcon({ hidden }: { hidden: boolean }) {
  return hidden ? <svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 3 21 21" /><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 4.2A10.8 10.8 0 0 1 12 4c5 0 8.5 4 9.5 6a12.7 12.7 0 0 1-3.1 3.6M6.2 6.2C3.9 7.8 2.7 10 2.5 10c1 2 4.5 6 9.5 6 .8 0 1.6-.1 2.3-.3" /></svg> : <svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></svg>;
}

function GoogleIcon() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>;
}

function getPasswordStrength(password: string) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  const labels = ["Add a password", "Weak", "Okay", "Strong", "Excellent"];
  return { score, label: labels[score] || labels[0] };
}

function makeStrongPassword() {
  const groups = [
    "abcdefghjkmnpqrstuvwxyz",
    "ABCDEFGHJKLMNPQRSTUVWXYZ",
    "23456789",
    "!@#$%^&*",
  ];
  const all = groups.join("");
  const values = new Uint32Array(32);

  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(values);
  } else {
    for (let index = 0; index < values.length; index += 1) {
      values[index] = Math.floor(Math.random() * 0x100000000);
    }
  }

  const chars = groups.map((group, index) => group[values[index] % group.length]);
  for (let index = chars.length; index < 16; index += 1) {
    chars.push(all[values[index] % all.length]);
  }
  for (let index = chars.length - 1; index > 0; index -= 1) {
    const swap = values[index + 16] % (index + 1);
    [chars[index], chars[swap]] = [chars[swap], chars[index]];
  }
  return chars.join("");
}

export default function LoginClient({ googleAuthEnabled }: { googleAuthEnabled: boolean }) {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/tracks";
  const [mode, setMode] = useState<Mode>("sign-in");
  const [pendingMode, setPendingMode] = useState<Mode | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [leaving, setLeaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tld-auth-email");
      if (saved) {
        setEmail(saved);
        setRemember(true);
      }
    } catch {
      /* Storage may be unavailable. */
    }
  }, []);

  useEffect(() => {
    if (phase !== "out" || !pendingMode) return;
    const timer = window.setTimeout(() => {
      setMode(pendingMode);
      setPendingMode(null);
      setPhase("in");
      setError("");
      setStatus("");
      setAttempted(false);
      setPassword("");
      setShowPassword(false);
      setCapsLock(false);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [phase, pendingMode]);

  useEffect(() => {
    if (phase !== "in") return;
    const timer = window.setTimeout(() => setPhase("idle"), 380);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(""), 2600);
    return () => window.clearTimeout(timer);
  }, [status]);

  const strength = getPasswordStrength(password);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const passwordValid = mode === "sign-up" ? password.length >= 8 : password.length > 0;
  const passwordDescribedBy = [
    attempted && !passwordValid ? "auth-password-error" : null,
    capsLock ? "auth-caps-note" : null,
    mode === "sign-up" ? "auth-strength" : null,
  ].filter(Boolean).join(" ") || undefined;

  const passwordRequirements = [
    { label: "8+ characters", ok: password.length >= 8 },
    { label: "Upper and lowercase", ok: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { label: "A number", ok: /\d/.test(password) },
    { label: "A symbol", ok: /[^A-Za-z0-9]/.test(password) },
  ];

  function changeMode(next: Mode) {
    if (next === mode || phase !== "idle" || leaving) return;
    setPendingMode(next);
    setPhase("out");
  }

  function morphTo(destination: string) {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => window.location.assign(destination), 420);
  }

  function handleExitLink(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    morphTo(event.currentTarget.href);
  }

  function handleCapsLock(event: ReactKeyboardEvent<HTMLInputElement>) {
    setCapsLock(event.getModifierState("CapsLock"));
  }

  function generatePassword() {
    const generated = makeStrongPassword();
    setPassword(generated);
    setShowPassword(true);
    setError("");
    setAttempted(false);
    setStatus("Strong password generated");

    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(generated)
        .then(() => setStatus("Strong password generated and copied"))
        .catch(() => setStatus("Strong password generated"));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const native = event.nativeEvent as KeyboardEvent;
    if (native.isComposing || native.keyCode === 229) return;

    setAttempted(true);
    setError("");
    if (!emailValid || !passwordValid) {
      setError(mode === "sign-up" ? "Use a valid email and a password of at least 8 characters." : "Enter a valid email and password.");
      return;
    }

    setSubmitting(true);
    try {
      if (remember) localStorage.setItem("tld-auth-email", email);
      else localStorage.removeItem("tld-auth-email");

      if (mode === "sign-up") {
        const response = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (!response.ok) {
          const result = await response.json().catch(() => null);
          throw new Error(result?.error || "Unable to create your account.");
        }
      }

      const result = await signIn("credentials", { email, password, callbackUrl, redirect: false });
      if (result?.error) throw new Error("Invalid email or password.");
      morphTo(result?.url || callbackUrl);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to sign in right now.");
      setSubmitting(false);
    }
  }

  function handleGoogle() {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => void signIn("google", { callbackUrl }), 320);
  }

  const cardClasses = [
    "auth-card",
    leaving && "is-leaving",
    phase === "out" && "is-morphing-out",
    phase === "in" && "is-morphing-in",
    error && phase === "idle" && !leaving && "has-error",
  ].filter(Boolean).join(" ");

  return (
    <main className="auth-shell flex min-h-[calc(100vh-80px)] items-center justify-center px-4 py-10">
      <section className={cardClasses} aria-labelledby="auth-title">
        <div className="auth-eyebrow">NexLearn access</div>
        <h1 id="auth-title" className="auth-title">{mode === "sign-in" ? "Welcome back" : "Create your account"}</h1>
        <p className="auth-subtitle">{mode === "sign-in" ? "Sign in to keep everything in sync" : "Start learning with NexLearn"}</p>

        <div className="auth-perks" aria-label="What signing in unlocks">
          <span className="auth-perk">Saved progress</span>
          <span className="auth-perk">Bookmarks</span>
          <span className="auth-perk">Lesson notes</span>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Account mode">
          {(["sign-in", "sign-up"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              aria-controls="auth-form"
              onClick={() => changeMode(value)}
              className="auth-mode-button"
            >
              {value === "sign-in" ? "Sign In" : "Sign Up"}
            </button>
          ))}
        </div>

        {googleAuthEnabled && (
          <>
            <button type="button" onClick={handleGoogle} className="auth-google"><GoogleIcon />Continue with Google</button>
            <div className="auth-divider" aria-hidden="true">OR</div>
          </>
        )}

        <form id="auth-form" onSubmit={handleSubmit} noValidate className="auth-form" aria-busy={submitting}>
          <div className="auth-field">
            <label className="block">
              <span className="sr-only">Email address</span>
              <span className="auth-input-icon"><MailIcon /></span>
              <input
                type="email"
                name="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Email address"
                value={email}
                onChange={(event) => { setEmail(event.target.value); setError(""); }}
                aria-invalid={attempted && !emailValid}
                aria-describedby={attempted && !emailValid ? "auth-email-error" : undefined}
                className="auth-input"
              />
            </label>
            {attempted && !emailValid && <p id="auth-email-error" className="auth-field-error">Enter a valid email address.</p>}
          </div>

          <div className="auth-field">
            <label className="block">
              <span className="sr-only">Password</span>
              <span className="auth-input-icon"><LockIcon /></span>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Password"
                value={password}
                onChange={(event) => { setPassword(event.target.value); setError(""); }}
                onKeyDown={handleCapsLock}
                onKeyUp={handleCapsLock}
                onBlur={() => setCapsLock(false)}
                aria-invalid={attempted && !passwordValid}
                aria-describedby={passwordDescribedBy}
                className="auth-input"
                required
              />
              <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)} className="auth-input-toggle"><EyeIcon hidden={showPassword} /></button>
            </label>
            {attempted && !passwordValid && <p id="auth-password-error" className="auth-field-error">{mode === "sign-up" ? "Use at least 8 characters." : "Enter your password."}</p>}
            {capsLock && <p id="auth-caps-note" className="auth-caps" role="status">Caps Lock is on</p>}
          </div>

          {mode === "sign-up" && (
            <div id="auth-strength" className="auth-strength" data-score={strength.score} aria-live="polite">
              <div className="auth-strength-head">
                <span>Password strength</span>
                <span className="auth-strength-label">{strength.label}</span>
              </div>
              <div className="auth-strength-track" aria-hidden="true">
                {[0, 1, 2, 3].map((index) => (
                  <span key={index} className={index < strength.score ? "is-filled" : undefined} />
                ))}
              </div>
              <ul className="auth-strength-list">
                {passwordRequirements.map((requirement) => (
                  <li key={requirement.label} className={requirement.ok ? "is-ok" : undefined}>
                    {requirement.ok ? "✓" : "○"} {requirement.label}
                  </li>
                ))}
              </ul>
              <button type="button" onClick={generatePassword} className="auth-generate">Generate a strong password</button>
            </div>
          )}

          {error && <p role="alert" className="auth-error">{error}</p>}

          {mode === "sign-in" && (
            <div className="auth-row">
              <label className="auth-remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                />
                Remember my email
              </label>
              <a href="mailto:support@nexlearn.com?subject=Sign-in%20help" className="auth-link">Forgot password?</a>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || leaving}
            className="auth-submit"
          >
            {submitting && <span className="auth-spinner" aria-hidden="true" />}
            {submitting ? (mode === "sign-in" ? "Signing in…" : "Creating account…") : (mode === "sign-in" ? "Sign In" : "Create Account")}
          </button>
        </form>

        <p className="auth-note">Browse freely. Sign in only to save progress.</p>
        <a href="/" onClick={handleExitLink} className="auth-back">Back to main site</a>
        <a href="/tracks" onClick={handleExitLink} className="auth-browse">Browse tracks without signing in</a>
      </section>

      {status && <p className="auth-status" role="status" aria-live="polite">{status}</p>}
    </main>
  );
}
