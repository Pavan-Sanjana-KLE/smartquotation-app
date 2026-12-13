"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Search, LogOut, ChevronLeft, Settings } from "lucide-react";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [searchFocused, setSearchFocused] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    router.prefetch("/settings");
    router.prefetch("/quotation-types");
    router.prefetch("/login");
  }, [router]);

  // Don't show navbar on login page
  if (pathname === "/login") return null;

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
    } catch (e) {
      console.error("Logout failed", e);
      setLoggingOut(false);
    }
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        {/* Left: Back Button */}
        <div className="navbar-left">
          <button 
            onClick={() => router.back()} 
            style={{ 
              display: "flex", 
              alignItems: "center", 
              gap: "6px", 
              background: "transparent", 
              border: "none", 
              cursor: "pointer", 
              color: "var(--text-main)", 
              fontSize: "14px", 
              fontWeight: "600",
              padding: "8px 12px",
              borderRadius: "8px",
              transition: "background 0.2s"
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = "var(--bg-subtle)"}
            onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
          >
            <ChevronLeft size={16} />
            <span>Back</span>
          </button>
        </div>

        {/* Center: Empty spacer to maintain layout */}
        <div className="navbar-center"></div>

        {/* Right: Search, Account, Logout */}
        <div className="navbar-right" style={{ display: "flex", gap: "16px", alignItems: "center", justifyContent: "flex-end" }}>
          {pathname.startsWith("/quotations/klean-tech") ? (
            <button
              type="button"
              onClick={() => router.push(`${pathname}?manageProducts=true`)}
              style={{
                padding: "8px 16px",
                background: "linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "13px",
                boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                display: "flex",
                alignItems: "center",
                gap: "6px"
              }}
            >
              <span>+ Add Product</span>
            </button>
          ) : (
            <div className={`search-container ${searchFocused ? "focused" : ""}`} style={{ 
              position: "relative", 
              display: "flex", 
              alignItems: "center",
              background: "white",
              borderRadius: "10px",
              padding: "0 12px",
              border: "1px solid #e2e8f0",
              transition: "all 0.2s",
              width: searchFocused ? "240px" : "180px",
              boxShadow: "0 2px 4px rgba(0,0,0,0.05)"
            }}>
              <Search size={16} style={{ color: "#64748b" }} />
              <input 
                type="text" 
                placeholder="Search anything..." 
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  padding: "8px",
                  fontSize: "13px",
                  outline: "none",
                  width: "100%",
                  color: "#0F172A"
                }}
              />
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginLeft: "8px", paddingLeft: "16px", borderLeft: "1px solid var(--border-subtle)" }}>
            <button
              onClick={() => router.push("/settings")}
              className="logout-button"
              style={{ display: "flex", alignItems: "center", gap: "8px" }}
            >
              <Settings size={16} />
              <span>Password</span>
            </button>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="logout-button"
              style={{ display: "flex", alignItems: "center", gap: "8px", opacity: loggingOut ? 0.7 : 1 }}
            >
              <LogOut size={16} />
              <span>{loggingOut ? "Signing out…" : "Logout"}</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

