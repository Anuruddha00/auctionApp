import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { apiFetch, imgUrl, formatPts } from "../api";

const catColor = {
  "Batter":"#2196F3","Bowler":"#4CAF50","All-Rounder":"#FF9800",
  "Wicket-Keeper":"#9C27B0","Fast Bowler":"#e63946","Spin Bowler":"#00BCD4",
  "Opening Batter":"#1565C0","Middle Order":"#0288d1","Finisher":"#F06292"
};

function fmt(amount, currency = "LKR") { return formatPts(amount, currency); }

// ── Confetti ──────────────────────────────────────────────────────────────────
function useConfetti() {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const rafRef = useRef(null);

  const fire = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ["#f0b429","#22c55e","#3b82f6","#ef4444","#a855f7","#ffffff","#f97316"];
    particlesRef.current = Array.from({ length: 180 }, () => ({
      x: Math.random() * canvas.width,
      y: -20,
      w: Math.random() * 10 + 5,
      h: Math.random() * 6 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 6,
      vy: Math.random() * 4 + 3,
      angle: Math.random() * 360,
      spin: (Math.random() - 0.5) * 8,
      gravity: 0.15,
      life: 1,
      decay: Math.random() * 0.012 + 0.006,
    }));
    function draw() {
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particlesRef.current = particlesRef.current.filter(p => p.life > 0);
      particlesRef.current.forEach(p => {
        p.vy += p.gravity; p.x += p.vx; p.y += p.vy;
        p.angle += p.spin; p.life -= p.decay;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate((p.angle * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (particlesRef.current.length > 0) rafRef.current = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    cancelAnimationFrame(rafRef.current);
    draw();
  }, []);

  return { canvasRef, fire };
}

// ── Timer Ring ────────────────────────────────────────────────────────────────
function TimerRing({ seconds, max = 30, size = 140 }) {
  const r = size * 0.4;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, seconds / max);
  const color = seconds <= 5 ? "#ef4444" : seconds <= 10 ? "#f59e0b" : "#22c55e";
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="8"
        strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)}
        strokeLinecap="round" transform={`rotate(-90 ${size/2} ${size/2})`}
        style={{ transition: "stroke-dashoffset 0.9s linear, stroke 0.3s" }} />
      <text x={size/2} y={size/2} textAnchor="middle" dominantBaseline="central"
        fill={color} fontSize={size * 0.28} fontWeight="900"
        fontFamily="'Barlow Condensed',sans-serif">{seconds}</text>
      <text x={size/2} y={size * 0.78} textAnchor="middle" fill="rgba(255,255,255,0.35)"
        fontSize={size * 0.1} fontFamily="'Barlow',sans-serif">SEC</text>
    </svg>
  );
}

// ── SOLD Stamp ────────────────────────────────────────────────────────────────
function SoldStamp() {
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10, pointerEvents: "none" }}>
      <div style={{ animation: "stampIn 0.4s cubic-bezier(0.36,0.07,0.19,0.97) both" }}>
        <div style={{
          border: "8px solid #ef4444", borderRadius: 12, padding: "10px 32px",
          transform: "rotate(-15deg)",
          background: "rgba(239,68,68,0.12)", backdropFilter: "blur(2px)",
        }}>
          <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 72, fontWeight: 900, color: "#ef4444", letterSpacing: "0.08em", lineHeight: 1, textShadow: "0 0 30px rgba(239,68,68,0.5)" }}>
            SOLD
          </div>
        </div>
      </div>
    </div>
  );
}

// ── UNSOLD Stamp ──────────────────────────────────────────────────────────────
function UnsoldStamp() {
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10, pointerEvents: "none" }}>
      <div style={{ animation: "stampIn 0.4s cubic-bezier(0.36,0.07,0.19,0.97) both" }}>
        <div style={{
          border: "8px solid #64748b", borderRadius: 12, padding: "10px 28px",
          transform: "rotate(-15deg)", background: "rgba(100,116,139,0.12)",
        }}>
          <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 66, fontWeight: 900, color: "#64748b", letterSpacing: "0.08em", lineHeight: 1 }}>
            UNSOLD
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Background Pattern ────────────────────────────────────────────────────────
function BgPattern() {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 0, overflow: "hidden", pointerEvents: "none" }}>
      {/* Base dark bg */}
      <div style={{ position: "absolute", inset: 0, background: "#080a0f" }} />
      {/* Diagonal red lines top-right (like the reference) */}
      <div style={{ position: "absolute", top: -100, right: -100, width: 600, height: 700, opacity: 0.18,
        background: "repeating-linear-gradient(135deg, #c0392b 0px, #c0392b 3px, transparent 3px, transparent 28px)" }} />
      {/* Subtle radial glow center-left */}
      <div style={{ position: "absolute", top: "20%", left: "10%", width: 500, height: 500, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(240,180,41,0.06) 0%, transparent 70%)" }} />
      {/* Bottom dark fade */}
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 200,
        background: "linear-gradient(to top, rgba(0,0,0,0.6), transparent)" }} />
    </div>
  );
}

// ── Main Broadcast Page ───────────────────────────────────────────────────────
export default function BroadcastPage() {
  const { id } = useParams();
  const { socket } = useSocket();
  const [auction, setAuction] = useState(null);
  const [state, setState] = useState(null);
  const [timer, setTimer] = useState(30);
  const [overlay, setOverlay] = useState(null); // null | "sold" | "unsold" | "picking" | "ended"
  const [soldInfo, setSoldInfo] = useState(null);
  const [rollingPlayer, setRollingPlayer] = useState(null);
  const [rollingLocked, setRollingLocked] = useState(false);
  const [showInsights, setShowInsights] = useState(false);
  const { canvasRef, fire: fireConfetti } = useConfetti();
  const overlayTimer = useRef(null);

  useEffect(() => {
    apiFetch(`/auctions/${id}`).then(({ auction, state }) => {
      setAuction(auction); setState(state);
    });
  }, [id]);

  useEffect(() => {
    if (!socket) return;
    socket.emit("join:auction", id);

    socket.on("auction:update", ({ auction, state }) => {
      setAuction(auction); setState(state);
      if (state?.status === "live") { setRollingPlayer(null); setRollingLocked(false); }
      if (state?.status === "ended") { setRollingPlayer(null); setOverlay("ended"); }
    });
    socket.on("auction:timer", t => setTimer(t));
    socket.on("auction:rolling", ({ player }) => { setRollingPlayer(player); setRollingLocked(false); setOverlay("picking"); });
    socket.on("auction:rolling_done", ({ player }) => { setRollingPlayer(player); setRollingLocked(true); });
    socket.on("auction:player_nominated", ({ player }) => { setRollingPlayer(null); setRollingLocked(false); setOverlay(null); });
    socket.on("auction:sold", ({ player, team, price }) => {
      setSoldInfo({ player, team, price });
      setOverlay("sold");
      fireConfetti();
      clearTimeout(overlayTimer.current);
      overlayTimer.current = setTimeout(() => { setOverlay(null); setSoldInfo(null); }, 3500);
    });
    socket.on("auction:unsold", () => {
      setOverlay("unsold");
      clearTimeout(overlayTimer.current);
      overlayTimer.current = setTimeout(() => setOverlay(null), 2500);
    });
    socket.on("auction:ended", () => { setOverlay("ended"); });

    return () => {
      ["auction:update","auction:timer","auction:rolling","auction:rolling_done",
       "auction:player_nominated","auction:sold","auction:unsold","auction:ended"
      ].forEach(e => socket.off(e));
    };
  }, [socket, id, fireConfetti]);

  if (!auction || !state) return (
    <div style={{ height: "100vh", background: "#080a0f", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 40, height: 40, border: "4px solid rgba(255,255,255,0.1)", borderTopColor: "#f0b429", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
    </div>
  );

  const currency = auction.currency || "LKR";
  const currentPlayer = state.currentPlayer;
  const currentBid = state.currentBid || 0;
  const currentBidTeam = state.currentBidTeam;
  const aStatus = state.status;
  const cc = catColor[currentPlayer?.category] || "#f0b429";
  const displayPlayer = rollingPlayer || currentPlayer;
  const isActive = aStatus === "live" || aStatus === "paused";
  const isPicking = aStatus === "picking" || overlay === "picking";
  const soldTeam = soldInfo?.team;

  // Leading team for sidebar
  const leadingTeam = currentBidTeam
    ? auction.teams.find(t => t.id === currentBidTeam.id)
    : null;

  const soldCount = auction.players.filter(p => p.status === "sold").length;
  const totalCount = auction.players.length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;600;700;800;900&family=Barlow:wght@400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { overflow: hidden; background: #080a0f; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes stampIn { 0% { transform: scale(2.5) rotate(-15deg); opacity: 0; } 60% { transform: scale(0.9) rotate(-15deg); } 100% { transform: scale(1) rotate(-15deg); opacity: 1; } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.7; } }
        @keyframes bidFlash { 0% { color: #ffffff; transform: scale(1.15); } 100% { color: #f0b429; transform: scale(1); } }
        @keyframes glow { 0%,100% { text-shadow: 0 0 30px rgba(240,180,41,0.4); } 50% { text-shadow: 0 0 60px rgba(240,180,41,0.9), 0 0 100px rgba(240,180,41,0.3); } }
        @keyframes rollingPulse { 0%,100% { border-color: rgba(59,130,246,0.4); } 50% { border-color: rgba(59,130,246,0.9); } }
      `}</style>

      {/* Confetti canvas */}
      <canvas ref={canvasRef} style={{ position: "fixed", inset: 0, zIndex: 100, pointerEvents: "none", width: "100vw", height: "100vh" }} />

      {/* Background */}
      <BgPattern />

      {/* Main layout */}
      <div style={{ position: "relative", zIndex: 1, width: "100vw", height: "100vh", display: "grid", gridTemplateColumns: "1fr auto", gridTemplateRows: "auto 1fr auto" }}>

        {/* ── TOP BAR ── */}
        <div style={{ gridColumn: "1/-1", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 28px 10px", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          {/* Auction logo + name */}
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {auction.logo && (
              <img src={imgUrl(auction.logo)} alt="" style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover", border: "2px solid rgba(240,180,41,0.3)" }} />
            )}
            <div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 28, fontWeight: 900, color: "#f0b429", letterSpacing: "0.04em", lineHeight: 1 }}>{auction.name}</div>
              {auction.venue && <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>📍 {auction.venue}</div>}
            </div>
          </div>

          {/* Center: round + status */}
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ background: state.round1Complete ? "rgba(156,39,176,0.2)" : "rgba(59,130,246,0.2)", border: `1px solid ${state.round1Complete ? "rgba(156,39,176,0.5)" : "rgba(59,130,246,0.5)"}`, borderRadius: 20, padding: "4px 16px" }}>
              <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 14, fontWeight: 700, color: state.round1Complete ? "#c084fc" : "#60a5fa", letterSpacing: "0.06em" }}>
                {state.round1Complete ? "ROUND 2" : "ROUND 1"}
              </span>
            </div>
            <div style={{ display: "flex", gap: 16 }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 22, fontWeight: 800, color: "#22c55e" }}>{soldCount}</div>
                <div style={{ fontSize: 9, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Sold</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 22, fontWeight: 800, color: "rgba(255,255,255,0.5)" }}>{totalCount - soldCount}</div>
                <div style={{ fontSize: 9, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Left</div>
              </div>
            </div>
          </div>

          {/* Right: timer */}
          {isActive && <TimerRing seconds={timer} max={auction.timerSeconds || 30} size={90} />}
          {!isActive && <div style={{ width: 90 }} />}
        </div>

        {/* ── CENTER PLAYER AREA ── */}
        <div style={{ gridColumn: 1, gridRow: 2, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 28px", position: "relative" }}>

          {/* Waiting state */}
          {aStatus === "waiting" && !isPicking && !currentPlayer && (
            <div style={{ textAlign: "center", animation: "fadeIn 0.5s" }}>
              <div style={{ fontSize: 60, marginBottom: 16 }}>🏏</div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 42, fontWeight: 800, color: "#f0b429" }}>Auction Starting Soon</div>
              <div style={{ fontSize: 16, color: "rgba(255,255,255,0.4)", marginTop: 8 }}>{auction.name}</div>
            </div>
          )}

          {/* Picking / Rolling state */}
          {(isPicking || overlay === "picking") && displayPlayer && (
            <div style={{ textAlign: "center", animation: "fadeIn 0.3s" }}>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 600, color: "#3b82f6", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 20, animation: "pulse 1s ease-in-out infinite" }}>
                🎲 Randomly Picking...
              </div>
              <PlayerDisplay player={displayPlayer} locked={rollingLocked} currency={currency} overlay={null} />
            </div>
          )}

          {/* Active bidding state */}
          {isActive && currentPlayer && overlay !== "sold" && overlay !== "unsold" && (
            <div style={{ animation: "slideUp 0.4s ease both", width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 48, flexWrap: "wrap" }}>
              {/* Player card */}
              <PlayerDisplay player={currentPlayer} locked currency={currency} overlay={overlay} />

              {/* Bid info */}
              <div style={{ textAlign: "center", minWidth: 280 }}>
                <div style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 6 }}>Current Bid</div>
                <div key={currentBid} style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 96, fontWeight: 900, color: "#f0b429", lineHeight: 1, animation: "bidFlash 0.3s ease", letterSpacing: "-0.02em" }}>
                  {fmt(currentBid, currency)}
                </div>
                {currentBidTeam && (
                  <div style={{ marginTop: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                    <div style={{ width: 12, height: 12, borderRadius: "50%", background: currentBidTeam.color }} />
                    <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 24, fontWeight: 700, color: currentBidTeam.color }}>{currentBidTeam.name}</span>
                    <span style={{ fontSize: 13, color: "rgba(255,255,255,0.35)" }}>is leading</span>
                  </div>
                )}
                {!currentBidTeam && (
                  <div style={{ marginTop: 16, fontSize: 14, color: "rgba(255,255,255,0.3)" }}>No bids yet — base price</div>
                )}
                <div style={{ marginTop: 8, fontSize: 13, color: "rgba(255,255,255,0.3)" }}>
                  Base: {fmt(currentPlayer.baseValue, currency)}
                </div>
                <div style={{ marginTop: 16, display: "flex", justifyContent: "center" }}>
                  <button onClick={() => setShowInsights(true)} style={{ border: "1px solid rgba(240,180,41,0.35)", borderRadius: 999, background: "rgba(240,180,41,0.08)", color: "#f0b429", padding: "10px 18px", fontFamily: "'Barlow Condensed',sans-serif", fontWeight: 700, letterSpacing: "0.06em", cursor: "pointer" }}>
                    View team cash & bid details
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SOLD overlay */}
          {overlay === "sold" && soldInfo && (
            <div style={{ animation: "fadeIn 0.3s", textAlign: "center" }}>
              <div style={{ position: "relative", display: "inline-block" }}>
                <PlayerDisplay player={soldInfo.player} locked currency={currency} overlay="sold" />
                <SoldStamp />
              </div>
              <div style={{ marginTop: 20, fontFamily: "Barlow Condensed, sans-serif", fontSize: 28, fontWeight: 800, color: "#22c55e" }}>
                {fmt(soldInfo.price, currency)}
              </div>
              {soldTeam && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 8 }}>
                  <div style={{ width: 14, height: 14, borderRadius: "50%", background: soldInfo.team.color }} />
                  <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 32, fontWeight: 800, color: soldInfo.team.color }}>{soldInfo.team.name}</span>
                </div>
              )}
            </div>
          )}

          {/* UNSOLD overlay */}
          {overlay === "unsold" && currentPlayer && (
            <div style={{ animation: "fadeIn 0.3s", textAlign: "center" }}>
              <div style={{ position: "relative", display: "inline-block" }}>
                <PlayerDisplay player={currentPlayer} locked currency={currency} overlay="unsold" />
                <UnsoldStamp />
              </div>
              <div style={{ marginTop: 16, fontFamily: "Barlow Condensed, sans-serif", fontSize: 22, fontWeight: 700, color: "#64748b" }}>Goes to next round</div>
            </div>
          )}

          {/* Ended */}
          {overlay === "ended" && (
            <div style={{ textAlign: "center", animation: "slideUp 0.5s ease" }}>
              <div style={{ fontSize: 72, marginBottom: 16 }}>🏆</div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 56, fontWeight: 900, color: "#f0b429", letterSpacing: "0.04em" }}>Auction Complete!</div>
              <div style={{ fontSize: 18, color: "rgba(255,255,255,0.4)", marginTop: 12 }}>{soldCount} players sold · {auction.name}</div>
            </div>
          )}
        </div>

        {/* ── RIGHT SIDEBAR — Teams ── */}
        <div style={{ gridColumn: 2, gridRow: 2, width: 260, background: "rgba(0,0,0,0.4)", borderLeft: "1px solid rgba(255,255,255,0.07)", overflowY: "auto", padding: "16px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 4 }}>Teams</div>
          {[...auction.teams].sort((a, b) => a.purse - b.purse).map(team => {
            const isLeading = currentBidTeam?.id === team.id;
            return (
              <div key={team.id} style={{ background: isLeading ? `${team.color}20` : "rgba(255,255,255,0.04)", border: `1px solid ${isLeading ? team.color : "rgba(255,255,255,0.07)"}`, borderRadius: 10, padding: "10px 12px", transition: "all 0.3s" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  {team.logo
                    ? <img src={imgUrl(team.logo)} alt="" style={{ width: 28, height: 28, borderRadius: 6, objectFit: "cover" }} />
                    : <div style={{ width: 28, height: 28, borderRadius: 6, background: team.color, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Barlow Condensed, sans-serif", fontSize: 11, fontWeight: 800, color: "#fff" }}>{team.name.slice(0,2).toUpperCase()}</div>
                  }
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 800, color: isLeading ? team.color : "#f1f5f9", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{team.name}</div>
                    {isLeading && <div style={{ fontSize: 10, color: team.color, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>Leading bid</div>}
                  </div>
                  <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 11, color: "rgba(255,255,255,0.55)", fontWeight: 600 }}>{team.players.length} players</div>
                </div>
                <div style={{ height: 3, background: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.max(0, Math.round((1 - team.purse / auction.pointsBalance) * 100))}%`, background: team.color, borderRadius: 2, transition: "width 0.5s" }} />
                </div>
                <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Remaining</div>
                  <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 15, fontWeight: 900, color: "#f0b429" }}>{fmt(team.purse, currency)}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── BOTTOM BAR ── */}
        <div style={{ gridColumn: "1/-1", gridRow: 3, borderTop: "1px solid rgba(255,255,255,0.07)", background: "rgba(0,0,0,0.5)", padding: "10px 28px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* Sponsors */}
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {auction.sponsors.length > 0 && (
              <>
                <div style={{ fontSize: 9, color: "rgba(255,255,255,0.25)", textTransform: "uppercase", letterSpacing: "0.12em" }}>Powered by</div>
                {auction.sponsors.map(s => (
                  <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {s.logo
                      ? <img src={imgUrl(s.logo)} alt="" style={{ height: 28, maxWidth: 80, objectFit: "contain", filter: "brightness(0.9)" }} />
                      : <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 14, fontWeight: 700, color: "rgba(255,255,255,0.5)" }}>{s.name}</span>
                    }
                  </div>
                ))}
              </>
            )}
          </div>

          {/* Center: recent sale */}
          {state.soldLog?.[0] && (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Last sold</div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 14, fontWeight: 700, color: "#f1f5f9" }}>{state.soldLog[0].player?.name}</div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>→</div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 14, fontWeight: 700, color: state.soldLog[0].team?.color || "#f0b429" }}>{state.soldLog[0].team?.name}</div>
              <div style={{ fontSize: 12, color: "#f0b429", fontFamily: "Barlow Condensed, sans-serif", fontWeight: 700 }}>@ {fmt(state.soldLog[0].price, currency)}</div>
            </div>
          )}

          {/* Right: live stream link */}
          {auction.liveStreamUrl && (
            <a href={auction.liveStreamUrl} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: "#22c55e", fontFamily: "Barlow Condensed, sans-serif", fontWeight: 700, textDecoration: "none" }}>
              📺 {auction.liveStreamPlatform || "Watch Live"}
            </a>
          )}
          {!auction.liveStreamUrl && <div />}
        </div>

        {showInsights && (
          <TeamInsightsModal
            auction={auction}
            state={state}
            currentBid={currentBid}
            currentBidTeam={currentBidTeam}
            currency={currency}
            onClose={() => setShowInsights(false)}
          />
        )}

      </div>
    </>
  );
}

// ── Player display card ────────────────────────────────────────────────────────
function PlayerDisplay({ player, locked, currency, overlay }) {
  if (!player) return null;
  const cc = catColor[player.category] || "#607D8B";
  return (
    <div style={{ width: "100%", maxWidth: 960, display: "grid", gridTemplateColumns: "minmax(300px, 360px) 1fr", gap: 32, alignItems: "center", justifyContent: "center", padding: "14px 0" }}>
      <div style={{ position: "relative", display: "flex", justifyContent: "center" }}>
        <div style={{
          width: 380, height: 380, borderRadius: "50%",
          border: `10px solid ${overlay === "sold" ? "#22c55e" : overlay === "unsold" ? "#64748b" : locked ? cc : "rgba(255,255,255,0.18)"}`,
          overflow: "hidden", background: `${cc}20`,
          boxShadow: locked && !overlay ? `0 0 70px ${cc}55` : "0 0 40px rgba(0,0,0,0.2)",
          transition: "border-color 0.3s, box-shadow 0.3s",
          animation: !locked ? "rollingPulse 0.5s ease-in-out infinite" : "none",
        }}>
          {player.photo
            ? <img src={imgUrl(player.photo)} alt={player.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Barlow Condensed, sans-serif", fontSize: 120, fontWeight: 900, color: cc }}>
                {player.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
              </div>
          }
        </div>
        {player.jerseyNumber && (
          <div style={{ position: "absolute", top: 18, right: "calc(50% - 190px)", background: "rgba(0,0,0,0.55)", color: "#fff", borderRadius: 22, padding: "12px 18px", fontSize: 20, fontWeight: 800, letterSpacing: "0.04em", textShadow: "0 0 12px rgba(0,0,0,0.4)" }}>
            #{player.jerseyNumber}
          </div>
        )}
      </div>

      <div style={{ position: "relative", padding: 24, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 34, backdropFilter: "blur(20px)", boxShadow: "0 30px 90px rgba(0,0,0,0.25)" }}>
        <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 56, fontWeight: 900, color: "#f1f5f9", lineHeight: 1.02, letterSpacing: "0.02em" }}>{player.name}</div>
        {player.jerseyName && <div style={{ marginTop: 6, fontSize: 18, color: "rgba(255,255,255,0.45)", fontFamily: "Barlow, sans-serif" }}>{player.jerseyName}</div>}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14, marginTop: 28 }}>
          <DetailItem label="Batting" value={player.battingStyle || "—"} />
          <DetailItem label="Bowling" value={player.bowlingStyle || "—"} />
          <DetailItem label="Jersey" value={player.jerseyNumber ? `#${player.jerseyNumber}` : "—"} />
        </div>

        <div style={{ marginTop: 28, display: "flex", gap: 12, flexWrap: "wrap" }}>
          {player.jerseyNumber && <Badge label={`#${player.jerseyNumber}`} color={cc} />}
        </div>
      </div>
    </div>
  );
}

function DetailItem({ label, value }) {
  return (
    <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 22, padding: "14px 16px" }}>
      <div style={{ fontSize: 10, color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 18, color: "#f8fafc", fontWeight: 700, lineHeight: 1.2 }}>{value}</div>
    </div>
  );
}

function Badge({ label, color }) {
  return (
    <div style={{ background: `${color}22`, color, border: `1px solid ${color}44`, borderRadius: 999, padding: "8px 16px", fontSize: 13, fontWeight: 700, letterSpacing: "0.05em" }}>{label}</div>
  );
}

function TeamInsightsModal({ auction, state, currentBid, currentBidTeam, currency, onClose }) {
  const topCashTeam = auction.teams.reduce((best, team) => !best || team.purse > best.purse ? team : best, null);
  const lowCashTeam = auction.teams.reduce((best, team) => !best || team.purse < best.purse ? team : best, null);
  const highestSold = (state.soldLog || []).reduce((best, log) => !best || (log.price || 0) > (best.price || 0) ? log : best, null);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 980, maxHeight: "90vh", overflowY: "auto", background: "rgba(15,23,42,0.98)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 24, padding: 28, boxShadow: "0 30px 90px rgba(0,0,0,0.6)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 24 }}>
          <div>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 34, fontWeight: 900, color: "#f0b429" }}>Team cash & bid insights</div>
            <div style={{ fontSize: 14, color: "rgba(255,255,255,0.55)", marginTop: 6 }}>Live auction details by team, updated in real time.</div>
          </div>
          <button onClick={onClose} style={{ border: "1px solid rgba(255,255,255,0.12)", borderRadius: 999, background: "rgba(255,255,255,0.06)", color: "#f8fafc", padding: "10px 18px", cursor: "pointer", fontWeight: 700 }}>Close</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
          <div style={{ padding: 20, borderRadius: 20, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 10 }}>Current leader</div>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 24, fontWeight: 800, color: currentBidTeam?.color || "#f0b429" }}>{currentBidTeam?.name || "No bids yet"}</div>
            <div style={{ marginTop: 8, fontSize: 14, color: "rgba(255,255,255,0.45)" }}>Bid amount</div>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 28, fontWeight: 900, color: "#f0b429" }}>{currentBid ? fmt(currentBid, currency) : "—"}</div>
          </div>

          <div style={{ padding: 20, borderRadius: 20, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 10 }}>Highest sale</div>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 24, fontWeight: 800, color: "#22c55e" }}>{highestSold ? fmt(highestSold.price, currency) : "—"}</div>
            {highestSold?.team && <div style={{ marginTop: 8, fontSize: 14, color: "rgba(255,255,255,0.45)" }}>Team: {highestSold.team.name}</div>}
            {highestSold?.player && <div style={{ marginTop: 4, fontSize: 14, color: "rgba(255,255,255,0.45)" }}>Player: {highestSold.player.name}</div>}
          </div>
        </div>

        <div style={{ display: "grid", gap: 14 }}>
          {auction.teams.sort((a, b) => b.purse - a.purse).map(team => (
            <div key={team.id} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 14, padding: 18, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 18 }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 10, background: team.color, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: "Barlow Condensed, sans-serif", fontWeight: 800 }}>{team.name.slice(0, 2).toUpperCase()}</div>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: "#f8fafc" }}>{team.name}</div>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)" }}>{team.players.length} players</div>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                  <div style={{ padding: 12, borderRadius: 16, background: "rgba(255,255,255,0.04)" }}>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.45)", textTransform: "uppercase", marginBottom: 6 }}>Remaining cash</div>
                    <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 22, fontWeight: 900, color: "#f0b429" }}>{fmt(team.purse, currency)}</div>
                  </div>
                  <div style={{ padding: 12, borderRadius: 16, background: "rgba(255,255,255,0.04)" }}>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.45)", textTransform: "uppercase", marginBottom: 6 }}>Spent</div>
                    <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 22, fontWeight: 900, color: "#38bdf8" }}>{fmt((auction.pointsBalance || 0) - team.purse, currency)}</div>
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", alignItems: "flex-end", minWidth: 120 }}>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Budget used</div>
                <div style={{ width: 100, height: 10, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                  <div style={{ width: `${Math.min(100, Math.round(((auction.pointsBalance || 0) - team.purse) / (auction.pointsBalance || 1) * 100))}%`, height: "100%", background: team.color }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
