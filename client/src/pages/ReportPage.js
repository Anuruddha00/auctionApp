import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { apiFetch, formatPts, CURRENCIES } from "../api";
import { Avatar, Spinner } from "../components/UI";

const catColor = {
  "Batter":"#2196F3","Bowler":"#4CAF50","All-Rounder":"#FF9800",
  "Wicket-Keeper":"#9C27B0","Fast Bowler":"#e63946","Spin Bowler":"#00BCD4",
  "Opening Batter":"#1565C0","Middle Order":"#0288d1","Finisher":"#F06292"
};

function SectionHead({ title, count, color = "#f0b429" }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, marginTop: 28 }}>
      <div style={{ width: 4, height: 22, borderRadius: 2, background: color, flexShrink: 0 }} />
      <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 800, color: "#f1f5f9" }}>{title}</div>
      {count !== undefined && (
        <div style={{ background: color + "22", color, borderRadius: 20, padding: "2px 10px", fontSize: 12, fontWeight: 700, border: `1px solid ${color}44` }}>{count}</div>
      )}
    </div>
  );
}

function StatPill({ label, value, accent }) {
  return (
    <div style={{ background: accent ? "rgba(240,180,41,0.1)" : "rgba(255,255,255,0.04)", border: `1px solid ${accent ? "rgba(240,180,41,0.25)" : "rgba(255,255,255,0.07)"}`, borderRadius: 12, padding: "12px 16px", minWidth: 110 }}>
      <div style={{ fontSize: 10, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 800, color: accent ? "#f0b429" : "#f1f5f9" }}>{value}</div>
    </div>
  );
}

export default function ReportPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [auction, setAuction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [auctionState, setAuctionState] = useState(null);
  const [activeTab, setActiveTab] = useState("summary");

  useEffect(() => {
    apiFetch(`/auctions/${id}`)
      .then(({ auction, state }) => { setAuction(auction); setAuctionState(state); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  const exportExcel = useCallback(() => {
    if (!auction) return;
    const currency = auction.currency || "LKR";
    const fmt = (n) => formatPts(n, currency);
    const wb = XLSX.utils.book_new();

    const soldPlayers = auction.players.filter(p => p.status === "sold");
    const unsoldPlayers = auction.players.filter(p => p.status === "unsold");
    const totalSold = soldPlayers.reduce((a, p) => a + (p.soldPrice || 0), 0);

    // Sheet 1 — Summary
    const ws1 = XLSX.utils.aoa_to_sheet([
      ["AUCTION REPORT", auction.name],
      ["Date", auction.date || "—"],
      ["Venue", auction.venue || "—"],
      ["Currency", currency],
      [],
      ["OVERVIEW"],
      ["Total Players", auction.players.length],
      ["Sold Players", soldPlayers.length],
      ["Unsold Players", unsoldPlayers.length],
      ["Total Teams", auction.teams.length],
      ["Total Amount Sold", fmt(totalSold)],
      [],
      ["TEAM PURSE SUMMARY"],
      ["Team", "Allocated", "Spent", "Remaining", "Players Bought"],
      ...auction.teams.map(t => [t.name, fmt(auction.pointsBalance), fmt(t.spent), fmt(t.purse), t.players.length]),
    ]);
    ws1["!cols"] = [24, 20, 18, 18, 14].map(w => ({ wch: w }));
    XLSX.utils.book_append_sheet(wb, ws1, "Summary");

    // Sheet 2 — Sold Players
    const ws2 = XLSX.utils.aoa_to_sheet([
      ["#","Player Name","Category","Base Value","Sold Price","Multiplier","Team","Jersey No","Jersey Name","Jersey Size","Trouser","Mobile","Age"],
      ...soldPlayers.sort((a,b)=>(b.soldPrice||0)-(a.soldPrice||0)).map((p, i) => {
        const team = auction.teams.find(t => t.id === p.soldTo);
        const mult = p.baseValue > 0 ? ((p.soldPrice||0)/p.baseValue).toFixed(1)+"x" : "—";
        return [i+1, p.name, p.category, fmt(p.baseValue), fmt(p.soldPrice), mult, team?.name||"—", p.jerseyNumber||"—", p.jerseyName||"—", p.jerseySize||"—", p.trouserSize||"—", p.mobile||"—", p.age||"—"];
      }),
      [],
      ["TOTAL", "", "", fmt(soldPlayers.reduce((a,p)=>a+(p.baseValue||0),0)), fmt(totalSold)],
    ]);
    ws2["!cols"] = [4,22,16,14,14,10,20,10,16,12,10,14,6].map(w=>({wch:w}));
    XLSX.utils.book_append_sheet(wb, ws2, "Sold Players");

    // Sheet 3 — Unsold Players
    const ws3 = XLSX.utils.aoa_to_sheet([
      ["#","Player Name","Category","Base Value","Jersey No","Mobile","Age","Decision"],
      ...unsoldPlayers.map((p, i) => [i+1, p.name, p.category, fmt(p.baseValue), p.jerseyNumber||"—", p.mobile||"—", p.age||"—", "Unsold (in queue)"]),
      ...(auction.players.filter(p=>p.status==="final_unsold").map((p, i) => [unsoldPlayers.length+i+1, p.name, p.category, fmt(p.baseValue), p.jerseyNumber||"—", p.mobile||"—", p.age||"—", "🚫 Final Unsold"])),
    ]);
    ws3["!cols"] = [4,22,16,14,10,14,6].map(w=>({wch:w}));
    XLSX.utils.book_append_sheet(wb, ws3, "Unsold Players");

    // Sheet 4 — Team Squads
    const rows = [];
    auction.teams.forEach(team => {
      rows.push([`TEAM: ${team.name.toUpperCase()}`]);
      rows.push(["Player","Category","Base Value","Sold Price","Multiplier","Jersey No"]);
      auction.players.filter(p=>p.soldTo===team.id).forEach(p => {
        const mult = p.baseValue > 0 ? ((p.soldPrice||0)/p.baseValue).toFixed(1)+"x" : "—";
        rows.push([p.name, p.category, fmt(p.baseValue), fmt(p.soldPrice), mult, p.jerseyNumber||"—"]);
      });
      rows.push(["Total Spent","","",fmt(team.spent)]);
      rows.push(["Remaining","","",fmt(team.purse)]);
      rows.push([]);
    });
    const ws4 = XLSX.utils.aoa_to_sheet(rows);
    ws4["!cols"] = [22,16,14,14,10,10].map(w=>({wch:w}));
    XLSX.utils.book_append_sheet(wb, ws4, "Team Squads");

    XLSX.writeFile(wb, `${auction.name.replace(/[^a-zA-Z0-9]/g,"_")}_Report.xlsx`);
  }, [auction]);

  const exportPDF = useCallback(() => { window.print(); }, []);

  if (loading) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", background:"#0a0c10" }}>
      <Spinner />
    </div>
  );
  if (!auction) return <div style={{ color:"#fff", padding:40 }}>Auction not found</div>;

  const currency = auction.currency || "LKR";
  const fmt = (n) => formatPts(n, currency);
  const sym = CURRENCIES[currency]?.symbol || "Rs";

  const soldPlayers = auction.players.filter(p => p.status === "sold");
  const unsoldPlayers = auction.players.filter(p => p.status === "unsold");
  const finalUnsoldPlayers = auction.players.filter(p => p.status === "final_unsold");
  const totalSoldValue = soldPlayers.reduce((a, p) => a + (p.soldPrice || 0), 0);
  const totalBaseValue = soldPlayers.reduce((a, p) => a + (p.baseValue || 0), 0);

  const TABS = [
    { id: "summary",  label: "📊 Summary" },
    { id: "sold",     label: `🔨 Sold (${soldPlayers.length})` },
    { id: "unsold",   label: `❌ Unsold (${unsoldPlayers.length + finalUnsoldPlayers.length})` },
    { id: "teams",    label: `🏏 Teams (${auction.teams.length})` },
  ];

  const thStyle = { textAlign:"left", padding:"10px 14px", fontSize:10, color:"#64748b", textTransform:"uppercase", letterSpacing:"0.08em", fontWeight:500, borderBottom:"1px solid rgba(255,255,255,0.07)" };
  const tdStyle = { padding:"10px 14px" };

  return (
    <>
      <style>{`
        @media print {
          .no-print { display:none !important; }
          body { background:white !important; color:black !important; }
          @page { margin:1.5cm; size:A4; }
        }
        @keyframes spin { to { transform:rotate(360deg); } }
      `}</style>

      <div style={{ minHeight:"100vh", background:"#0a0c10" }}>

        {/* ── Top bar ── */}
        <div className="no-print" style={{ background:"#111318", borderBottom:"1px solid rgba(255,255,255,0.08)", padding:"0 2rem", position:"sticky", top:0, zIndex:50 }}>
          <div style={{ maxWidth:1100, margin:"0 auto", height:58, display:"flex", alignItems:"center", gap:12 }}>
            <button onClick={() => navigate(`/auction/${id}`)} style={{ background:"none", border:"none", color:"#64748b", cursor:"pointer", fontSize:20, padding:4 }}>←</button>
            <div style={{ flex:1 }}>
              <div style={{ fontFamily:"Barlow Condensed, sans-serif", fontSize:17, fontWeight:800, color:"#f1f5f9" }}>{auction.name}</div>
              <div style={{ fontSize:11, color:"#64748b" }}>Auction Report · {sym} {currency}</div>
            </div>
            <button onClick={exportExcel}
              style={{ display:"flex", alignItems:"center", gap:7, background:"rgba(34,197,94,0.12)", border:"1px solid rgba(34,197,94,0.3)", color:"#22c55e", borderRadius:8, padding:"7px 16px", fontFamily:"Barlow Condensed, sans-serif", fontSize:13, fontWeight:700, cursor:"pointer" }}>
              📥 Download Excel
            </button>
            <button onClick={exportPDF}
              style={{ display:"flex", alignItems:"center", gap:7, background:"rgba(239,68,68,0.12)", border:"1px solid rgba(239,68,68,0.3)", color:"#ef4444", borderRadius:8, padding:"7px 16px", fontFamily:"Barlow Condensed, sans-serif", fontSize:13, fontWeight:700, cursor:"pointer" }}>
              🖨️ Print / PDF
            </button>
          </div>
        </div>

        <div style={{ maxWidth:1100, margin:"0 auto", padding:"1.5rem 2rem" }}>

          {/* ── Tabs ── */}
          <div className="no-print" style={{ display:"flex", gap:4, background:"rgba(255,255,255,0.05)", borderRadius:12, padding:4, marginBottom:24 }}>
            {TABS.map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                style={{ flex:1, padding:"9px 8px", borderRadius:8, border:"none", fontFamily:"Barlow, sans-serif", fontSize:13, fontWeight:500, cursor:"pointer", background:activeTab===t.id?"#fff":"transparent", color:activeTab===t.id?"#000":"#94a3b8", transition:"all 0.15s", whiteSpace:"nowrap" }}>
                {t.label}
              </button>
            ))}
          </div>

          {/* ── SUMMARY ── */}
          {activeTab === "summary" && (
            <div>
              {/* Round status banner */}
              {(() => {
                const r1done = auctionState?.round1Complete;
                const round = auctionState?.round || 1;
                const nominated = auctionState?.nominatedIds?.length || 0;
                const total = auction.players.length;
                return (
                  <div style={{ background: r1done ? "rgba(156,39,176,0.1)" : "rgba(59,130,246,0.08)", border: `1px solid ${r1done ? "rgba(156,39,176,0.3)" : "rgba(59,130,246,0.2)"}`, borderRadius: 12, padding: "12px 18px", marginBottom: 20, display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                    <div style={{ fontSize: 28 }}>{r1done ? "🔄" : "1️⃣"}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 700, color: r1done ? "#9C27B0" : "#3b82f6" }}>
                        {r1done ? `Round 2 in progress` : `Round 1 in progress`}
                      </div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                        {r1done
                          ? `Round 1 completed · ${unsoldPlayers.length} player${unsoldPlayers.length !== 1 ? "s" : ""} re-entering auction`
                          : `${nominated} of ${total} players nominated so far`}
                      </div>
                    </div>
                    {!r1done && (
                      <div style={{ fontSize: 11, color: "#64748b", background: "rgba(255,255,255,0.05)", borderRadius: 8, padding: "6px 12px", textAlign: "center" }}>
                        <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 700, color: "#3b82f6" }}>{total - nominated}</div>
                        <div>remaining in Round 1</div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <SectionHead title="Overview" />
              <div style={{ display:"flex", gap:10, flexWrap:"wrap", marginBottom:28 }}>
                <StatPill label="Total Players" value={auction.players.length} />
                <StatPill label="Sold" value={soldPlayers.length} accent />
                <StatPill label="Unsold" value={unsoldPlayers.length} />
                <StatPill label="Teams" value={auction.teams.length} />
                <StatPill label="Total Sold Value" value={fmt(totalSoldValue)} accent />
                <StatPill label="Total Base Value" value={fmt(totalBaseValue)} />
                {finalUnsoldPlayers.length > 0 && <StatPill label="Final Unsold" value={finalUnsoldPlayers.length} />}
              </div>

              <SectionHead title="Auction Info" />
              <div style={{ background:"#111318", border:"1px solid rgba(255,255,255,0.07)", borderRadius:14, padding:20, marginBottom:28 }}>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:14 }}>
                  {[
                    { label:"Auction Name",    val:auction.name },
                    { label:"Date",            val:auction.date||"—" },
                    { label:"Time",            val:auction.time||"—" },
                    { label:"Venue",           val:auction.venue||"—" },
                    { label:"Currency",        val:`${sym} ${currency}` },
                    { label:"Points per Team", val:fmt(auction.pointsBalance) },
                    { label:"Minimum Bid",     val:fmt(auction.minimumBid) },
                    { label:"Bid Increment",   val:fmt(auction.bidIncrement) },
                  ].map(i => (
                    <div key={i.label}>
                      <div style={{ fontSize:10, color:"#64748b", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:3 }}>{i.label}</div>
                      <div style={{ fontSize:13, fontWeight:500, color:"#f1f5f9" }}>{i.val}</div>
                    </div>
                  ))}
                </div>
              </div>

              <SectionHead title="Team Purse Summary" />
              <div style={{ background:"#111318", border:"1px solid rgba(255,255,255,0.07)", borderRadius:14, overflow:"hidden" }}>
                <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                  <thead>
                    <tr style={{ background:"rgba(255,255,255,0.04)" }}>
                      {["Team","Points Allocated","Spent","Remaining","Players Bought"].map(h => (
                        <th key={h} style={thStyle}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...auction.teams].sort((a,b)=>b.spent-a.spent).map(team => (
                      <tr key={team.id} style={{ borderBottom:"1px solid rgba(255,255,255,0.05)" }}
                        onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.03)"}
                        onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                        <td style={tdStyle}>
                          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                            <div style={{ width:10, height:10, borderRadius:"50%", background:team.color }} />
                            <Avatar src={team.logo} name={team.name} size={26} radius={6} />
                            <span style={{ color:"#f1f5f9", fontWeight:600 }}>{team.name}</span>
                          </div>
                        </td>
                        <td style={{ ...tdStyle, color:"#94a3b8" }}>{fmt(auction.pointsBalance)}</td>
                        <td style={{ ...tdStyle, color:"#f0b429", fontWeight:700, fontFamily:"Barlow Condensed, sans-serif", fontSize:14 }}>{fmt(team.spent)}</td>
                        <td style={tdStyle}>
                          <span style={{ color:team.purse < auction.pointsBalance*0.2 ? "#ef4444":"#22c55e", fontWeight:600 }}>{fmt(team.purse)}</span>
                        </td>
                        <td style={{ ...tdStyle, color:"#94a3b8" }}>{team.players.length}</td>
                      </tr>
                    ))}
                    <tr style={{ background:"rgba(240,180,41,0.06)", borderTop:"1px solid rgba(240,180,41,0.2)" }}>
                      <td style={{ ...tdStyle, fontWeight:700, color:"#f0b429", fontFamily:"Barlow Condensed, sans-serif", fontSize:14 }}>TOTAL</td>
                      <td style={{ ...tdStyle, color:"#64748b" }}>{fmt(auction.pointsBalance*auction.teams.length)}</td>
                      <td style={{ ...tdStyle, color:"#f0b429", fontWeight:800, fontFamily:"Barlow Condensed, sans-serif", fontSize:14 }}>{fmt(totalSoldValue)}</td>
                      <td style={{ ...tdStyle, color:"#64748b" }}>—</td>
                      <td style={{ ...tdStyle, color:"#f0b429", fontWeight:700 }}>{soldPlayers.length}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── SOLD PLAYERS ── */}
          {activeTab === "sold" && (
            <div>
              <SectionHead title="Sold Players" count={soldPlayers.length} color="#22c55e" />
              {soldPlayers.length === 0
                ? <div style={{ textAlign:"center", padding:"3rem", color:"#64748b" }}>No players sold yet</div>
                : (
                  <div style={{ background:"#111318", border:"1px solid rgba(255,255,255,0.07)", borderRadius:14, overflow:"hidden" }}>
                    <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                      <thead>
                        <tr style={{ background:"rgba(255,255,255,0.04)" }}>
                          {["#","Player","Category","Base Value","Sold Price","Multiplier","Team"].map(h=><th key={h} style={thStyle}>{h}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {[...soldPlayers].sort((a,b)=>(b.soldPrice||0)-(a.soldPrice||0)).map((p, i) => {
                          const team = auction.teams.find(t => t.id === p.soldTo);
                          const mult = p.baseValue > 0 ? ((p.soldPrice||0)/p.baseValue).toFixed(1) : "—";
                          const cc = catColor[p.category] || "#607D8B";
                          return (
                            <tr key={p.id} style={{ borderBottom:"1px solid rgba(255,255,255,0.05)" }}
                              onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.03)"}
                              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                              <td style={{ ...tdStyle, color:"#64748b" }}>{i+1}</td>
                              <td style={tdStyle}>
                                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                                  <Avatar src={p.photo} name={p.name} size={30} radius={6} />
                                  <div>
                                    <div style={{ color:"#f1f5f9", fontWeight:600 }}>{p.name}</div>
                                    {p.jerseyNumber && <div style={{ fontSize:10, color:"#64748b" }}>#{p.jerseyNumber} · {p.jerseyName}</div>}
                                  </div>
                                </div>
                              </td>
                              <td style={tdStyle}><span style={{ background:cc+"22", color:cc, borderRadius:4, padding:"2px 8px", fontSize:11, fontWeight:600 }}>{p.category}</span></td>
                              <td style={{ ...tdStyle, color:"#94a3b8", fontFamily:"Barlow Condensed, sans-serif" }}>{fmt(p.baseValue)}</td>
                              <td style={{ ...tdStyle, color:"#f0b429", fontWeight:700, fontFamily:"Barlow Condensed, sans-serif", fontSize:14 }}>{fmt(p.soldPrice)}</td>
                              <td style={tdStyle}>
                                <span style={{ background:mult>=2?"rgba(239,68,68,0.15)":mult>=1.5?"rgba(240,180,41,0.15)":"rgba(34,197,94,0.15)", color:mult>=2?"#ef4444":mult>=1.5?"#f0b429":"#22c55e", borderRadius:4, padding:"2px 8px", fontSize:11, fontWeight:700 }}>
                                  {mult}×
                                </span>
                              </td>
                              <td style={tdStyle}>
                                {team && <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                                  <div style={{ width:8, height:8, borderRadius:"50%", background:team.color }} />
                                  <span style={{ color:team.color, fontWeight:600 }}>{team.name}</span>
                                </div>}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr style={{ background:"rgba(240,180,41,0.06)", borderTop:"1px solid rgba(240,180,41,0.2)" }}>
                          <td colSpan={3} style={{ ...tdStyle, fontFamily:"Barlow Condensed, sans-serif", fontSize:14, fontWeight:700, color:"#f0b429" }}>TOTAL</td>
                          <td style={{ ...tdStyle, color:"#94a3b8", fontFamily:"Barlow Condensed, sans-serif" }}>{fmt(totalBaseValue)}</td>
                          <td style={{ ...tdStyle, color:"#f0b429", fontWeight:800, fontFamily:"Barlow Condensed, sans-serif", fontSize:14 }}>{fmt(totalSoldValue)}</td>
                          <td colSpan={2} />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )
              }
            </div>
          )}

          {/* ── UNSOLD PLAYERS ── */}
          {activeTab === "unsold" && (
            <div>
              <SectionHead title="Unsold Players" count={unsoldPlayers.length} color="#ef4444" />
              {!auctionState?.round1Complete && unsoldPlayers.length === 0 && (
                <div style={{ background:"rgba(59,130,246,0.08)", border:"1px solid rgba(59,130,246,0.2)", borderRadius:12, padding:"16px 20px", marginBottom:16, display:"flex", alignItems:"center", gap:12 }}>
                  <div style={{ fontSize:22 }}>ℹ️</div>
                  <div style={{ fontSize:13, color:"#94a3b8" }}>Unsold players will appear here once <strong style={{ color:"#3b82f6" }}>Round 1 is complete</strong>. Currently {auctionState?.nominatedIds?.length || 0} of {auction.players.length} players have been nominated.</div>
                </div>
              )}
              {unsoldPlayers.length === 0 && auctionState?.round1Complete
                ? <div style={{ textAlign:"center", padding:"3rem", color:"#64748b" }}>🎉 All players were sold!</div>
                : (
                  <div style={{ background:"#111318", border:"1px solid rgba(255,255,255,0.07)", borderRadius:14, overflow:"hidden" }}>
                    <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                      <thead>
                        <tr style={{ background:"rgba(255,255,255,0.04)" }}>
                          {["#","Player","Category","Base Value","Jersey No","Mobile","Age"].map(h=><th key={h} style={thStyle}>{h}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {unsoldPlayers.map((p, i) => {
                          const cc = catColor[p.category] || "#607D8B";
                          return (
                            <tr key={p.id} style={{ borderBottom:"1px solid rgba(255,255,255,0.05)" }}
                              onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.03)"}
                              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                              <td style={{ ...tdStyle, color:"#64748b" }}>{i+1}</td>
                              <td style={tdStyle}>
                                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                                  <Avatar src={p.photo} name={p.name} size={30} radius={6} />
                                  <span style={{ color:"#f1f5f9", fontWeight:600 }}>{p.name}</span>
                                </div>
                              </td>
                              <td style={tdStyle}><span style={{ background:cc+"22", color:cc, borderRadius:4, padding:"2px 8px", fontSize:11, fontWeight:600 }}>{p.category}</span></td>
                              <td style={{ ...tdStyle, color:"#94a3b8", fontFamily:"Barlow Condensed, sans-serif" }}>{fmt(p.baseValue)}</td>
                              <td style={{ ...tdStyle, color:"#94a3b8" }}>{p.jerseyNumber||"—"}</td>
                              <td style={{ ...tdStyle, color:"#94a3b8" }}>{p.mobile||"—"}</td>
                              <td style={{ ...tdStyle, color:"#94a3b8" }}>{p.age||"—"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )
              }
            </div>
          )}

          {/* Final Unsold — unsold after both rounds */}
          {activeTab === "unsold" && finalUnsoldPlayers.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <SectionHead title="Final Unsold (both rounds)" count={finalUnsoldPlayers.length} color="#64748b" />
              <div style={{ background:"rgba(239,68,68,0.05)", border:"1px solid rgba(239,68,68,0.15)", borderRadius:14, overflow:"hidden" }}>
                <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                  <thead>
                    <tr style={{ background:"rgba(255,255,255,0.03)" }}>
                      {["#","Player","Category","Base Value","Jersey No","Mobile","Age","Decision"].map(h=><th key={h} style={thStyle}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {finalUnsoldPlayers.map((p, i) => {
                      const cc = catColor[p.category] || "#607D8B";
                      return (
                        <tr key={p.id} style={{ borderBottom:"1px solid rgba(255,255,255,0.04)", opacity:0.7 }}>
                          <td style={{ ...tdStyle, color:"#64748b" }}>{i+1}</td>
                          <td style={tdStyle}>
                            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                              <Avatar src={p.photo} name={p.name} size={28} radius={6} />
                              <span style={{ color:"#94a3b8", fontWeight:600 }}>{p.name}</span>
                            </div>
                          </td>
                          <td style={tdStyle}><span style={{ background:cc+"22", color:cc, borderRadius:4, padding:"2px 8px", fontSize:11, fontWeight:600 }}>{p.category}</span></td>
                          <td style={{ ...tdStyle, color:"#64748b", fontFamily:"Barlow Condensed, sans-serif" }}>{fmt(p.baseValue)}</td>
                          <td style={{ ...tdStyle, color:"#64748b" }}>{p.jerseyNumber||"—"}</td>
                          <td style={{ ...tdStyle, color:"#64748b" }}>{p.mobile||"—"}</td>
                          <td style={{ ...tdStyle, color:"#64748b" }}>{p.age||"—"}</td>
                          <td style={tdStyle}><span style={{ background:"rgba(100,116,139,0.15)", color:"#64748b", borderRadius:4, padding:"2px 8px", fontSize:11, fontWeight:600 }}>🚫 Final Unsold</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── TEAMS ── */}
          {activeTab === "teams" && (
            <div>
              {auction.teams.length === 0
                ? <div style={{ textAlign:"center", padding:"3rem", color:"#64748b" }}>No teams added</div>
                : auction.teams.map(team => {
                  const teamPlayers = auction.players.filter(p => p.soldTo === team.id);
                  const pct = auction.pointsBalance > 0 ? Math.min(100, Math.round(team.spent/auction.pointsBalance*100)) : 0;
                  return (
                    <div key={team.id} style={{ background:"#111318", border:`1px solid ${team.color}33`, borderRadius:16, overflow:"hidden", marginBottom:20, borderLeft:`4px solid ${team.color}` }}>
                      {/* Team header */}
                      <div style={{ padding:"16px 20px", borderBottom:"1px solid rgba(255,255,255,0.07)", display:"flex", alignItems:"center", gap:14, flexWrap:"wrap" }}>
                        <Avatar src={team.logo} name={team.name} size={44} radius={10} style={{ border:`2px solid ${team.color}` }} />
                        <div style={{ flex:1 }}>
                          <div style={{ fontFamily:"Barlow Condensed, sans-serif", fontSize:20, fontWeight:800, color:"#f1f5f9" }}>{team.name}</div>
                          {team.description && <div style={{ fontSize:12, color:"#64748b", marginTop:2 }}>{team.description}</div>}
                        </div>
                        <div style={{ display:"flex", gap:16, flexWrap:"wrap" }}>
                          {[
                            { label:"Players", val:teamPlayers.length },
                            { label:"Spent",   val:fmt(team.spent), accent:true },
                            { label:"Remaining", val:fmt(team.purse) },
                          ].map(s => (
                            <div key={s.label} style={{ textAlign:"right" }}>
                              <div style={{ fontSize:9, color:"#64748b", textTransform:"uppercase", letterSpacing:"0.1em" }}>{s.label}</div>
                              <div style={{ fontFamily:"Barlow Condensed, sans-serif", fontSize:16, fontWeight:700, color:s.accent?"#f0b429":"#f1f5f9" }}>{s.val}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                      {/* Purse bar */}
                      <div style={{ padding:"8px 20px", background:"rgba(0,0,0,0.15)", display:"flex", alignItems:"center", gap:10 }}>
                        <div style={{ flex:1, height:5, background:"rgba(255,255,255,0.07)", borderRadius:3, overflow:"hidden" }}>
                          <div style={{ height:"100%", width:`${pct}%`, background:team.color, borderRadius:3 }} />
                        </div>
                        <div style={{ fontSize:11, color:team.color, fontWeight:600, minWidth:36 }}>{pct}% spent</div>
                      </div>
                      {/* Squad table */}
                      {teamPlayers.length === 0
                        ? <div style={{ padding:"1.5rem", textAlign:"center", color:"#4a5568", fontSize:13 }}>No players acquired</div>
                        : (
                          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                            <thead>
                              <tr style={{ background:"rgba(255,255,255,0.03)" }}>
                                {["#","Player","Category","Base Value","Sold Price","Multiplier","Jersey"].map(h=>(
                                  <th key={h} style={{ ...thStyle, borderBottom:"1px solid rgba(255,255,255,0.05)", padding:"8px 14px" }}>{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {teamPlayers.map((p, i) => {
                                const cc = catColor[p.category]||"#607D8B";
                                const mult = p.baseValue>0 ? ((p.soldPrice||0)/p.baseValue).toFixed(1) : "—";
                                return (
                                  <tr key={p.id} style={{ borderBottom:"1px solid rgba(255,255,255,0.04)" }}
                                    onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.03)"}
                                    onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                                    <td style={{ padding:"9px 14px", color:"#4a5568" }}>{i+1}</td>
                                    <td style={{ padding:"9px 14px" }}>
                                      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                                        <Avatar src={p.photo} name={p.name} size={28} radius={5} />
                                        <span style={{ color:"#f1f5f9", fontWeight:600 }}>{p.name}</span>
                                      </div>
                                    </td>
                                    <td style={{ padding:"9px 14px" }}><span style={{ background:cc+"22", color:cc, borderRadius:4, padding:"1px 7px", fontSize:10, fontWeight:600 }}>{p.category}</span></td>
                                    <td style={{ padding:"9px 14px", color:"#64748b", fontFamily:"Barlow Condensed, sans-serif" }}>{fmt(p.baseValue)}</td>
                                    <td style={{ padding:"9px 14px", color:"#f0b429", fontWeight:700, fontFamily:"Barlow Condensed, sans-serif", fontSize:14 }}>{fmt(p.soldPrice)}</td>
                                    <td style={{ padding:"9px 14px" }}>
                                      <span style={{ fontSize:11, fontWeight:700, color:mult>=2?"#ef4444":mult>=1.5?"#f0b429":"#22c55e" }}>{mult}×</span>
                                    </td>
                                    <td style={{ padding:"9px 14px", color:"#64748b", fontSize:11 }}>{p.jerseyNumber?`#${p.jerseyNumber}`:"—"}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                            <tfoot>
                              <tr style={{ background:`${team.color}11`, borderTop:`1px solid ${team.color}33` }}>
                                <td colSpan={4} style={{ padding:"8px 14px", fontFamily:"Barlow Condensed, sans-serif", fontSize:13, fontWeight:700, color:team.color }}>Team Total</td>
                                <td style={{ padding:"8px 14px", fontFamily:"Barlow Condensed, sans-serif", fontSize:15, fontWeight:800, color:"#f0b429" }}>{fmt(team.spent)}</td>
                                <td colSpan={2} />
                              </tr>
                            </tfoot>
                          </table>
                        )
                      }
                    </div>
                  );
                })
              }
            </div>
          )}

        </div>
      </div>
    </>
  );
}
