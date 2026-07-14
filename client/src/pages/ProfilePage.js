import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../api";

const fieldStyle = { width: "100%", background: "#0f1117", border: "1px solid rgba(255,255,255,0.12)", color: "#f1f5f9", padding: "9px 12px", borderRadius: 8, fontFamily: "Barlow, sans-serif", fontSize: 14, outline: "none", boxSizing: "border-box" };
const lblStyle = { display: "block", fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 5 };

function TabBtn({ active, onClick, children }) {
  return (
    <button onClick={onClick} style={{ flex: 1, padding: "9px", borderRadius: 8, border: "none", fontFamily: "Barlow, sans-serif", fontSize: 13, fontWeight: 500, cursor: "pointer", background: active ? "#fff" : "transparent", color: active ? "#000" : "#94a3b8", transition: "all 0.15s" }}>
      {children}
    </button>
  );
}

function AboutUs() {
  return (
    <div>
      {/* Hero */}
      <div style={{ background: "linear-gradient(135deg, rgba(240,180,41,0.12), rgba(230,81,0,0.08))", border: "1px solid rgba(240,180,41,0.2)", borderRadius: 20, padding: "36px 32px", marginBottom: 16, textAlign: "center" }}>
        <div style={{ fontSize: 52, marginBottom: 12 }}>🏏</div>
        <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 28, fontWeight: 800, color: "#f0b429", marginBottom: 6, letterSpacing: "0.02em" }}>
          Cricket Auction Platform
        </div>
        <div style={{ fontSize: 13, color: "#94a3b8", letterSpacing: "0.1em", textTransform: "uppercase" }}>
          Trust · Transparency · Innovation
        </div>
      </div>

      {/* Welcome text */}
      <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: 28, marginBottom: 16 }}>
        <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 700, color: "#f1f5f9", marginBottom: 14 }}>Welcome</div>
        <p style={{ fontSize: 15, color: "#94a3b8", lineHeight: 1.8, marginBottom: 16 }}>
          Welcome to a refined auction experience, built on trust, transparency, and innovation.
        </p>
        <p style={{ fontSize: 15, color: "#94a3b8", lineHeight: 1.8, marginBottom: 16 }}>
          Founded by <span style={{ color: "#f0b429", fontWeight: 600 }}>Anuruddha</span>, our platform is designed to elevate the way people buy and sell through auctions. We combine simplicity with professionalism to create a seamless digital marketplace where every listing holds value and every bid carries opportunity.
        </p>
        <p style={{ fontSize: 15, color: "#94a3b8", lineHeight: 1.8 }}>
          Our focus is not just on transactions, but on building a reliable environment where users feel confident, secure, and engaged throughout the entire auction journey.
        </p>
      </div>

      {/* Contact */}
      <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: 24, marginBottom: 16 }}>
        <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 700, color: "#f1f5f9", marginBottom: 16 }}>Contact</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 48, height: 48, borderRadius: "50%", background: "linear-gradient(135deg,#f0b429,#e65100)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 800, color: "#fff", flexShrink: 0 }}>
              AN
            </div>
            <div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 700, color: "#f1f5f9" }}>Anuruddha</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>Founder</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: "12px 16px" }}>
            <span style={{ fontSize: 22 }}>📱</span>
            <div>
              <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2 }}>Mobile</div>
              <a href="tel:0766363401" style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 700, color: "#f0b429", textDecoration: "none", letterSpacing: "0.04em" }}>
                076 636 3401
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Values */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
        {[
          { icon: "🛡️", title: "Trust", desc: "Every auction is built on a foundation of reliability and integrity." },
          { icon: "🔍", title: "Transparency", desc: "Clear processes and open bidding for every participant." },
          { icon: "⚡", title: "Innovation", desc: "Modern tools designed to make auctions fast and effortless." },
        ].map(v => (
          <div key={v.title} style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: 20 }}>
            <div style={{ fontSize: 28, marginBottom: 10 }}>{v.icon}</div>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 15, fontWeight: 700, color: "#f1f5f9", marginBottom: 6 }}>{v.title}</div>
            <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.6 }}>{v.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("profile");
  const [username, setUsername] = useState(user?.username || "");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSave(e) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const body = {};
      if (username !== user.username) body.username = username;
      if (password) body.password = password;
      if (Object.keys(body).length === 0) { setMsg({ type: "info", text: "No changes to save" }); setLoading(false); return; }
      const updated = await apiFetch("/auth/profile", { method: "PUT", body: JSON.stringify(body) });
      updateUser(updated);
      setMsg({ type: "success", text: "Profile updated!" });
      setPassword("");
    } catch (e) { setMsg({ type: "error", text: e.message }); }
    finally { setLoading(false); }
  }

  function handleLogout() { logout(); navigate("/login"); }

  return (
    <div style={{ minHeight: "100vh", background: "#0a0c10" }}>
      {/* Header */}
      <div style={{ background: "#111318", borderBottom: "1px solid rgba(255,255,255,0.08)", padding: "0 2rem" }}>
        <div style={{ maxWidth: 760, margin: "0 auto", height: 60, display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => navigate("/")} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 20 }}>←</button>
          <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 700, color: "#f1f5f9", flex: 1 }}>My Profile</span>
        </div>
      </div>

      <div style={{ maxWidth: 760, margin: "0 auto", padding: "2rem" }}>

        {/* Avatar card */}
        <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: 24, marginBottom: 16, display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 72, height: 72, borderRadius: "50%", background: "linear-gradient(135deg,#f0b429,#e65100)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Barlow Condensed, sans-serif", fontSize: 28, fontWeight: 800, color: "#fff", flexShrink: 0 }}>
            {(user?.username || "U").slice(0, 2).toUpperCase()}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 22, fontWeight: 800, color: "#f1f5f9" }}>{user?.username}</div>
            {user?.email && <div style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>📧 {user.email}</div>}
            {user?.phone && <div style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>📱 {user.phone}</div>}
          </div>
          <button onClick={handleLogout} style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", borderRadius: 10, padding: "7px 16px", fontFamily: "Barlow Condensed, sans-serif", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
            🚪 Logout
          </button>
        </div>

        {/* Tabs: Profile | About Us */}
        <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.05)", borderRadius: 12, padding: 4, marginBottom: 20 }}>
          <TabBtn active={tab === "profile"} onClick={() => setTab("profile")}>👤 Profile</TabBtn>
          <TabBtn active={tab === "about"} onClick={() => setTab("about")}>ℹ️ About Us</TabBtn>
        </div>

        {/* Profile Tab */}
        {tab === "profile" && (
          <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: 24 }}>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 700, color: "#f1f5f9", marginBottom: 18 }}>Edit Profile</div>
            {msg && (
              <div style={{ background: msg.type === "error" ? "rgba(239,68,68,0.12)" : "rgba(34,197,94,0.12)", border: `1px solid ${msg.type === "error" ? "rgba(239,68,68,0.3)" : "rgba(34,197,94,0.3)"}`, color: msg.type === "error" ? "#ef4444" : "#22c55e", borderRadius: 8, padding: "8px 12px", fontSize: 13, marginBottom: 14 }}>
                {msg.text}
              </div>
            )}
            <form onSubmit={handleSave}>
              <div style={{ marginBottom: 14 }}>
                <label style={lblStyle}>Username</label>
                <input style={fieldStyle} value={username} onChange={e => setUsername(e.target.value)} />
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={lblStyle}>Email</label>
                <input style={{ ...fieldStyle, opacity: 0.5, cursor: "not-allowed" }} value={user?.email || "—"} readOnly />
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={lblStyle}>Phone</label>
                <input style={{ ...fieldStyle, opacity: 0.5, cursor: "not-allowed" }} value={user?.phone || "—"} readOnly />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={lblStyle}>New Password (leave blank to keep current)</label>
                <input style={fieldStyle} type="password" placeholder="New password" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <button type="submit" disabled={loading} style={{ background: "#f0b429", color: "#000", border: "none", padding: "9px 24px", borderRadius: 8, fontFamily: "Barlow Condensed, sans-serif", fontSize: 15, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1 }}>
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </div>
        )}

        {/* About Us Tab */}
        {tab === "about" && <AboutUs />}

      </div>
    </div>
  );
}
