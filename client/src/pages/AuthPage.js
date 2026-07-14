import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import { useAuth } from "../context/AuthContext";

const field = { width: "100%", background: "#0f1117", border: "1px solid rgba(255,255,255,0.12)", color: "#f1f5f9", padding: "10px 14px", borderRadius: 10, fontFamily: "Barlow, sans-serif", fontSize: 14, outline: "none", boxSizing: "border-box", marginBottom: 12 };
const btn = (color = "#f0b429") => ({ width: "100%", background: color, color: color === "#f0b429" ? "#000" : "#fff", border: "none", padding: "11px", borderRadius: 10, fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 700, cursor: "pointer", letterSpacing: "0.05em", marginTop: 4 });

export default function AuthPage() {
  const [mode, setMode] = useState("login"); // login | register | forgot
  const [form, setForm] = useState({ identifier: "", email: "", phone: "", username: "", password: "", newPassword: "", confirm: "" });
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function handleSubmit(e) {
    e.preventDefault();
    setErr(""); setMsg("");
    setLoading(true);
    try {
      if (mode === "login") {
        const { token, user } = await apiFetch("/auth/login", { method: "POST", body: JSON.stringify({ identifier: form.identifier, password: form.password }) });
        login(token, user); navigate("/");
      } else if (mode === "register") {
        if (form.password !== form.confirm) { setErr("Passwords do not match"); setLoading(false); return; }
        if (form.password.length < 6) { setErr("Password must be at least 6 characters"); setLoading(false); return; }
        const body = { username: form.username, password: form.password };
        if (form.email) body.email = form.email;
        if (form.phone) body.phone = form.phone;
        const { token, user } = await apiFetch("/auth/register", { method: "POST", body: JSON.stringify(body) });
        login(token, user); navigate("/");
      } else {
        await apiFetch("/auth/forgot-password", { method: "POST", body: JSON.stringify({ identifier: form.identifier, newPassword: form.newPassword }) });
        setMsg("Password updated successfully! Please login."); setMode("login");
      }
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0a0c10", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 420 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>🏏</div>
          <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 28, fontWeight: 800, color: "#f0b429" }}>Cricket Auction</div>
          <div style={{ fontSize: 12, color: "#64748b", letterSpacing: "0.1em", textTransform: "uppercase" }}>Platform</div>
        </div>

        <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: "28px 28px 24px" }}>
          {/* Tabs */}
          {mode !== "forgot" && (
            <div style={{ display: "flex", gap: 6, marginBottom: 24, background: "rgba(255,255,255,0.05)", borderRadius: 10, padding: 4 }}>
              {["login","register"].map(m => (
                <button key={m} onClick={() => { setMode(m); setErr(""); setMsg(""); }}
                  style={{ flex: 1, padding: "8px", borderRadius: 8, border: "none", fontFamily: "Barlow, sans-serif", fontSize: 13, fontWeight: 500, cursor: "pointer", background: mode === m ? "#fff" : "transparent", color: mode === m ? "#000" : "#94a3b8", transition: "all 0.15s" }}>
                  {m === "login" ? "Sign In" : "Register"}
                </button>
              ))}
            </div>
          )}

          {mode === "forgot" && (
            <div style={{ marginBottom: 20 }}>
              <button onClick={() => setMode("login")} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 13, padding: 0 }}>← Back to Sign In</button>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 700, color: "#f1f5f9", marginTop: 8 }}>Reset Password</div>
            </div>
          )}

          {err && <div style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", borderRadius: 8, padding: "9px 12px", fontSize: 13, marginBottom: 14 }}>{err}</div>}
          {msg && <div style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.3)", color: "#22c55e", borderRadius: 8, padding: "9px 12px", fontSize: 13, marginBottom: 14 }}>{msg}</div>}

          <form onSubmit={handleSubmit}>
            {mode === "login" && (
              <>
                <label style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>Email / Phone / Username</label>
                <input style={field} placeholder="Enter email, phone or username" value={form.identifier} onChange={e => set("identifier", e.target.value)} required />
                <label style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>Password</label>
                <input style={field} type="password" placeholder="Your password" value={form.password} onChange={e => set("password", e.target.value)} required />
                <div style={{ textAlign: "right", marginBottom: 16 }}>
                  <button type="button" onClick={() => { setMode("forgot"); setErr(""); }} style={{ background: "none", border: "none", color: "#3b82f6", cursor: "pointer", fontSize: 12 }}>Forgot password?</button>
                </div>
                <button type="submit" style={btn()} disabled={loading}>{loading ? "Signing in..." : "Sign In"}</button>
              </>
            )}

            {mode === "register" && (
              <>
                <label style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>Username *</label>
                <input style={field} placeholder="Choose a username" value={form.username} onChange={e => set("username", e.target.value)} required />
                <label style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>Email</label>
                <input style={field} type="email" placeholder="your@email.com" value={form.email} onChange={e => set("email", e.target.value)} />
                <label style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>Phone</label>
                <input style={field} placeholder="+91 XXXXXXXXXX" value={form.phone} onChange={e => set("phone", e.target.value)} />
                <div style={{ fontSize: 11, color: "#64748b", marginTop: -8, marginBottom: 10 }}>At least one of email or phone is required</div>
                <label style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>Password *</label>
                <input style={field} type="password" placeholder="Min 6 characters" value={form.password} onChange={e => set("password", e.target.value)} required />
                <label style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>Confirm Password *</label>
                <input style={field} type="password" placeholder="Repeat password" value={form.confirm} onChange={e => set("confirm", e.target.value)} required />
                <button type="submit" style={btn()} disabled={loading}>{loading ? "Creating account..." : "Create Account"}</button>
              </>
            )}

            {mode === "forgot" && (
              <>
                <label style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>Registered Email or Phone</label>
                <input style={field} placeholder="Email or phone number" value={form.identifier} onChange={e => set("identifier", e.target.value)} required />
                <label style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>New Password</label>
                <input style={field} type="password" placeholder="New password" value={form.newPassword} onChange={e => set("newPassword", e.target.value)} required />
                <button type="submit" style={btn("#3b82f6")} disabled={loading}>{loading ? "Updating..." : "Reset Password"}</button>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
