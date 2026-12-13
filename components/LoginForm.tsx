"use client";

import React, { useState } from "react";
import { LogIn } from "lucide-react";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";

export function LoginForm() {
  const [error, setError] = useState("");

  return (
    <div style={{ width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: "16px" }}>
        <div
          style={{
            width: "56px",
            height: "56px",
            borderRadius: "16px",
            background: "white",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
            border: "1px solid #e2e8f0",
          }}
        >
          <LogIn size={24} style={{ color: "#0f172a" }} />
        </div>
      </div>

      <h1 style={{ fontSize: "24px", fontWeight: "700", color: "#0f172a", textAlign: "center", marginBottom: "8px" }}>
        Sign in
      </h1>
      <p style={{ fontSize: "13px", color: "#64748b", textAlign: "center", marginBottom: "24px", lineHeight: "1.5" }}>
        Use your allowed Google account to enter SmartQuotation.
      </p>

      {error ? (
        <div
          style={{
            padding: "12px",
            background: "rgba(239, 68, 68, 0.1)",
            color: "#ef4444",
            borderRadius: "12px",
            fontSize: "14px",
            fontWeight: "500",
            border: "1px solid rgba(239, 68, 68, 0.2)",
            marginBottom: "16px",
          }}
        >
          {error}
        </div>
      ) : null}

      <GoogleSignInButton onError={setError} />
    </div>
  );
}
