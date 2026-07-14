import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { apiFetch, imgUrl, formatPts } from "../api";
import { useAuth } from "../context/AuthContext";
import { Avatar, Btn, Spinner } from "../components/UI";

const catColor = {
  "Batter":"#2196F3","Bowler":"#4CAF50","All-Rounder":"#FF9800",
  "Wicket-Keeper":"#9C27B0","Fast Bowler":"#e63946","Spin Bowler":"#00BCD4",
  "Opening Batter":"#1565C0","Middle Order":"#0288d1","Finisher":"#F06292"
};

const DEFAULT_CATEGORY_ORDER = ["Batter","Bowler","All-Rounder","Wicket-Keeper","Fast Bowler","Spin Bowler","Opening Batter","Middle Order","Finisher"];

// Module-level fmt — takes currency as second argument
function fmt(amount, currency = "INR") { return formatPts(amount, currency); }

// ── Timer Ring ─────────────────────────────────────────────────────────────────
function TimerRing({ seconds, max = 30 }) {
  const r = 44; const circ = 2 * Math.PI * r;
  const pct = Math.max(0, seconds / max);
  const color = seconds <= 5 ? "#ef4444" : seconds <= 10 ? "#f59e0b" : "#22c55e";
  return (
    <svg width="110" height="110" viewBox="0 0 110 110">
      <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
      <circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="7"
        strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)}
        strokeLinecap="round" transform="rotate(-90 55 55)"
        style={{ transition: "stroke-dashoffset 0.9s linear, stroke 0.3s" }} />
      <text x="55" y="55" textAnchor="middle" dominantBaseline="central"
        fill={color} fontSize="26" fontWeight="800" fontFamily="'Barlow Condensed',sans-serif">{seconds}</text>
      <text x="55" y="72" textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize="9" fontFamily="'Barlow',sans-serif">SEC</text>
    </svg>
  );
}

// ── Rolling / Slot Machine Card ────────────────────────────────────────────────
function RollingCard({ player, locked, currency = "INR" }) {
  const cc = catColor[player?.category] || "#607D8B";
  if (!player) return null;
  return (
    <div style={{
      background: "#111318",
      border: `2px solid ${locked ? cc : "rgba(255,255,255,0.15)"}`,
      borderRadius: 20,
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "20px 20px 16px",
      transition: "border-color 0.15s",
      animation: locked ? "lockIn 0.3s ease" : "rollFlash 0.12s ease",
    }}>
      <div style={{ position: "relative", marginBottom: 12 }}>
        {player.photo ? (
          <img src={imgUrl(player.photo)} alt={player.name}
            style={{ width: 120, height: 120, borderRadius: 12, objectFit: "cover", border: `3px solid ${cc}` }} />
        ) : (
          <div style={{ width: 120, height: 120, borderRadius: 12, background: cc + "33", border: `3px solid ${cc}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Barlow Condensed, sans-serif", fontSize: 40, fontWeight: 800, color: cc }}>
            {player.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
          </div>
        )}
        <div style={{ position: "absolute", top: -8, right: -8, background: cc, color: "#fff", borderRadius: 20, padding: "2px 8px", fontSize: 10, fontWeight: 700, whiteSpace: "nowrap" }}>{player.category}</div>
      </div>
      <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 800, color: locked ? "#f1f5f9" : "#94a3b8", textAlign: "center", marginBottom: 6, transition: "color 0.15s" }}>{player.name}</div>
      {locked && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
          {player.age && <span style={{ background: "rgba(255,255,255,0.06)", color: "#94a3b8", borderRadius: 6, padding: "2px 8px", fontSize: 11 }}>Age {player.age}</span>}
          <span style={{ background: cc + "22", color: cc, borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 600 }}>{fmt(player.baseValue, currency)}</span>
        </div>
      )}
    </div>
  );
}

// ── Player Spotlight (during live bidding) ─────────────────────────────────────
function PlayerSpotlight({ player, currentBid, currentBidTeam, bidHistory, currency = "INR" }) {
  if (!player) return null;
  const cc = catColor[player.category] || "#607D8B";
  return (
    <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, overflow: "hidden" }}>
      <div style={{ height: 5, background: cc }} />
      <div style={{ padding: "18px 18px 14px", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ position: "relative", marginBottom: 12 }}>
          {player.photo ? (
            <img src={imgUrl(player.photo)} alt={player.name}
              style={{ width: 120, height: 120, borderRadius: 12, objectFit: "cover", border: `3px solid ${cc}` }} />
          ) : (
            <div style={{ width: 120, height: 120, borderRadius: 12, background: cc + "33", border: `3px solid ${cc}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Barlow Condensed, sans-serif", fontSize: 40, fontWeight: 800, color: cc }}>
              {player.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
            </div>
          )}
          <div style={{ position: "absolute", top: -7, right: -7, background: cc, color: "#fff", borderRadius: 20, padding: "2px 8px", fontSize: 10, fontWeight: 700, whiteSpace: "nowrap" }}>{player.category}</div>
        </div>
        <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 22, fontWeight: 800, color: "#f1f5f9", textAlign: "center", marginBottom: 6 }}>{player.name}</div>
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap", justifyContent: "center", marginBottom: 10 }}>
          {player.age && <span style={{ background: "rgba(255,255,255,0.06)", color: "#94a3b8", borderRadius: 6, padding: "2px 8px", fontSize: 10 }}>Age {player.age}</span>}
          {player.jerseySize && <span style={{ background: "rgba(255,255,255,0.06)", color: "#94a3b8", borderRadius: 6, padding: "2px 8px", fontSize: 10 }}>Jersey {player.jerseySize}</span>}
          {player.mobile && <span style={{ background: "rgba(255,255,255,0.06)", color: "#94a3b8", borderRadius: 6, padding: "2px 8px", fontSize: 10 }}>📱 {player.mobile}</span>}
        </div>
        {player.skills && (
          <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: 8, padding: "7px 10px", marginBottom: 10, width: "100%", fontSize: 11, color: "#94a3b8", lineHeight: 1.5, textAlign: "center" }}>{player.skills}</div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, width: "100%", marginBottom: 10 }}>
          <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: 8, padding: "9px", textAlign: "center" }}>
            <div style={{ fontSize: 8, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3 }}>Base Value</div>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 17, fontWeight: 700, color: "#94a3b8" }}>{fmt(player.baseValue, currency)}</div>
          </div>
          <div style={{ background: "rgba(240,180,41,0.1)", border: "1px solid rgba(240,180,41,0.25)", borderRadius: 8, padding: "9px", textAlign: "center" }}>
            <div style={{ fontSize: 8, color: "#f0b429", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3 }}>Current Bid</div>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 17, fontWeight: 800, color: "#f0b429" }}>{fmt(currentBid, currency)}</div>
          </div>
        </div>
        {currentBidTeam ? (
          <div style={{ width: "100%", background: currentBidTeam.color + "22", border: `1px solid ${currentBidTeam.color}55`, borderRadius: 8, padding: "7px 10px", display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: currentBidTeam.color, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 8, color: "#64748b", textTransform: "uppercase" }}>Leading</div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 13, fontWeight: 700, color: currentBidTeam.color }}>{currentBidTeam.name}</div>
            </div>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 15, fontWeight: 800, color: currentBidTeam.color }}>{fmt(currentBid, currency)}</div>
          </div>
        ) : (
          <div style={{ width: "100%", background: "rgba(255,255,255,0.03)", borderRadius: 8, padding: "7px 10px", textAlign: "center", color: "#4a5568", fontSize: 11, marginBottom: 8 }}>No bids yet</div>
        )}
        {bidHistory.length > 0 && (
          <div style={{ width: "100%", background: "rgba(255,255,255,0.03)", borderRadius: 8, padding: 8 }}>
            <div style={{ fontSize: 8, color: "#4a5568", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 5 }}>Bid History</div>
            {bidHistory.slice(0, 5).map((b, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, padding: "3px 0", borderBottom: i < bidHistory.length-1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: b.color, flexShrink: 0 }} />
                <div style={{ flex: 1, fontSize: 11, color: i === 0 ? "#f1f5f9" : "#64748b" }}>{b.teamName}</div>
                <div style={{ fontSize: 11, fontFamily: "Barlow Condensed, sans-serif", fontWeight: 600, color: i === 0 ? "#f0b429" : "#64748b" }}>{fmt(b.amount, currency)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Team Bid Card ──────────────────────────────────────────────────────────────
function TeamBidCard({ team, auctionId, currentBid, bidIncrement, auctionStatus, socket, currentBidTeam, currency = "INR", minimumBid = 0, playersPerTeam = 0 }) {
  const isLeading = currentBidTeam?.id === team.id;
  const firstBid = !currentBidTeam;
  const nextBid = firstBid ? currentBid : currentBid + bidIncrement;
  const remainingSlotsAfterBid = Math.max(0, Number(playersPerTeam || 0) - Number(team.players?.length || 0) - 1);
  const reserveRequired = remainingSlotsAfterBid * Number(minimumBid || 0);
  const maxAllowedBid = Math.max(0, Number(team.purse || 0) - reserveRequired);
  const canBid = (auctionStatus === "live" || auctionStatus === "paused") && nextBid <= maxAllowedBid && team.purse >= nextBid;
  return (
    <div style={{ background: "#111318", border: `2px solid ${isLeading ? team.color : "rgba(255,255,255,0.07)"}`, borderRadius: 14, padding: 12, transition: "border-color 0.3s", position: "relative" }}>
      {isLeading && (
        <div style={{ position: "absolute", top: -10, left: "50%", transform: "translateX(-50%)", background: team.color, color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 10px", borderRadius: 20, whiteSpace: "nowrap", letterSpacing: "0.06em", zIndex: 1 }}>LEADING</div>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9 }}>
        <Avatar src={team.logo} name={team.name} size={32} radius={8} style={{ border: `2px solid ${team.color}` }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 13, fontWeight: 700, color: "#f1f5f9", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{team.name}</div>
          <div style={{ fontSize: 10, color: "#64748b" }}>{team.players.length} players</div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5, marginBottom: 7 }}>
        <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: 6, padding: "4px 7px" }}>
          <div style={{ fontSize: 8, color: "#4a5568", textTransform: "uppercase" }}>Purse</div>
          <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 12, fontWeight: 700, color: team.purse < nextBid ? "#ef4444" : "#f0b429" }}>{fmt(team.purse, currency)}</div>
        </div>
        <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: 6, padding: "4px 7px" }}>
          <div style={{ fontSize: 8, color: "#4a5568", textTransform: "uppercase" }}>Next Bid</div>
          <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 12, fontWeight: 700, color: "#94a3b8" }}>{fmt(nextBid, currency)}</div>
          <div style={{ fontSize: 9, color: nextBid <= maxAllowedBid ? "#64748b" : "#ef4444", marginTop: 2 }}>
            Max {fmt(maxAllowedBid, currency)}
          </div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
        <button onClick={() => socket?.emit("bid:up", { auctionId, teamId: team.id })} disabled={!canBid}
          style={{ background: canBid ? "#22c55e" : "rgba(34,197,94,0.07)", border: "none", color: canBid ? "#fff" : "#22c55e33", borderRadius: 8, padding: "8px 4px", fontFamily: "Barlow Condensed, sans-serif", fontSize: 14, fontWeight: 800, cursor: canBid ? "pointer" : "not-allowed", transition: "all 0.15s" }}>
          ▲ BID UP
        </button>
        <button onClick={() => socket?.emit("bid:down", { auctionId, teamId: team.id })} disabled={!isLeading || (auctionStatus !== "live" && auctionStatus !== "paused")}
          style={{ background: isLeading ? "rgba(239,68,68,0.12)" : "rgba(239,68,68,0.03)", border: `1px solid ${isLeading ? "rgba(239,68,68,0.45)" : "rgba(239,68,68,0.08)"}`, color: isLeading ? "#ef4444" : "#ef444422", borderRadius: 8, padding: "8px 4px", fontFamily: "Barlow Condensed, sans-serif", fontSize: 14, fontWeight: 800, cursor: isLeading ? "pointer" : "not-allowed", transition: "all 0.15s" }}>
          ▼ BID DN
        </button>
      </div>
    </div>
  );
}

// ── Search & Pick Panel ────────────────────────────────────────────────────────
function SearchPanel({ players, auctionId, socket, onClose, currency = "INR" }) {
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const inputRef = useRef(null);

  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 60); }, []);

  const available = players.filter(p => p.status === "unsold");
  const categories = ["All", ...new Set(available.map(p => p.category))];

  const filtered = available.filter(p => {
    const qOk = !query ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase()) ||
      (p.mobile || "").includes(query) ||
      (p.skills || "").toLowerCase().includes(query.toLowerCase());
    const cOk = catFilter === "All" || p.category === catFilter;
    return qOk && cOk;
  });

  function nominate(playerId) {
    socket?.emit("admin:nominate", { auctionId, playerId });
    onClose();
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.78)", zIndex: 1200, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "56px 16px 16px" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 20, width: "100%", maxWidth: 560, maxHeight: "78vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 24px 64px rgba(0,0,0,0.6)" }}>
        {/* Header */}
        <div style={{ padding: "16px 18px 12px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 17, fontWeight: 700, color: "#f1f5f9" }}>🔍 Search & Pick Player</span>
            <button onClick={onClose} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 18, padding: 2 }}>✕</button>
          </div>
          <div style={{ position: "relative", marginBottom: 10 }}>
            <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#64748b", fontSize: 13, pointerEvents: "none" }}>🔍</span>
            <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Search by name, category, mobile, skills..."
              style={{ width: "100%", background: "#0f1117", border: "1px solid rgba(255,255,255,0.12)", color: "#f1f5f9", padding: "9px 12px 9px 34px", borderRadius: 10, fontFamily: "Barlow, sans-serif", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
          </div>
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 6 }}>
            {categories.map(c => (
              <button key={c} onClick={() => setCatFilter(c)}
                style={{ padding: "3px 10px", borderRadius: 20, border: "none", fontFamily: "Barlow, sans-serif", fontSize: 11, fontWeight: 500, cursor: "pointer", background: catFilter === c ? "#f0b429" : "rgba(255,255,255,0.07)", color: catFilter === c ? "#000" : "#94a3b8", transition: "all 0.15s" }}>
                {c}
              </button>
            ))}
          </div>
          <div style={{ fontSize: 11, color: "#4a5568" }}>{filtered.length} available player{filtered.length !== 1 ? "s" : ""}</div>
        </div>

        {/* Results list */}
        <div style={{ overflowY: "auto", flex: 1 }}>
          {filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: "2.5rem 1rem", color: "#64748b", fontSize: 14 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>🏏</div>
              No players found
            </div>
          )}
          {filtered.map((p, idx) => {
            const cc = catColor[p.category] || "#607D8B";
            return (
              <div key={p.id} onClick={() => nominate(p.id)}
                style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 18px", borderBottom: "1px solid rgba(255,255,255,0.05)", cursor: "pointer", background: "transparent", transition: "background 0.12s" }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 14, fontWeight: 700, color: "#4a5568", minWidth: 22, textAlign: "center" }}>{idx + 1}</div>
                <Avatar src={p.photo} name={p.name} size={40} radius={8} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 15, fontWeight: 700, color: "#f1f5f9", marginBottom: 3 }}>{p.name}</div>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ background: cc + "22", color: cc, borderRadius: 4, padding: "1px 7px", fontSize: 10, fontWeight: 600 }}>{p.category}</span>
                    {p.age && <span style={{ fontSize: 10, color: "#64748b" }}>Age {p.age}</span>}
                    {p.mobile && <span style={{ fontSize: 10, color: "#64748b" }}>📱 {p.mobile}</span>}
                  </div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 15, fontWeight: 700, color: "#f0b429" }}>{fmt(p.baseValue, currency)}</div>
                  <div style={{ fontSize: 9, color: "#4a5568", textTransform: "uppercase" }}>base value</div>
                </div>
                <div style={{ color: "#22c55e", fontSize: 20, fontWeight: 700, marginLeft: 4 }}>›</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function LiveAuctionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { socket } = useSocket();
  const [auction, setAuction] = useState(null);
  const [state, setState] = useState(null);
  const [timer, setTimer] = useState(30);
  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSoldOverlay, setShowSoldOverlay] = useState(null);
  const [rollingPlayer, setRollingPlayer] = useState(null);
  const [rollingLocked, setRollingLocked] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showRound1Banner, setShowRound1Banner] = useState(false);
  const [round1Stats, setRound1Stats] = useState(null);
  const [adminDecision, setAdminDecision] = useState(null);
  const [decisionTeamId, setDecisionTeamId] = useState("");
  const [decisionPrice, setDecisionPrice] = useState("");
  const notifTimer = useRef(null);
  const currency = auction?.currency || "LKR";
  const currencyRef = useRef(currency);
  useEffect(() => { currencyRef.current = currency; }, [currency]);

  const availableCategories = Array.from(new Set((auction?.players || []).map(p => p.category)));
  const mergedCategoryOrder = state?.categoryOrder && state.categoryOrder.length > 0 ?
    [...state.categoryOrder.filter(c => availableCategories.includes(c)),
      ...availableCategories.filter(c => !state.categoryOrder.includes(c))]
    : [...DEFAULT_CATEGORY_ORDER.filter(c => availableCategories.includes(c)),
      ...availableCategories.filter(c => !DEFAULT_CATEGORY_ORDER.includes(c))];

  const setCategoryOrder = (newOrder) => {
    const cleanOrder = Array.isArray(newOrder) ? newOrder.map(String).filter(c => c.trim()) : [];
    setState(prev => ({ ...prev, categoryOrder: cleanOrder }));
    socket?.emit("admin:set_category_order", { auctionId: id, categoryOrder: cleanOrder });
  };

  const resetCategoryOrder = () => {
    const resetOrder = [
      ...DEFAULT_CATEGORY_ORDER.filter(c => availableCategories.includes(c)),
      ...availableCategories.filter(c => !DEFAULT_CATEGORY_ORDER.includes(c))
    ];
    setCategoryOrder(resetOrder);
  };

  const moveCategory = (index, direction) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= mergedCategoryOrder.length) return;
    const nextOrder = [...mergedCategoryOrder];
    [nextOrder[index], nextOrder[nextIndex]] = [nextOrder[nextIndex], nextOrder[index]];
    setCategoryOrder(nextOrder);
  };

  const showNotif = useCallback((msg, color = "#22c55e") => {
    setNotification({ msg, color });
    clearTimeout(notifTimer.current);
    notifTimer.current = setTimeout(() => setNotification(null), 3000);
  }, []);

  useEffect(() => {
    apiFetch(`/auctions/${id}`).then(({ auction, state }) => {
      setAuction(auction); setState(state); setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!socket) return;
    socket.emit("join:auction", id);

    socket.on("auction:update", ({ auction, state }) => {
      setAuction(auction); setState(state);
      if (state?.status === "live") { setRollingPlayer(null); setRollingLocked(false); }
      if (state?.status === "ended") { setRollingPlayer(null); setRollingLocked(false); }
    });
    socket.on("auction:timer", t => setTimer(t));

    socket.on("auction:rolling", ({ player }) => {
      setRollingPlayer(player);
      setRollingLocked(false);
    });

    socket.on("auction:rolling_done", ({ player }) => {
      setRollingPlayer(player);
      setRollingLocked(true);
    });

    socket.on("auction:player_nominated", ({ player }) => {
      setRollingPlayer(null);
      setRollingLocked(false);
      showNotif(`🎲 ${player.name} selected!`, "#3b82f6");
    });

    socket.on("auction:sold", ({ player, team, price }) => {
      setShowSoldOverlay({ player, team, price });
      showNotif(`🔨 SOLD! ${player.name} → ${team.name} @ ${fmt(price, currencyRef.current)}`, "#22c55e");
      setTimeout(() => setShowSoldOverlay(null), 2400);
    });

    socket.on("auction:unsold", ({ player }) => {
      showNotif(`❌ ${player.name} — Unsold`, "#ef4444");
    });

    socket.on("auction:admin_decision_required", ({ player }) => {
      setAdminDecision({ player });
      setDecisionTeamId("");
      setDecisionPrice("");
    });

    socket.on("auction:final_unsold", ({ player }) => {
      showNotif(`🚫 ${player.name} — Final Unsold`, "#ef4444");
      setAdminDecision(null);
    });

    socket.on("admin:error", ({ message }) => {
      showNotif(message || "Action not allowed.", "#ef4444");
    });

    socket.on("auction:round1_complete", ({ unsoldCount, soldCount }) => {
      setRound1Stats({ unsoldCount, soldCount });
      setShowRound1Banner(true);
      setTimeout(() => setShowRound1Banner(false), 5000);
      showNotif(`🔔 Round 1 Complete! ${unsoldCount} player${unsoldCount !== 1 ? "s" : ""} unsold`, "#9C27B0");
    });

    socket.on("auction:ended", () => {
      setRollingPlayer(null);
      setRollingLocked(false);
      showNotif("🏆 Auction Complete!", "#f0b429");
    });

    socket.on("bid:new", ({ teamName, amount }) => {
      showNotif(`💰 ${teamName} bid ${fmt(amount, currencyRef.current)}`, "#f0b429");
    });

    socket.on("bid:error", ({ message }) => {
      showNotif(message || "Bid not allowed.", "#ef4444");
    });

    return () => {
      ["auction:update","auction:timer","auction:rolling","auction:rolling_done",
       "auction:player_nominated","auction:sold","auction:unsold","auction:ended",
       "auction:round1_complete","auction:admin_decision_required","auction:final_unsold","admin:error","bid:new","bid:error"
      ].forEach(e => socket.off(e));
    };
  }, [socket, id, showNotif]);

  if (loading) return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0a0c10" }}><Spinner /></div>;
  if (!auction || !state) return <div style={{ color: "#fff", padding: 40 }}>Auction not found</div>;

  const emit = (event, data) => socket?.emit(event, data);
  const aStatus = state.status;
  const nominationMode = state.nominationMode || "random";
  const currentRound = state.round || 1;
  const round1Complete = state.round1Complete || false;
  const currentPlayer = state.currentPlayer;
  const soldCount = auction.players.filter(p => p.status === "sold").length;
  const totalPlayers = auction.players.length;
  const statusColors = { waiting: "#94a3b8", live: "#22c55e", paused: "#f0b429", ended: "#f0b429", picking: "#3b82f6", waiting_pick: "#9C27B0", admin_decision: "#ef4444" };
  const isPicking = (aStatus === "picking" || aStatus === "waiting_pick") && aStatus !== "ended";

  return (
    <div style={{ minHeight: "100vh", background: "#0a0c10", fontFamily: "Barlow, sans-serif" }}>
      <style>{`
        @keyframes rollFlash { 0%{opacity:0.4;transform:scale(0.97)} 100%{opacity:1;transform:scale(1)} }
        @keyframes lockIn { 0%{transform:scale(1.03)} 100%{transform:scale(1)} }
        @keyframes soldPulse { 0%,100%{opacity:1} 50%{opacity:0.65} }
        @keyframes spin { to{transform:rotate(360deg)} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      {/* SOLD overlay */}
      {showSoldOverlay && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 52, animation: "soldPulse 0.55s infinite" }}>🔨</div>
          <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 54, fontWeight: 800, color: "#22c55e", letterSpacing: "0.05em" }}>SOLD!</div>
          <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 26, fontWeight: 700, color: "#f1f5f9" }}>{showSoldOverlay.player.name}</div>
          <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, color: showSoldOverlay.team.color }}>→ {showSoldOverlay.team.name}</div>
          <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 38, fontWeight: 800, color: "#f0b429" }}>{fmt(showSoldOverlay.price, currency)}</div>
          <div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>Next player picking...</div>
        </div>
      )}

      {/* Admin Decision Modal — Round 2 unsold player */}
      {adminDecision && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.88)", zIndex:2200, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
          <div style={{ background:"#111318", border:"2px solid rgba(239,68,68,0.5)", borderRadius:20, width:"100%", maxWidth:520, overflow:"hidden" }}>
            {/* Header */}
            <div style={{ background:"rgba(239,68,68,0.12)", padding:"16px 22px", borderBottom:"1px solid rgba(239,68,68,0.2)" }}>
              <div style={{ fontFamily:"Barlow Condensed, sans-serif", fontSize:20, fontWeight:800, color:"#ef4444", letterSpacing:"0.04em" }}>⚠️ Round 2 — Admin Decision Required</div>
              <div style={{ fontSize:12, color:"#94a3b8", marginTop:3 }}>This player was unsold in both Round 1 and Round 2</div>
            </div>

            {/* Player info */}
            <div style={{ padding:"18px 22px", display:"flex", alignItems:"center", gap:14, borderBottom:"1px solid rgba(255,255,255,0.07)" }}>
              <Avatar src={adminDecision.player.photo} name={adminDecision.player.name} size={56} radius={10} />
              <div>
                <div style={{ fontFamily:"Barlow Condensed, sans-serif", fontSize:22, fontWeight:800, color:"#f1f5f9" }}>{adminDecision.player.name}</div>
                <div style={{ fontSize:12, color:"#64748b", marginTop:2 }}>
                  {adminDecision.player.category} · Base Value: {fmt(adminDecision.player.baseValue, currency)}
                  {adminDecision.player.jerseyNumber ? ` · #${adminDecision.player.jerseyNumber}` : ""}
                </div>
              </div>
            </div>

            {/* 3 action buttons */}
            <div style={{ padding:"18px 22px", display:"flex", flexDirection:"column", gap:10 }}>

              {/* Option 1 — Final Unsold */}
              <button onClick={() => { emit("admin:decision", { auctionId: id, action:"final_unsold" }); setAdminDecision(null); }}
                style={{ display:"flex", alignItems:"center", gap:14, padding:"14px 16px", background:"rgba(239,68,68,0.08)", border:"1px solid rgba(239,68,68,0.35)", borderRadius:12, cursor:"pointer", textAlign:"left" }}>
                <span style={{ fontSize:26 }}>🚫</span>
                <div>
                  <div style={{ fontFamily:"Barlow Condensed, sans-serif", fontSize:16, fontWeight:700, color:"#ef4444" }}>Mark as Final Unsold</div>
                  <div style={{ fontSize:12, color:"#64748b", marginTop:2 }}>Player is removed from auction permanently</div>
                </div>
              </button>

              {/* Option 2 — Re-Bid */}
              <button onClick={() => { emit("admin:decision", { auctionId: id, action:"rebid" }); setAdminDecision(null); }}
                style={{ display:"flex", alignItems:"center", gap:14, padding:"14px 16px", background:"rgba(59,130,246,0.08)", border:"1px solid rgba(59,130,246,0.35)", borderRadius:12, cursor:"pointer", textAlign:"left" }}>
                <span style={{ fontSize:26 }}>🔁</span>
                <div>
                  <div style={{ fontFamily:"Barlow Condensed, sans-serif", fontSize:16, fontWeight:700, color:"#3b82f6" }}>Put Back for Re-Bid</div>
                  <div style={{ fontSize:12, color:"#64748b", marginTop:2 }}>Player goes back into the auction queue</div>
                </div>
              </button>

              {/* Option 3 — Sell Manually */}
              <div style={{ background:"rgba(34,197,94,0.08)", border:"1px solid rgba(34,197,94,0.35)", borderRadius:12, overflow:"hidden" }}>
                <div style={{ padding:"14px 16px", display:"flex", alignItems:"center", gap:14 }}>
                  <span style={{ fontSize:26 }}>🔨</span>
                  <div>
                    <div style={{ fontFamily:"Barlow Condensed, sans-serif", fontSize:16, fontWeight:700, color:"#22c55e" }}>Sell Manually to a Team</div>
                    <div style={{ fontSize:12, color:"#64748b", marginTop:2 }}>Choose a team and set the sale price</div>
                  </div>
                </div>
                <div style={{ padding:"0 16px 14px", display:"flex", gap:8 }}>
                  <select value={decisionTeamId} onChange={e => setDecisionTeamId(e.target.value)}
                    style={{ flex:1, background:"#0f1117", border:"1px solid rgba(255,255,255,0.12)", color:"#f1f5f9", padding:"7px 10px", borderRadius:8, fontFamily:"Barlow, sans-serif", fontSize:13, outline:"none" }}>
                    <option value="">-- Select Team --</option>
                    {auction.teams.map(t => <option key={t.id} value={t.id}>{t.name} ({fmt(t.purse, currency)} left)</option>)}
                  </select>
                  <input type="number" placeholder={`Price (${fmt(adminDecision.player.baseValue, currency)})`} value={decisionPrice} onChange={e => setDecisionPrice(e.target.value)}
                    style={{ width:140, background:"#0f1117", border:"1px solid rgba(255,255,255,0.12)", color:"#f1f5f9", padding:"7px 10px", borderRadius:8, fontFamily:"Barlow, sans-serif", fontSize:13, outline:"none" }} />
                  <button onClick={() => {
                    if (!decisionTeamId) return;
                    emit("admin:decision", { auctionId: id, action:"sell_manual", teamId: decisionTeamId, customPrice: Number(decisionPrice) || adminDecision.player.baseValue });
                    setAdminDecision(null);
                  }} disabled={!decisionTeamId}
                    style={{ background: decisionTeamId ? "#22c55e" : "rgba(34,197,94,0.2)", color: decisionTeamId ? "#fff" : "#22c55e44", border:"none", padding:"7px 16px", borderRadius:8, fontFamily:"Barlow Condensed, sans-serif", fontSize:14, fontWeight:700, cursor: decisionTeamId ? "pointer":"not-allowed" }}>
                    SELL
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Round 1 Complete overlay */}
      {showRound1Banner && round1Stats && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.82)", zIndex:2100, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:14 }}>
          <div style={{ fontSize:52 }}>🔔</div>
          <div style={{ fontFamily:"Barlow Condensed, sans-serif", fontSize:44, fontWeight:800, color:"#9C27B0", letterSpacing:"0.05em" }}>ROUND 1 COMPLETE</div>
          <div style={{ display:"flex", gap:24, marginTop:4 }}>
            <div style={{ textAlign:"center" }}>
              <div style={{ fontFamily:"Barlow Condensed, sans-serif", fontSize:36, fontWeight:800, color:"#22c55e" }}>{round1Stats.soldCount}</div>
              <div style={{ fontSize:12, color:"#64748b", textTransform:"uppercase", letterSpacing:"0.1em" }}>Players Sold</div>
            </div>
            <div style={{ width:1, background:"rgba(255,255,255,0.1)" }} />
            <div style={{ textAlign:"center" }}>
              <div style={{ fontFamily:"Barlow Condensed, sans-serif", fontSize:36, fontWeight:800, color:"#f0b429" }}>{round1Stats.unsoldCount}</div>
              <div style={{ fontSize:12, color:"#64748b", textTransform:"uppercase", letterSpacing:"0.1em" }}>Going to Round 2</div>
            </div>
          </div>
          {round1Stats.unsoldCount > 0 && (
            <div style={{ fontSize:14, color:"#94a3b8", marginTop:8 }}>Round 2 starting — unsold players re-enter auction...</div>
          )}
        </div>
      )}

      {/* Toast notification */}
      {notification && (
        <div style={{ position: "fixed", top: 74, left: "50%", transform: "translateX(-50%)", background: "#111318", border: `1px solid ${notification.color}`, borderRadius: 12, padding: "9px 20px", zIndex: 1500, fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 700, color: notification.color, whiteSpace: "nowrap", boxShadow: `0 0 24px ${notification.color}44`, pointerEvents: "none", animation: "fadeUp 0.2s ease" }}>
          {notification.msg}
        </div>
      )}

      {/* Search panel */}
      {showSearch && auction && (
        <SearchPanel players={auction.players} auctionId={id} socket={socket} onClose={() => setShowSearch(false)} currency={currency} />
      )}

      {/* Top bar */}
      <div style={{ background: "#111318", borderBottom: "1px solid rgba(255,255,255,0.08)", padding: "0 1.5rem", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ height: 56, display: "flex", alignItems: "center", gap: 8 }}>
          <button onClick={() => navigate(`/auction/${id}`)} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 18, padding: 4 }}>←</button>
          <button onClick={() => window.open(`/auction/${id}/broadcast`, "_blank", "fullscreen=yes,scrollbars=no")}
            style={{ background: "rgba(156,39,176,0.12)", border: "1px solid rgba(156,39,176,0.35)", color: "#c084fc", borderRadius: 8, padding: "5px 12px", fontFamily: "Barlow Condensed, sans-serif", fontSize: 13, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>
            📺 Broadcast
          </button>

          <button onClick={() => navigate(`/auction/${id}/report`)} style={{ background: "rgba(240,180,41,0.1)", border: "1px solid rgba(240,180,41,0.3)", color: "#f0b429", borderRadius: 8, padding: "5px 12px", fontFamily: "Barlow Condensed, sans-serif", fontSize: 13, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>📋 Report</button>
          <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 700, color: "#f1f5f9", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{auction.name}</span>

          <span style={{ background: statusColors[aStatus] + "22", color: statusColors[aStatus], border: `1px solid ${statusColors[aStatus]}55`, borderRadius: 20, padding: "3px 12px", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", whiteSpace: "nowrap" }}>
            {aStatus === "live" ? "🔴 LIVE" : aStatus === "picking" ? "🎲 PICKING" : aStatus === "waiting_pick" ? "✋ PICK PLAYER" : aStatus === "admin_decision" ? "⚠️ DECISION REQUIRED" : aStatus.toUpperCase()}
          </span>

          {/* Round badge */}
          <span style={{ background: round1Complete ? "rgba(156,39,176,0.15)" : "rgba(59,130,246,0.15)", color: round1Complete ? "#9C27B0" : "#3b82f6", border: `1px solid ${round1Complete ? "rgba(156,39,176,0.4)" : "rgba(59,130,246,0.4)"}`, borderRadius: 20, padding: "3px 12px", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", whiteSpace: "nowrap" }}>
            {round1Complete ? "🔄 ROUND 2" : "1️⃣ ROUND 1"}
          </span>

          {[{ label: "Sold", val: soldCount }, { label: "Left", val: totalPlayers - soldCount }].map(s => (
            <div key={s.label} style={{ textAlign: "center", minWidth: 30 }}>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 700, color: "#f1f5f9", lineHeight: 1 }}>{s.val}</div>
              <div style={{ fontSize: 9, color: "#64748b", textTransform: "uppercase" }}>{s.label}</div>
            </div>
          ))}

          {/* Search button */}
          <button onClick={() => setShowSearch(true)}
            style={{ background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.3)", color: "#3b82f6", borderRadius: 8, padding: "5px 12px", fontFamily: "Barlow Condensed, sans-serif", fontSize: 13, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap", transition: "all 0.15s" }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(59,130,246,0.2)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(59,130,246,0.1)"; }}>
            🔍 Search Player
          </button>

          {/* Mode toggle: Random / Manual */}
          <div style={{ display: "flex", background: "rgba(255,255,255,0.06)", borderRadius: 8, padding: 3, gap: 3, flexShrink: 0 }}>
            {["random","manual"].map(m => (
              <button key={m} onClick={() => emit("admin:set_mode", { auctionId: id, mode: m })}
                style={{ padding: "4px 10px", borderRadius: 6, border: "none", fontFamily: "Barlow Condensed, sans-serif", fontSize: 12, fontWeight: 700, cursor: "pointer", background: nominationMode === m ? (m === "random" ? "#22c55e" : "#9C27B0") : "transparent", color: nominationMode === m ? "#fff" : "#64748b", transition: "all 0.15s", letterSpacing: "0.04em" }}>
                {m === "random" ? "🎲 Random" : "✋ Manual"}
              </button>
            ))}
          </div>

          {/* Live stream link */}
          {auction.liveStreamUrl && (
            <a href={auction.liveStreamUrl} target="_blank" rel="noreferrer"
              style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", borderRadius: 8, padding: "5px 12px", fontFamily: "Barlow Condensed, sans-serif", fontSize: 13, fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap" }}>
              📺 {auction.liveStreamPlatform || "Watch Live"}
            </a>
          )}

          {/* Admin controls */}
          <div style={{ display: "flex", gap: 5 }}>
            {(aStatus === "waiting" || aStatus === "paused") && !isPicking && (
              <Btn variant="green" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => emit("admin:start", { auctionId: id })}>▶ Start</Btn>
            )}
            {aStatus === "live" && (
              <Btn variant="ghost" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => emit("admin:pause", { auctionId: id })}>⏸ Pause</Btn>
            )}
            {aStatus === "paused" && currentPlayer && (
              <Btn variant="blue" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => emit("admin:resume", { auctionId: id })}>⏯ Resume</Btn>
            )}
            {(aStatus === "live" || aStatus === "paused") && currentPlayer && (
              <>
                <Btn variant="green" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => {
                  if (!state.currentBidTeam) {
                    showNotif("Cannot mark sold when there is no active bid.", "#ef4444");
                    return;
                  }
                  emit("admin:sold", { auctionId: id });
                }}>🔨 Sold</Btn>
                <Btn variant="red" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => emit("admin:unsold", { auctionId: id })}>✕ Unsold</Btn>
                <Btn variant="ghost" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => emit("admin:next", { auctionId: id })}>⏭ Next</Btn>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main layout */}
      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 14, padding: "14px 1.5rem", maxWidth: 1400, margin: "0 auto" }}>

        {/* LEFT COLUMN — player card area */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>

          {/* Timer */}
          {(aStatus === "live" || aStatus === "paused") && currentPlayer && (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <TimerRing seconds={timer} max={30} />
            </div>
          )}

          {/* Waiting */}
          {aStatus === "waiting" && (
            <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: "2.5rem 1.5rem", textAlign: "center" }}>
              <div style={{ fontSize: 44, marginBottom: 10 }}>🎲</div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 700, color: "#f1f5f9", marginBottom: 6 }}>Ready to Start</div>
              <div style={{ color: "#64748b", fontSize: 13, marginBottom: 6 }}>{totalPlayers} players · {auction.teams.length} teams</div>
              <div style={{ fontSize: 12, color: nominationMode === "random" ? "#22c55e" : "#9C27B0", marginBottom: 20, fontWeight: 600 }}>
                {nominationMode === "random" ? "🎲 Random selection mode" : "✋ Manual selection mode"}
              </div>
              <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                <Btn variant="green" onClick={() => emit("admin:start", { auctionId: id })} style={{ fontSize: 14, padding: "9px 22px" }}>▶ Start Auction</Btn>
                <Btn variant="blue" onClick={() => setShowSearch(true)} style={{ fontSize: 14, padding: "9px 18px" }}>🔍 Pick Player</Btn>
              </div>
            </div>
          )}

          {/* Waiting for manual pick */}
          {aStatus === "ended" && (
            <div style={{ background: "#111318", border: "1px solid rgba(240,180,41,0.3)", borderRadius: 20, padding: "2.5rem 1.5rem", textAlign: "center" }}>
              <div style={{ fontSize: 52, marginBottom: 12 }}>🏆</div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 24, fontWeight: 800, color: "#f0b429", marginBottom: 8 }}>Auction Complete!</div>
              <div style={{ color: "#64748b", fontSize: 13, marginBottom: 20 }}>All players have been auctioned</div>
              <button onClick={() => window.open(`/auction/${id}/broadcast`, "_blank", "fullscreen=yes,scrollbars=no")}
            style={{ background: "rgba(156,39,176,0.12)", border: "1px solid rgba(156,39,176,0.35)", color: "#c084fc", borderRadius: 8, padding: "5px 12px", fontFamily: "Barlow Condensed, sans-serif", fontSize: 13, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>
            📺 Broadcast
          </button>

          <button onClick={() => navigate(`/auction/${id}/report`)}
                style={{ background: "#f0b429", color: "#000", border: "none", padding: "9px 22px", borderRadius: 8, fontFamily: "Barlow Condensed, sans-serif", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>
                📋 View Full Report
              </button>
            </div>
          )}

          {aStatus === "waiting_pick" && (
            <div style={{ background: "#111318", border: "1px solid rgba(156,39,176,0.4)", borderRadius: 20, padding: "2.5rem 1.5rem", textAlign: "center" }}>
              <div style={{ fontSize: 44, marginBottom: 10 }}>✋</div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 700, color: "#9C27B0", marginBottom: 8 }}>Manual Selection</div>
              <div style={{ color: "#64748b", fontSize: 13, marginBottom: 20 }}>Search and pick the next player to bid on</div>
              <Btn variant="blue" onClick={() => setShowSearch(true)} style={{ fontSize: 14, padding: "9px 22px" }}>🔍 Search & Pick Player</Btn>
            </div>
          )}

          {/* Ended */}
          {aStatus === "ended" && (
            <div style={{ background: "#111318", border: "1px solid rgba(240,180,41,0.3)", borderRadius: 20, padding: "2.5rem 1.5rem", textAlign: "center" }}>
              <div style={{ fontSize: 44, marginBottom: 10 }}>🏆</div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 700, color: "#f0b429", marginBottom: 6 }}>Auction Complete!</div>
              <div style={{ color: "#64748b", fontSize: 13 }}>{soldCount} players sold · {totalPlayers - soldCount} unsold</div>
            </div>
          )}

          {/* Slot-machine rolling animation */}
          {isPicking && (
            <div style={{ animation: "fadeUp 0.2s ease" }}>
              <div style={{ textAlign: "center", marginBottom: 8 }}>
                <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 12, color: rollingLocked ? "#22c55e" : "#3b82f6", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" }}>
                  {rollingLocked ? "✅ Player Selected!" : "🎲 Randomly Picking..."}
                </span>
              </div>
              {rollingPlayer ? (
                <RollingCard player={rollingPlayer} locked={rollingLocked} currency={currency} />
              ) : (
                <div style={{ background: "#111318", border: "1px solid rgba(59,130,246,0.25)", borderRadius: 20, padding: "2.5rem 1.5rem", textAlign: "center" }}>
                  <div style={{ width: 38, height: 38, border: "4px solid rgba(59,130,246,0.2)", borderTopColor: "#3b82f6", borderRadius: "50%", animation: "spin 0.7s linear infinite", margin: "0 auto 14px" }} />
                  <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 700, color: "#3b82f6" }}>Picking next player...</div>
                </div>
              )}
            </div>
          )}

          {/* Active player spotlight */}
          {currentPlayer && (aStatus === "live" || aStatus === "paused") && (
            <PlayerSpotlight player={currentPlayer} currentBid={state.currentBid} currentBidTeam={state.currentBidTeam} bidHistory={state.bidHistory} currency={currency} />
          )}

          {/* Recent sales */}
          {state.soldLog && state.soldLog.length > 0 && (
            <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: 12 }}>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 11, fontWeight: 700, color: "#64748b", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>Recent Sales</div>
              {state.soldLog.slice(0, 6).map((s, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 7, padding: "4px 0", borderBottom: i < 5 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                  <div style={{ width: 5, height: 5, borderRadius: "50%", background: s.team.color, flexShrink: 0 }} />
                  <div style={{ flex: 1, fontSize: 11, color: "#94a3b8", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.player.name}</div>
                  <div style={{ fontSize: 10, color: s.team.color, fontWeight: 600, whiteSpace: "nowrap" }}>{s.team.name}</div>
                  <div style={{ fontSize: 11, fontFamily: "Barlow Condensed, sans-serif", fontWeight: 700, color: "#f0b429", whiteSpace: "nowrap" }}>{fmt(s.price, currency)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN — teams + pool */}
        <div>
          {auction.teams.length === 0 && (
            <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, padding: "2.5rem", textAlign: "center", color: "#64748b" }}>
              No teams added yet. Go back and add teams first.
            </div>
          )}

          {/* Teams bid grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(185px, 1fr))", gap: 10, marginBottom: 12 }}>
            {auction.teams.map(team => (
              <TeamBidCard key={team.id} team={team} auctionId={id}
                currentBid={state.currentBid} bidIncrement={auction.bidIncrement}
                auctionStatus={aStatus} socket={socket} currentBidTeam={state.currentBidTeam} currency={currency}
                minimumBid={auction.minimumBid || 0} playersPerTeam={auction.playersPerTeam || 0} />
            ))}
          </div>

          {/* Sponsors */}
          {auction.sponsors.length > 0 && (
            <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: 12, marginBottom: 12 }}>
              <div style={{ fontSize: 9, color: "#4a5568", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>Powered by our sponsors</div>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
                {auction.sponsors.map(s => (
                  <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <Avatar src={s.logo} name={s.name} size={26} radius={5} />
                    <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 500 }}>{s.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Category order */}
          <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: 12, marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 10 }}>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 11, fontWeight: 700, color: "#64748b", letterSpacing: "0.1em", textTransform: "uppercase" }}>Category Order</div>
              <button onClick={resetCategoryOrder}
                style={{ background: "none", border: "1px solid rgba(59,130,246,0.3)", color: "#3b82f6", borderRadius: 6, padding: "3px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer" }}>
                ↻ Reset
              </button>
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              {mergedCategoryOrder.length === 0 ? (
                <div style={{ color: "#64748b", fontSize: 12 }}>Add players first to configure category order.</div>
              ) : mergedCategoryOrder.map((category, idx) => (
                <div key={category} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, padding: "10px 12px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 24, height: 24, borderRadius: 8, background: "rgba(59,130,246,0.1)", color: "#3b82f6", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 700 }}>{idx + 1}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#f1f5f9" }}>{category}</div>
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <button onClick={() => moveCategory(idx, -1)} disabled={idx === 0}
                      style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid rgba(255,255,255,0.1)", background: idx === 0 ? "rgba(255,255,255,0.06)" : "rgba(59,130,246,0.12)", color: idx === 0 ? "#64748b" : "#3b82f6", cursor: idx === 0 ? "not-allowed" : "pointer" }}>
                      ↑
                    </button>
                    <button onClick={() => moveCategory(idx, 1)} disabled={idx === mergedCategoryOrder.length - 1}
                      style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid rgba(255,255,255,0.1)", background: idx === mergedCategoryOrder.length - 1 ? "rgba(255,255,255,0.06)" : "rgba(59,130,246,0.12)", color: idx === mergedCategoryOrder.length - 1 ? "#64748b" : "#3b82f6", cursor: idx === mergedCategoryOrder.length - 1 ? "not-allowed" : "pointer" }}>
                      ↓
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 10, fontSize: 11, color: "#94a3b8" }}>When random mode is active, players are chosen from categories in this order.</div>
          </div>
          {/* Player pool */}
          <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 11, fontWeight: 700, color: "#64748b", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                Player Pool
              </div>
              <button onClick={() => setShowSearch(true)}
                style={{ background: "none", border: "1px solid rgba(59,130,246,0.3)", color: "#3b82f6", borderRadius: 6, padding: "3px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer" }}>
                🔍 Search & Pick
              </button>
            </div>

            {/* Round 1 — available players (not yet nominated) */}
            {(() => {
              const nominated = state.nominatedIds || [];
              const r1available = auction.players.filter(p => p.status === "unsold" && !nominated.includes(p.id));
              const r2queue = auction.players.filter(p => p.status === "unsold" && nominated.includes(p.id));
              const soldList = auction.players.filter(p => p.status === "sold");

              const PlayerChip = ({ p, label, labelColor, chipBg, chipBorder }) => {
                const soldTeam = p.soldTo ? auction.teams.find(t => t.id === p.soldTo) : null;
                const isActive = currentPlayer?.id === p.id;
                const isRolling = rollingPlayer?.id === p.id && isPicking;
                return (
                  <div key={p.id}
                    style={{ background: isActive ? "rgba(59,130,246,0.12)" : isRolling ? "rgba(240,180,41,0.1)" : chipBg || "rgba(255,255,255,0.03)", border: `1px solid ${isActive ? "rgba(59,130,246,0.45)" : isRolling ? "rgba(240,180,41,0.4)" : chipBorder || "rgba(255,255,255,0.05)"}`, borderRadius: 8, padding: "5px 8px", display: "flex", alignItems: "center", gap: 6, transition: "all 0.2s", opacity: p.status === "sold" ? 0.5 : 1, cursor: p.status === "unsold" && !isActive ? "pointer" : "default" }}
                    onClick={() => p.status === "unsold" && !isActive && setShowSearch(true)}>
                    <Avatar src={p.photo} name={p.name} size={22} radius={5} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 10, fontWeight: 600, color: p.status === "sold" ? "#4a5568" : isActive ? "#f1f5f9" : "#94a3b8", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</div>
                      <div style={{ fontSize: 9, color: soldTeam ? soldTeam.color : isActive ? "#3b82f6" : isRolling ? "#f0b429" : labelColor || "#4a5568" }}>
                        {p.status === "sold" ? (soldTeam?.name || "Sold") : isActive ? "BIDDING" : isRolling ? "ROLLING" : label}
                      </div>
                    </div>
                  </div>
                );
              };

              return (
                <>
                  {/* Round 1 available */}
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 10, color: "#3b82f6", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "#3b82f6" }} />
                      Round 1 — Available ({r1available.length})
                    </div>
                    {r1available.length === 0
                      ? <div style={{ fontSize: 11, color: "#4a5568", padding: "4px 0" }}>All players have been through Round 1</div>
                      : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))", gap: 4 }}>
                          {r1available.map(p => <PlayerChip key={p.id} p={p} label="Available" labelColor="#3b82f6" />)}
                        </div>
                    }
                  </div>

                  {/* Round 2 unsold queue — only show after Round 1 complete */}
                  {round1Complete && r2queue.length > 0 && (
                    <div style={{ marginBottom: 10, borderTop: "1px solid rgba(156,39,176,0.2)", paddingTop: 10 }}>
                      <div style={{ fontSize: 10, color: "#9C27B0", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "#9C27B0" }} />
                        Round 2 — Unsold Queue ({r2queue.length})
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))", gap: 4 }}>
                        {r2queue.map(p => <PlayerChip key={p.id} p={p} label="Unsold" labelColor="#9C27B0" chipBg="rgba(156,39,176,0.06)" chipBorder="rgba(156,39,176,0.2)" />)}
                      </div>
                    </div>
                  )}

                  {/* Hint if Round 1 not yet complete */}
                  {!round1Complete && r2queue.length === 0 && r1available.length === 0 && (
                    <div style={{ fontSize: 11, color: "#64748b", padding: "4px 0" }}>Waiting for Round 1 to complete...</div>
                  )}

                  {/* Sold players */}
                  {soldList.length > 0 && (
                    <div style={{ borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: 10 }}>
                      <div style={{ fontSize: 10, color: "#22c55e", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "#22c55e" }} />
                        Sold ({soldList.length})
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))", gap: 4 }}>
                        {soldList.map(p => <PlayerChip key={p.id} p={p} label="Sold" />)}
                      </div>
                    </div>
                  )}

                  {/* Final unsold players */}
                  {(() => {
                    const finalUnsold = auction.players.filter(p => p.status === "final_unsold");
                    if (finalUnsold.length === 0) return null;
                    return (
                      <div style={{ borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: 10 }}>
                        <div style={{ fontSize: 10, color: "#64748b", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "#64748b" }} />
                          Final Unsold ({finalUnsold.length})
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))", gap: 4 }}>
                          {finalUnsold.map(p => (
                            <div key={p.id} style={{ background:"rgba(100,116,139,0.06)", border:"1px solid rgba(100,116,139,0.15)", borderRadius:8, padding:"5px 8px", display:"flex", alignItems:"center", gap:6, opacity:0.6 }}>
                              <Avatar src={p.photo} name={p.name} size={22} radius={5} />
                              <div style={{ minWidth:0 }}>
                                <div style={{ fontSize:10, fontWeight:600, color:"#4a5568", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.name}</div>
                                <div style={{ fontSize:9, color:"#374151" }}>🚫 Final Unsold</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
