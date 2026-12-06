"use client";
/* eslint-disable @next/next/no-location-assign-relative-destination -- Full reload clears account-scoped client state after authentication changes. */
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { media } from "@/lib/catalog";
type Mode = "login" | "register" | "forgot" | "reset";
export function AuthForm({
  initial = "login",
  configured = false,
}: {
  initial?: Mode;
  configured?: boolean;
}) {
  const [mode, setMode] = useState<Mode>(initial),
    [message, setMessage] = useState(""),
    [error, setError] = useState(false),
    [busy, setBusy] = useState(false);
  const params = useSearchParams();
  return (
    <section className="auth-page">
      <div className="auth-visual">
        <Image
          src={media.monstera}
          fill
          sizes="50vw"
          alt="A little room for nature"
        />
        <div>
          <h2>
            Good things
            <br />
            are <em>growing.</em>
          </h2>
        </div>
      </div>
      <div className="auth-panel">
        <p className="eyebrow">YOUR LITTLE HERBIE CORNER</p>
        <h1>
          {mode === "register" ? (
            <>
              Put down <em>roots.</em>
            </>
          ) : mode === "forgot" ? (
            <>
              A fresh <em>start.</em>
            </>
          ) : mode === "reset" ? (
            <>
              Make a new <em>beginning.</em>
            </>
          ) : (
            <>
              Welcome <em>back.</em>
            </>
          )}
        </h1>
        <p>
          {mode === "register"
            ? "Create an account to save your favourite things and follow your growing journey."
            : mode === "forgot"
              ? "We’ll send a secure link to help you back in."
              : mode === "reset"
                ? "Choose a new password for your HERBIE account."
                : "Your growing journey is right where you left it."}
        </p>
        {!configured && (
          <div className="form-notice">
            Accounts are awaiting Supabase configuration. You can explore the
            shop and save a bag on this device.
          </div>
        )}
        {params.get("error") === "link" && (
          <div className="form-notice error">
            That link could not be verified. Please request a fresh one.
          </div>
        )}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setMessage("");
            const data = Object.fromEntries(new FormData(e.currentTarget));
            try {
              const r = await fetch(`/api/auth/${mode}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
              });
              const d = await r.json();
              setError(!r.ok);
              setMessage(d.message || d.error);
              if (r.ok && (mode === "login" || mode === "reset"))
                window.location.assign("/account");
            } catch {
              setError(true);
              setMessage("We could not connect. Please try again.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {mode === "register" && (
            <div className="form-field">
              <label htmlFor="auth-name">Your name</label>
              <input
                id="auth-name"
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
              />
            </div>
          )}
          {mode !== "reset" && (
            <div className="form-field">
              <label htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
              />
            </div>
          )}
          {mode !== "forgot" && (
            <div className="form-field">
              <label htmlFor="auth-password">
                {mode === "reset" ? "New password" : "Password"}
              </label>
              <input
                id="auth-password"
                name="password"
                type="password"
                minLength={12}
                maxLength={128}
                required
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
              />
              <span className="small muted">At least 12 characters.</span>
            </div>
          )}
          {message && (
            <div
              className={`form-notice ${error ? "error" : ""}`}
              role="status"
            >
              {message}
            </div>
          )}
          <button className="button wide" disabled={busy || !configured}>
            {busy
              ? "One little moment…"
              : mode === "register"
                ? "Create your account"
                : mode === "forgot"
                  ? "Send a reset link"
                  : mode === "reset"
                    ? "Save your new password"
                    : "Settle back in"}
          </button>
        </form>
        <div className="auth-links">
          {mode !== "login" ? (
            <button
              onClick={() => {
                setMode("login");
                setMessage("");
              }}
            >
              Already have roots here? Sign in
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  setMode("register");
                  setMessage("");
                }}
              >
                New to HERBIE? Create an account
              </button>
              <button
                onClick={() => {
                  setMode("forgot");
                  setMessage("");
                }}
              >
                Forgot password?
              </button>
            </>
          )}
        </div>
        <p className="small muted" style={{ marginTop: 25 }}>
          By continuing, you agree to our{" "}
          <Link className="text-link" href="/policies/terms">
            terms
          </Link>{" "}
          and{" "}
          <Link className="text-link" href="/policies/privacy">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
