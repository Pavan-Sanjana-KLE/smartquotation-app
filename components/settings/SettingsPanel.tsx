"use client";

import { FormEvent, useEffect, useState, type CSSProperties } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export function SettingsPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const passwordRequired = searchParams.get("password") === "required";

  const [loading, setLoading] = useState(false);
  const [mustChangePassword, setMustChangePassword] = useState(passwordRequired);
  const [hasPassword, setHasPassword] = useState(true);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const meRes = await fetch("/api/auth/me");
        if (meRes.status === 401) {
          router.push("/login");
          return;
        }
        const meData = await meRes.json();
        if (!cancelled) {
          setMustChangePassword(Boolean(meData.mustChangePassword) || passwordRequired);
          setHasPassword(meData.hasPassword !== false);
        }
      } catch {
        if (!cancelled) setPasswordError("Could not load account details.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [passwordRequired, router]);

  const onChangePassword = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setChangingPassword(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordError(data.error || "Could not update password.");
      } else {
        setPasswordMessage("Password updated.");
        setMustChangePassword(false);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        router.replace("/quotation-types");
      }
    } catch {
      setPasswordError("Could not update password.");
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return <p style={{ padding: 32, color: "#475569" }}>Loading…</p>;
  }

  return (
    <div style={{ maxWidth: 560, margin: "0 auto", padding: "32px 20px 64px" }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", marginBottom: 8 }}>Password</h1>
      <p style={{ color: "#64748b", marginBottom: 24 }}>
        Company GSTIN, address, and terms stay as printed on the quotation and invoice templates.
      </p>

      {mustChangePassword && (
        <div
          style={{
            marginBottom: 24,
            padding: 16,
            borderRadius: 12,
            background: "#fff7ed",
            border: "1px solid #fdba74",
            color: "#9a3412",
            fontWeight: 600,
          }}
        >
          Change the temporary password before using the rest of the app.
        </div>
      )}

      <section
        style={{
          background: "white",
          border: "1px solid #e2e8f0",
          borderRadius: 16,
          padding: 24,
        }}
      >
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Change password</h2>
        {!hasPassword ? (
          <p style={{ color: "#64748b", margin: 0 }}>
            This account signs in with Google. A local password is not required.
          </p>
        ) : (
        <form onSubmit={onChangePassword} style={{ display: "grid", gap: 12 }}>
          <input
            type="password"
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            autoComplete="current-password"
            style={inputStyle}
          />
          <input
            type="password"
            placeholder="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            autoComplete="new-password"
            style={inputStyle}
          />
          <input
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
            style={inputStyle}
          />
          <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>
            Use at least 10 characters, including a letter and a number.
          </p>
          {passwordError && <p style={{ color: "#dc2626", margin: 0 }}>{passwordError}</p>}
          {passwordMessage && <p style={{ color: "#15803d", margin: 0 }}>{passwordMessage}</p>}
          <button type="submit" disabled={changingPassword} style={buttonStyle}>
            {changingPassword ? "Updating…" : "Update password"}
          </button>
        </form>
        )}
      </section>
    </div>
  );
}

const inputStyle: CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 10,
  border: "1px solid #e2e8f0",
  fontSize: 14,
};

const buttonStyle: CSSProperties = {
  justifySelf: "start",
  padding: "10px 16px",
  border: "none",
  borderRadius: 10,
  background: "#0f172a",
  color: "white",
  fontWeight: 700,
  cursor: "pointer",
};
