"use client";
import Link from "next/link";
import { useState } from "react";
import { Mail, Check } from "lucide-react";
export function Newsletter() {
  const [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="newsletter-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setStatus("");
        const email = new FormData(e.currentTarget).get("email");
        try {
          const r = await fetch("/api/newsletter", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });
          const d = await r.json();
          setStatus(d.message || d.error);
        } catch {
          setStatus("We could not connect. Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="email-field">
        <Mail size={19} />
        <input
          name="email"
          type="email"
          placeholder="Your email address"
          required
          aria-label="Email address"
          maxLength={254}
        />
        <button type="submit" disabled={busy}>
          {busy ? (
            "Joining…"
          ) : (
            <>
              Count me in <Check size={16} />
            </>
          )}
        </button>
      </div>
      <p className="small">
        Growing notes, thoughtfully sent. By subscribing, you agree to our{" "}
        <Link href="/policies/privacy">privacy policy</Link>. Unsubscribe
        anytime.
      </p>
      {status && (
        <p role="status" className="form-status">
          {status}
        </p>
      )}
    </form>
  );
}
