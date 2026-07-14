import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch, buildFormData, formatPts, CURRENCIES } from "../api";
import { useAuth } from "../context/AuthContext";
import { Avatar, Modal, FormField, Input, Select, Btn, FileUpload, EmptyState, Spinner } from "../components/UI";

const LIVE_PLATFORMS = ["","YouTube","Facebook","Instagram","Twitch","Custom URL"];

function CreateAuctionModal({ onClose, onCreated, editAuction }) {
  const editing = !!editAuction;
  const [form, setForm] = useState({
    name: editAuction?.name || "",
    date: editAuction?.date || "",
    time: editAuction?.time || "",
    venue: editAuction?.venue || "",
    pointsBalance: editAuction?.pointsBalance || "",
    minimumBid: editAuction?.minimumBid || "",
    bidIncrement: editAuction?.bidIncrement || "",
    playersPerTeam: editAuction?.playersPerTeam || "11",
    currency: editAuction?.currency || "LKR",
    timerSeconds: editAuction?.timerSeconds || "30",
    liveStreamPlatform: editAuction?.liveStreamPlatform || "",
    liveStreamUrl: editAuction?.liveStreamUrl || "",
  });
  const [logo, setLogo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function handleSubmit() {
    if (!form.name.trim()) { setErr("Auction name is required"); return; }
    if (Number(form.timerSeconds) < 10 || Number(form.timerSeconds) > 300) { setErr("Timer must be between 10 and 300 seconds"); return; }
    setLoading(true); setErr("");
    try {
      const fd = buildFormData(form, "logo", logo);
      const url = editing ? `/auctions/${editAuction.id}` : "/auctions";
      const method = editing ? "PUT" : "POST";
      const auction = await apiFetch(url, { method, body: fd });
      onCreated(auction);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  }

  return (
    <Modal title={editing ? "Edit Auction" : "Create New Auction"} onClose={onClose} width={600}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <div style={{ gridColumn: "1/-1" }}>
          <FormField label="Auction Name" required><Input placeholder="e.g. Club Premier League 2025" value={form.name} onChange={e => set("name", e.target.value)} /></FormField>
        </div>
        <div style={{ gridColumn: "1/-1" }}>
          <FormField label="Auction Logo"><FileUpload label="Upload logo / banner" onChange={e => setLogo(e.target.files[0])} /></FormField>
        </div>
        <FormField label="Date"><Input type="date" value={form.date} onChange={e => set("date", e.target.value)} /></FormField>
        <FormField label="Time"><Input type="time" value={form.time} onChange={e => set("time", e.target.value)} /></FormField>
        <div style={{ gridColumn: "1/-1" }}>
          <FormField label="Venue"><Input placeholder="e.g. Pallekele International Cricket Ground, Anuruddha Hotel " value={form.venue} onChange={e => set("venue", e.target.value)} /></FormField>
        </div>
        <FormField label="Currency">
          <Select value={form.currency} onChange={e => set("currency", e.target.value)}>
            {Object.values(CURRENCIES).map(c => <option key={c.code} value={c.code}>{c.symbol} {c.name}</option>)}
          </Select>
        </FormField>
        <FormField label="Auction Timer (seconds)" required><Input type="number" min={10} max={300} value={form.timerSeconds} onChange={e => set("timerSeconds", e.target.value)} /></FormField>
        <FormField label="Points Balance (per team)" required><Input placeholder="e.g. 5000000" type="number" value={form.pointsBalance} onChange={e => set("pointsBalance", e.target.value)} /></FormField>
        <FormField label="Minimum Bid" required><Input placeholder="e.g. 20000" type="number" value={form.minimumBid} onChange={e => set("minimumBid", e.target.value)} /></FormField>
        <FormField label="Bid Increase By" required><Input placeholder="e.g. 10000" type="number" value={form.bidIncrement} onChange={e => set("bidIncrement", e.target.value)} /></FormField>
        <FormField label="Players Per Team" required><Input placeholder="e.g. 11" type="number" value={form.playersPerTeam} onChange={e => set("playersPerTeam", e.target.value)} /></FormField>
        <FormField label="Live Stream Platform">
          <Select value={form.liveStreamPlatform} onChange={e => set("liveStreamPlatform", e.target.value)}>
            {LIVE_PLATFORMS.map(p => <option key={p} value={p}>{p || "-- None --"}</option>)}
          </Select>
        </FormField>
        {form.liveStreamPlatform && (
          <FormField label="Stream URL">
            <Input placeholder="https://youtube.com/live/..." value={form.liveStreamUrl} onChange={e => set("liveStreamUrl", e.target.value)} />
          </FormField>
        )}
      </div>
      {err && <div style={{ color: "#ef4444", fontSize: 13, marginTop: 8 }}>{err}</div>}
      <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn onClick={handleSubmit} disabled={loading}>{loading ? "Saving..." : editing ? "Save Changes" : "Create Auction"}</Btn>
      </div>
    </Modal>
  );
}

const platformIcons = { YouTube: "▶️", Facebook: "📘", Instagram: "📸", Twitch: "💜", "Custom URL": "🔗" };
const statusColor = { draft: "#94a3b8", live: "#22c55e", ended: "#f0b429" };


function AboutUsModal({ onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 20, width: "100%", maxWidth: 560, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 700, color: "#f1f5f9" }}>ℹ️ About Us</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#64748b", fontSize: 20, cursor: "pointer" }}>✕</button>
        </div>
        <div style={{ padding: 24 }}>
          {/* Hero */}
          <div style={{ background: "linear-gradient(135deg,rgba(240,180,41,0.12),rgba(230,81,0,0.08))", border: "1px solid rgba(240,180,41,0.2)", borderRadius: 16, padding: "28px 24px", marginBottom: 16, textAlign: "center" }}>
            <div style={{ fontSize: 44, marginBottom: 10 }}>🏏</div>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 24, fontWeight: 800, color: "#f0b429", marginBottom: 4 }}>Cricket Auction Platform</div>
            <div style={{ fontSize: 12, color: "#94a3b8", letterSpacing: "0.1em", textTransform: "uppercase" }}>Trust · Transparency · Innovation</div>
          </div>
          {/* Text */}
          <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 20, marginBottom: 16 }}>
            <p style={{ fontSize: 14, color: "#94a3b8", lineHeight: 1.8, marginBottom: 12 }}>
              Welcome to a refined auction experience, built on trust, transparency, and innovation.
            </p>
            <p style={{ fontSize: 14, color: "#94a3b8", lineHeight: 1.8, marginBottom: 12 }}>
              Founded by <span style={{ color: "#f0b429", fontWeight: 600 }}>Anuruddha</span>, our platform is designed to elevate the way people buy and sell through auctions. We combine simplicity with professionalism to create a seamless digital marketplace where every listing holds value and every bid carries opportunity.
            </p>
            <p style={{ fontSize: 14, color: "#94a3b8", lineHeight: 1.8 }}>
              Our focus is not just on transactions, but on building a reliable environment where users feel confident, secure, and engaged throughout the entire auction journey.
            </p>
          </div>
          {/* Contact */}
          <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 16, marginBottom: 16 }}>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 14, fontWeight: 700, color: "#f1f5f9", marginBottom: 12 }}>Contact</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
              <div style={{ width: 44, height: 44, borderRadius: "50%", background: "linear-gradient(135deg,#f0b429,#e65100)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 800, color: "#fff", flexShrink: 0 }}>AN</div>
              <div>
                <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 700, color: "#f1f5f9" }}>Anuruddha</div>
                <div style={{ fontSize: 11, color: "#64748b" }}>Founder</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: "10px 14px" }}>
              <span style={{ fontSize: 20 }}>📱</span>
              <div>
                <div style={{ fontSize: 10, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 1 }}>Mobile</div>
                <a href="tel:0766363401" style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 700, color: "#f0b429", textDecoration: "none" }}>076 636 3401</a>
              </div>
            </div>
          </div>
          {/* Values */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            {[
              { icon: "🛡️", title: "Trust", desc: "Reliability and integrity in every auction." },
              { icon: "🔍", title: "Transparency", desc: "Open bidding for every participant." },
              { icon: "⚡", title: "Innovation", desc: "Fast and effortless modern tools." },
            ].map(v => (
              <div key={v.title} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: 14, textAlign: "center" }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>{v.icon}</div>
                <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 13, fontWeight: 700, color: "#f1f5f9", marginBottom: 4 }}>{v.title}</div>
                <div style={{ fontSize: 11, color: "#64748b", lineHeight: 1.5 }}>{v.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editAuction, setEditAuction] = useState(null);
  const [showAbout, setShowAbout] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    apiFetch("/auctions").then(data => { setAuctions(data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  function handleSaved(auction) {
    setAuctions(prev => {
      const idx = prev.findIndex(a => a.id === auction.id);
      if (idx >= 0) { const n = [...prev]; n[idx] = auction; return n; }
      return [auction, ...prev];
    });
    setShowCreate(false); setEditAuction(null);
    if (!editAuction) navigate(`/auction/${auction.id}`);
  }

  async function deleteAuction(id, name, e) {
    e.stopPropagation();
    if (!window.confirm(`Delete "${name}"?`)) return;
    await apiFetch(`/auctions/${id}`, { method: "DELETE" });
    setAuctions(a => a.filter(x => x.id !== id));
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0a0c10" }}>
      {/* Header */}
      <div style={{ background: "#111318", borderBottom: "1px solid rgba(255,255,255,0.08)", padding: "0 2rem" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 26 }}>🏏</span>
            <div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 800, color: "#f0b429", lineHeight: 1.1 }}>Cricket Auction</div>
              <div style={{ fontSize: 10, color: "#64748b", letterSpacing: "0.1em", textTransform: "uppercase" }}>Platform</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <button onClick={() => setShowAbout(true)} style={{ background: "none", border: "1px solid rgba(255,255,255,0.12)", color: "#94a3b8", borderRadius: 8, padding: "7px 14px", fontFamily: "Barlow, sans-serif", fontSize: 13, fontWeight: 500, cursor: "pointer" }}>ℹ️ About</button>
            <Btn onClick={() => setShowCreate(true)}>+ Create Auction</Btn>
            <button onClick={() => navigate("/profile")} style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "6px 12px", cursor: "pointer", color: "#f1f5f9" }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg,#f0b429,#e65100)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Barlow Condensed, sans-serif", fontSize: 12, fontWeight: 800, color: "#fff" }}>
                {(user?.username || "U").slice(0, 2).toUpperCase()}
              </div>
              <span style={{ fontSize: 13, fontWeight: 500 }}>{user?.username}</span>
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem" }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 26, fontWeight: 800, color: "#f1f5f9", margin: 0 }}>My Auctions</h1>
          <p style={{ color: "#64748b", fontSize: 13, margin: "4px 0 0" }}>{auctions.length} auction{auctions.length !== 1 ? "s" : ""}</p>
        </div>

        {loading && <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}><Spinner /></div>}
        {!loading && auctions.length === 0 && <EmptyState icon="🏆" title="No auctions yet" desc='Click "Create Auction" to get started' />}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
          {auctions.map(a => (
            <div key={a.id} onClick={() => navigate(`/auction/${a.id}`)}
              style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 20, cursor: "pointer", transition: "border-color 0.2s, transform 0.15s" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.2)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; e.currentTarget.style.transform = ""; }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
                <Avatar src={a.logo} name={a.name} size={50} radius={10} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 17, fontWeight: 700, color: "#f1f5f9", marginBottom: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.name}</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      <div style={{ width: 6, height: 6, borderRadius: "50%", background: statusColor[a.status] || "#94a3b8" }} />
                      <span style={{ fontSize: 11, color: statusColor[a.status] || "#94a3b8", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{a.status}</span>
                    </div>
                    {a.liveStreamPlatform && <span style={{ fontSize: 11, color: "#64748b" }}>{platformIcons[a.liveStreamPlatform]} {a.liveStreamPlatform}</span>}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 3 }}>
                  <button onClick={e => { e.stopPropagation(); setEditAuction(a); }} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 15, padding: 4 }} title="Edit">✏️</button>
                  <button onClick={e => deleteAuction(a.id, a.name, e)} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 15, padding: 4 }} title="Delete">🗑</button>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 7 }}>
                {[
                  { label: "Teams", val: a.teams?.length || 0 },
                  { label: "Players", val: a.players?.length || 0 },
                  { label: "Per Team", val: formatPts(a.pointsBalance, a.currency) },
                ].map(s => (
                  <div key={s.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 7, padding: "7px 9px" }}>
                    <div style={{ fontSize: 9, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2 }}>{s.label}</div>
                    <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 15, fontWeight: 700, color: "#f1f5f9" }}>{s.val}</div>
                  </div>
                ))}
              </div>
              {(a.date || a.venue) && (
                <div style={{ marginTop: 10, fontSize: 11, color: "#64748b" }}>
                  {a.date && `📅 ${a.date}`}{a.time && ` ${a.time}`}{a.venue && ` · 📍 ${a.venue}`}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {showAbout && <AboutUsModal onClose={() => setShowAbout(false)} />}

      {(showCreate || editAuction) && (
        <CreateAuctionModal
          onClose={() => { setShowCreate(false); setEditAuction(null); }}
          onCreated={handleSaved}
          editAuction={editAuction}
        />
      )}
    </div>
  );
}
