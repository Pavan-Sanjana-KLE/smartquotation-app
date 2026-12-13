"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export function GoogleSignInButton({ onError }: { onError: (message: string) => void }) {
  const router = useRouter();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [clientId, setClientId] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    router.prefetch("/quotation-types");
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/auth/google/config")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled || !data.enabled || !data.clientId) return;
        setClientId(data.clientId);
        setEnabled(true);
      })
      .catch(() => {
        if (!cancelled) onError("Google sign-in is unavailable.");
      });

    return () => {
      cancelled = true;
    };
  }, [onError]);

  useEffect(() => {
    if (!enabled || !clientId) return;

    const render = () => {
      if (!window.google || !buttonRef.current) return;
      buttonRef.current.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          setPending(true);
          try {
            const loginRes = await fetch("/api/auth/google", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ credential: response.credential }),
            });
            const loginData = await loginRes.json();
            if (!loginRes.ok) {
              onError(loginData.error || "Google sign-in failed.");
              setPending(false);
              return;
            }
            router.replace("/quotation-types");
          } catch {
            onError("Google sign-in failed.");
            setPending(false);
          }
        },
      });
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size: "large",
        width: 320,
        text: "continue_with",
      });
    };

    if (window.google) {
      render();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", render);
      return () => existing.removeEventListener("load", render);
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = render;
    document.body.appendChild(script);
  }, [clientId, enabled, onError, router]);

  if (!enabled) return null;

  return (
    <div style={{ marginTop: 18 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
        <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
        <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>or</span>
        <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
      </div>
      <div ref={buttonRef} style={{ display: pending ? "none" : "flex", justifyContent: "center", minHeight: 44 }} />
      {pending ? (
        <div style={{ textAlign: "center", fontSize: 14, fontWeight: 600, color: "#0f172a" }}>Signing in…</div>
      ) : null}
    </div>
  );
}
