import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import Cropper from "react-easy-crop";
import { apiFetch, buildFormData, imgUrl, formatPts, CURRENCIES } from "../api";
import { Avatar, Modal, FormField, Input, Select, Textarea, Btn, FileUpload, Tabs, EmptyState, Badge, Spinner } from "../components/UI";

const CATEGORIES = ["Batter","Bowler","All-Rounder","Wicket-Keeper","Fast Bowler","Spin Bowler","Opening Batter","Middle Order","Finisher"];
const JERSEY_SIZES = ["XS","S","M","L","XL","XXL","XXXL"];
const TROUSER_SIZES = ["28","30","32","34","36","38","40","42"];
const catColor = { "Batter":"#2196F3","Bowler":"#4CAF50","All-Rounder":"#FF9800","Wicket-Keeper":"#9C27B0","Fast Bowler":"#e63946","Spin Bowler":"#00BCD4","Opening Batter":"#1565C0","Middle Order":"#0288d1","Finisher":"#F06292" };

// ── Team Modal ─────────────────────────────────────────────────────────────────
function TeamModal({ auctionId, team, onClose, onSaved }) {
  const editing = !!team;
  const [form, setForm] = useState({ name: team?.name || "", description: team?.description || "" });
  const [logo, setLogo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  async function handleSave() {
    if (!form.name.trim()) { setErr("Team name required"); return; }
    setLoading(true); setErr("");
    try {
      const fd = buildFormData(form, "logo", logo);
      const url = editing ? `/auctions/${auctionId}/teams/${team.id}` : `/auctions/${auctionId}/teams`;
      const saved = await apiFetch(url, { method: editing ? "PUT" : "POST", body: fd });
      onSaved(saved);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  }
  return (
    <Modal title={editing ? "Edit Team" : "Add Team"} onClose={onClose}>
      <FormField label="Team Name" required><Input placeholder="e.g. Thunder Kings" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} /></FormField>
      <FormField label="Description"><Textarea placeholder="Brief description..." value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} /></FormField>
      <FormField label="Team Logo"><FileUpload label="Upload team logo" onChange={e => setLogo(e.target.files[0])} /></FormField>
      {team?.logo && !logo && <img src={imgUrl(team.logo)} alt="" style={{ height: 50, marginBottom: 8, borderRadius: 6, objectFit: "contain" }} />}
      {err && <div style={{ color: "#ef4444", fontSize: 13, marginTop: 8 }}>{err}</div>}
      <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn onClick={handleSave} disabled={loading}>{loading ? "Saving..." : editing ? "Save" : "Add Team"}</Btn>
      </div>
    </Modal>
  );
}

// ── Player Modal ───────────────────────────────────────────────────────────────
function PlayerModal({ auctionId, player, minimumBid, onClose, onSaved }) {
  const editing = !!player;
  const [form, setForm] = useState({
    name: player?.name || "", mobile: player?.mobile || "", age: player?.age || "",
    category: player?.category || "Batter",
    baseValue: player?.baseValue || minimumBid || 100000,
    jerseySize: player?.jerseySize || "M", trouserSize: player?.trouserSize || "32",
    jerseyName: player?.jerseyName || player?.name || "", jerseyNumber: player?.jerseyNumber || "",
    battingStyle: player?.battingStyle || "",
    bowlingStyle: player?.bowlingStyle || "",
  });
  const [photo, setPhoto] = useState(null);
  const [cropModal, setCropModal] = useState(false);
  const [cropImage, setCropImage] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const createCroppedImage = useCallback(async () => {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const image = new Image();
      image.src = cropImage;

      return new Promise((resolve) => {
        image.onload = () => {
          canvas.width = croppedAreaPixels.width;
          canvas.height = croppedAreaPixels.height;

          ctx.drawImage(
            image,
            croppedAreaPixels.x,
            croppedAreaPixels.y,
            croppedAreaPixels.width,
            croppedAreaPixels.height,
            0,
            0,
            croppedAreaPixels.width,
            croppedAreaPixels.height
          );

          canvas.toBlob((blob) => {
            resolve(blob);
          }, 'image/jpeg', 0.95);
        };
      });
    } catch (e) {
      console.error(e);
      return null;
    }
  }, [cropImage, croppedAreaPixels]);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setCropImage(reader.result);
        setCropModal(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropSave = async () => {
    if (croppedAreaPixels) {
      const croppedBlob = await createCroppedImage();
      if (croppedBlob) {
        const croppedFile = new File([croppedBlob], 'cropped-photo.jpg', { type: 'image/jpeg' });
        setPhoto(croppedFile);
      }
    }
    setCropModal(false);
    setCropImage(null);
  };

  async function handleSave() {
    if (!form.name.trim()) { setErr("Player name required"); return; }
    setLoading(true); setErr("");
    try {
      const fd = buildFormData(form, "photo", photo);
      const url = editing ? `/auctions/${auctionId}/players/${player.id}` : `/auctions/${auctionId}/players`;
      const saved = await apiFetch(url, { method: editing ? "PUT" : "POST", body: fd });
      onSaved(saved);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  }

  return (
    <>
      <Modal title={editing ? "Edit Player" : "Add Player"} onClose={onClose} width={600}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <div style={{ gridColumn: "1/-1" }}>
            <FormField label="Player Photo">
              {editing && player?.photo && !photo && <img src={imgUrl(player.photo)} alt="" style={{ height: 60, marginBottom: 8, borderRadius: 8, objectFit: "cover" }} />}
              {photo && <img src={URL.createObjectURL(photo)} alt="Preview" style={{ height: 60, marginBottom: 8, borderRadius: 8, objectFit: "cover" }} />}
              <FileUpload label="Upload player photo" onChange={handlePhotoChange} />
            </FormField>
          </div>
          <FormField label="Full Name" required><Input placeholder="Player full name" value={form.name} onChange={e => set("name", e.target.value)} /></FormField>
          <FormField label="Mobile Number"><Input placeholder="+91 XXXXXXXXXX" value={form.mobile} onChange={e => set("mobile", e.target.value)} /></FormField>
          <FormField label="Age"><Input type="number" min={10} max={70} placeholder="Age" value={form.age} onChange={e => set("age", e.target.value)} /></FormField>
          <FormField label="Category" required>
            <Select value={form.category} onChange={e => set("category", e.target.value)}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </Select>
          </FormField>
          <FormField label="Base Value" required><Input type="number" value={form.baseValue} onChange={e => set("baseValue", e.target.value)} /></FormField>
          <FormField label="Jersey Name"><Input placeholder="Name on jersey" value={form.jerseyName} onChange={e => set("jerseyName", e.target.value)} /></FormField>
          <FormField label="Jersey Number"><Input placeholder="e.g. 10" value={form.jerseyNumber} onChange={e => set("jerseyNumber", e.target.value)} /></FormField>
          <FormField label="Batting Style"><Input placeholder="e.g. Right hand batsman" value={form.battingStyle} onChange={e => set("battingStyle", e.target.value)} /></FormField>
          <FormField label="Bowling Style"><Input placeholder="e.g. Right arm fast" value={form.bowlingStyle} onChange={e => set("bowlingStyle", e.target.value)} /></FormField>
          <FormField label="Jersey Size">
            <Select value={form.jerseySize} onChange={e => set("jerseySize", e.target.value)}>
              {JERSEY_SIZES.map(s => <option key={s}>{s}</option>)}
            </Select>
          </FormField>
          <FormField label="Trouser Size">
            <Select value={form.trouserSize} onChange={e => set("trouserSize", e.target.value)}>
              {TROUSER_SIZES.map(s => <option key={s}>{s}</option>)}
            </Select>
          </FormField>
        </div>
        {err && <div style={{ color: "#ef4444", fontSize: 13, marginTop: 8 }}>{err}</div>}
        <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
          <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
          <Btn onClick={handleSave} disabled={loading}>{loading ? "Saving..." : editing ? "Save" : "Add Player"}</Btn>
        </div>
      </Modal>

      {/* Crop Modal */}
      {cropModal && (
        <Modal title="Crop Photo" onClose={() => { setCropModal(false); setCropImage(null); }} width={500}>
          <div style={{ position: "relative", height: 300, marginBottom: 20 }}>
            <Cropper
              image={cropImage}
              crop={crop}
              zoom={zoom}
              aspect={1}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
              cropShape="round"
              showGrid={false}
            />
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Btn variant="secondary" onClick={() => { setCropModal(false); setCropImage(null); }}>Cancel</Btn>
            <Btn onClick={handleCropSave}>Crop & Save</Btn>
          </div>
        </Modal>
      )}
    </>
  );
}

// ── Bulk Import Modal ──────────────────────────────────────────────────────────
function BulkImportModal({ auctionId, onClose, onImported }) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState([]);

  function downloadSample() {
    const ws = XLSX.utils.aoa_to_sheet([
      ["Player Name*","Category*","Base Value*","Batting Style","Bowling Style","Mobile","Age","Jersey Name","Jersey Number","Jersey Size","Trouser Size"],
      ["Arjun Sharma","Batter","500000","Right hand batsman","Right arm offbreak","9876543210","25","Arjun","10","M","32"],
      ["Rohit Kumar","Bowler","300000","Right hand batsman","Right arm fast","9876543211","22","RK","11","L","34"],
      ["Priya Nair","All-Rounder","700000","Left hand batsman","Right arm medium","","28","","","XL",""],
    ]);
    ws["!cols"] = [20,18,14,18,18,15,8,15,14,12,12].map(w => ({ wch: w }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Players");
    XLSX.writeFile(wb, "cricket_players_sample.xlsx");
  }

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setErrors([]); setResult(null);
    const ext = file.name.split(".").pop().toLowerCase();
    if (!["xlsx","xls","csv"].includes(ext)) { setErrors(["Invalid file format. Please upload .xlsx, .xls, or .csv file"]); return; }
    setLoading(true);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });
      if (rows.length < 2) { setErrors(["File is empty or has no data rows"]); setLoading(false); return; }

      const headerRow = rows[0].map(h => String(h || "").trim().toLowerCase());
      const colMap = {
        name: headerRow.findIndex(h => h.includes("player name") || h === "name"),
        category: headerRow.findIndex(h => h.includes("category")),
        baseValue: headerRow.findIndex(h => h.includes("base value") || h.includes("basevalue")),
        battingStyle: headerRow.findIndex(h => h.includes("batting style") || h.includes("batting")),
        bowlingStyle: headerRow.findIndex(h => h.includes("bowling style") || h.includes("bowling")),
        mobile: headerRow.findIndex(h => h.includes("mobile") || h.includes("phone")),
        age: headerRow.findIndex(h => h === "age"),
        jerseyName: headerRow.findIndex(h => h.includes("jersey name")),
        jerseyNumber: headerRow.findIndex(h => h.includes("jersey number")),
        jerseySize: headerRow.findIndex(h => h.includes("jersey size")),
        trouserSize: headerRow.findIndex(h => h.includes("trouser")),
      };

      if (colMap.name === -1) { setErrors(['Column "Player Name" not found. Please use the sample format.']); setLoading(false); return; }
      if (colMap.category === -1) { setErrors(['Column "Category" not found. Please use the sample format.']); setLoading(false); return; }
      if (colMap.baseValue === -1) { setErrors(['Column "Base Value" not found. Please use the sample format.']); setLoading(false); return; }

      const players = rows.slice(1).filter(r => r.some(c => c !== undefined && c !== "")).map(r => ({
        name: colMap.name >= 0 ? r[colMap.name] : undefined,
        category: colMap.category >= 0 ? r[colMap.category] : undefined,
        baseValue: colMap.baseValue >= 0 ? r[colMap.baseValue] : undefined,
        battingStyle: colMap.battingStyle >= 0 ? r[colMap.battingStyle] : "",
        bowlingStyle: colMap.bowlingStyle >= 0 ? r[colMap.bowlingStyle] : "",
        mobile: colMap.mobile >= 0 ? r[colMap.mobile] : "",
        age: colMap.age >= 0 ? r[colMap.age] : "",
        jerseyName: colMap.jerseyName >= 0 ? r[colMap.jerseyName] : "",
        jerseyNumber: colMap.jerseyNumber >= 0 ? r[colMap.jerseyNumber] : "",
        jerseySize: colMap.jerseySize >= 0 ? r[colMap.jerseySize] : "M",
        trouserSize: colMap.trouserSize >= 0 ? r[colMap.trouserSize] : "32",
      }));

      const res = await apiFetch(`/auctions/${auctionId}/players/bulk`, {
        method: "POST", body: JSON.stringify({ players }),
      });
      setResult(res);
      if (res.errors?.length) setErrors(res.errors);
      if (res.created > 0) onImported();
    } catch (e) { setErrors([e.message]); }
    finally { setLoading(false); }
  }

  return (
    <Modal title="Bulk Import Players" onClose={onClose} width={520}>
      {/* Instructions */}
      <div style={{ background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.25)", borderRadius: 10, padding: "12px 14px", marginBottom: 18 }}>
        <div style={{ fontSize: 13, color: "#93c5fd", fontWeight: 600, marginBottom: 6 }}>Required columns in Excel:</div>
        <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.6 }}>
          <span style={{ color: "#ef4444" }}>* Player Name</span>, <span style={{ color: "#ef4444" }}>* Category</span>, <span style={{ color: "#ef4444" }}>* Base Value</span><br />
          Optional: Batting Style, Bowling Style, Mobile, Age, Jersey Name, Jersey Number, Jersey Size, Trouser Size<br />
          Valid categories: {CATEGORIES.join(", ")}
        </div>
      </div>

      {/* Download sample */}
      <button onClick={downloadSample} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", background: "rgba(255,255,255,0.04)", border: "1px dashed rgba(255,255,255,0.15)", borderRadius: 10, padding: "11px 14px", cursor: "pointer", color: "#94a3b8", fontSize: 13, marginBottom: 16 }}>
        <span style={{ fontSize: 18 }}>⬇️</span>
        <div style={{ textAlign: "left" }}>
          <div style={{ fontWeight: 600, color: "#f1f5f9" }}>Download Sample Excel</div>
          <div style={{ fontSize: 11, color: "#64748b" }}>cricket_players_sample.xlsx</div>
        </div>
      </button>

      {/* Upload */}
      <FormField label="Upload Excel File (.xlsx, .xls, .csv)">
        <label style={{ display: "block", cursor: "pointer" }}>
          <div style={{ border: "2px dashed rgba(255,255,255,0.15)", borderRadius: 10, padding: "20px", textAlign: "center", transition: "border-color 0.2s" }}>
            {loading ? <div style={{ color: "#3b82f6" }}>Processing...</div> : <div style={{ color: "#64748b", fontSize: 13 }}>📁 Click to select file or drag here</div>}
          </div>
          <input type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={handleFile} disabled={loading} />
        </label>
      </FormField>

      {/* Errors */}
      {errors.length > 0 && (
        <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 10, padding: 12, marginTop: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#ef4444", marginBottom: 6 }}>{errors.length} error{errors.length > 1 ? "s" : ""} found:</div>
          {errors.slice(0, 8).map((e, i) => <div key={i} style={{ fontSize: 12, color: "#fca5a5", marginBottom: 3 }}>• {e}</div>)}
          {errors.length > 8 && <div style={{ fontSize: 11, color: "#64748b" }}>...and {errors.length - 8} more</div>}
        </div>
      )}

      {/* Success */}
      {result && result.created > 0 && (
        <div style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 10, padding: 12, marginTop: 12 }}>
          <div style={{ fontSize: 13, color: "#22c55e", fontWeight: 600 }}>✅ {result.created} player{result.created > 1 ? "s" : ""} imported successfully!</div>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
        <Btn variant="secondary" onClick={onClose}>Close</Btn>
      </div>
    </Modal>
  );
}

// ── Sponsor Modal ──────────────────────────────────────────────────────────────
function SponsorModal({ auctionId, onClose, onSaved }) {
  const [form, setForm] = useState({ name: "", website: "" });
  const [logo, setLogo] = useState(null);
  const [loading, setLoading] = useState(false);
  async function handleSave() {
    setLoading(true);
    try {
      const fd = buildFormData(form, "logo", logo);
      const saved = await apiFetch(`/auctions/${auctionId}/sponsors`, { method: "POST", body: fd });
      onSaved(saved);
    } finally { setLoading(false); }
  }
  return (
    <Modal title="Add Sponsor" onClose={onClose} width={440}>
      <FormField label="Sponsor Name"><Input placeholder="Company / brand name" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} /></FormField>
      <FormField label="Website"><Input placeholder="https://example.com" value={form.website} onChange={e => setForm(f => ({...f, website: e.target.value}))} /></FormField>
      <FormField label="Logo"><FileUpload label="Upload sponsor logo" onChange={e => setLogo(e.target.files[0])} /></FormField>
      <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn onClick={handleSave} disabled={loading}>{loading ? "Saving..." : "Add Sponsor"}</Btn>
      </div>
    </Modal>
  );
}

const LIVE_PLATFORM_ICONS = { YouTube:"▶️", Facebook:"📘", Instagram:"📸", Twitch:"💜", "Custom URL":"🔗" };

// ── Main Auction Page ──────────────────────────────────────────────────────────
export default function AuctionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [auction, setAuction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("teams");
  const [teamModal, setTeamModal] = useState(null);
  const [playerModal, setPlayerModal] = useState(null);
  const [bulkModal, setBulkModal] = useState(false);
  const [sponsorModal, setSponsorModal] = useState(false);
  const [playerSearch, setPlayerSearch] = useState("");

  const load = useCallback(() => {
    apiFetch(`/auctions/${id}`).then(({ auction }) => { setAuction(auction); setLoading(false); }).catch(() => setLoading(false));
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0a0c10" }}><Spinner /></div>;
  if (!auction) return <div style={{ color: "#fff", textAlign: "center", padding: 40 }}>Auction not found</div>;

  const currency = auction.currency || "INR";
  const fmt = amt => formatPts(amt, currency);

  async function deleteTeam(teamId) {
    if (!window.confirm("Remove this team?")) return;
    await apiFetch(`/auctions/${id}/teams/${teamId}`, { method: "DELETE" });
    setAuction(a => ({ ...a, teams: a.teams.filter(t => t.id !== teamId) }));
  }

  async function deletePlayer(playerId) {
    if (!window.confirm("Remove this player?")) return;
    await apiFetch(`/auctions/${id}/players/${playerId}`, { method: "DELETE" });
    setAuction(a => ({ ...a, players: a.players.filter(p => p.id !== playerId) }));
  }

  async function deleteSponsor(sId) {
    await apiFetch(`/auctions/${id}/sponsors/${sId}`, { method: "DELETE" });
    setAuction(a => ({ ...a, sponsors: a.sponsors.filter(s => s.id !== sId) }));
  }

  const filteredPlayers = auction.players.filter(p =>
    !playerSearch || p.name.toLowerCase().includes(playerSearch.toLowerCase()) ||
    p.category.toLowerCase().includes(playerSearch.toLowerCase()) ||
    (p.mobile || "").includes(playerSearch)
  );

  const tabs = [
    { id: "teams", label: `Teams (${auction.teams.length})` },
    { id: "players", label: `Players (${auction.players.length})` },
    { id: "sponsors", label: `Sponsors (${auction.sponsors.length})` },
    { id: "details", label: "Details" },
  ];

  const statusColor = { draft: "#94a3b8", live: "#22c55e", ended: "#f0b429" };

  return (
    <div style={{ minHeight: "100vh", background: "#0a0c10" }}>
      {/* Header */}
      <div style={{ background: "#111318", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 2rem" }}>
          <div style={{ height: 60, display: "flex", alignItems: "center", gap: 12 }}>
            <button onClick={() => navigate("/")} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 20 }}>←</button>
            <Avatar src={auction.logo} name={auction.name} size={36} radius={8} />
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 800, color: "#f1f5f9" }}>{auction.name}</div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ fontSize: 10, color: statusColor[auction.status], fontWeight: 600, textTransform: "uppercase" }}>{auction.status}</span>
                {auction.venue && <span style={{ fontSize: 10, color: "#64748b" }}>· 📍 {auction.venue}</span>}
                {auction.liveStreamPlatform && (
                  <a href={auction.liveStreamUrl || "#"} target="_blank" rel="noreferrer" onClick={e => { if (!auction.liveStreamUrl) e.preventDefault(); }} style={{ fontSize: 10, color: "#22c55e", textDecoration: "none", fontWeight: 600 }}>
                    {LIVE_PLATFORM_ICONS[auction.liveStreamPlatform]} {auction.liveStreamPlatform}
                  </a>
                )}
                <span style={{ fontSize: 10, color: "#64748b" }}>· {CURRENCIES[currency]?.symbol} {currency}</span>
              </div>
            </div>
            <Btn variant="ghost" style={{ fontSize: 13, padding: "6px 18px" }} onClick={() => navigate(`/auction/${id}/report`)}>
              📋 Report
            </Btn>
            <Btn variant="green" style={{ fontSize: 13, padding: "6px 18px" }} onClick={() => navigate(`/auction/${id}/live`)}>
              🔴 Start Auction
            </Btn>
          </div>
          {/* Stats */}
          <div style={{ display: "flex", gap: 20, paddingBottom: 10, flexWrap: "wrap" }}>
            {[
              { label: "Points/Team", val: fmt(auction.pointsBalance) },
              { label: "Min Bid", val: fmt(auction.minimumBid) },
              { label: "Bid Increment", val: fmt(auction.bidIncrement) },
              { label: "Players/Team", val: auction.playersPerTeam },
              { label: "Timer", val: `${auction.timerSeconds}s` },
            ].map(s => (
              <div key={s.label}>
                <div style={{ fontSize: 9, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.1em" }}>{s.label}</div>
                <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 14, fontWeight: 700, color: "#f1f5f9" }}>{s.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "1.5rem 2rem" }}>
        <Tabs tabs={tabs} active={tab} onChange={setTab} />
        <div style={{ marginTop: 20 }}>

          {/* TEAMS TAB */}
          {tab === "teams" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 17, fontWeight: 700, color: "#f1f5f9" }}>{auction.teams.length} teams</div>
                <Btn onClick={() => setTeamModal("new")}>+ Add Team</Btn>
              </div>
              {auction.teams.length === 0 && <EmptyState icon="🏏" title="No teams yet" desc="Add teams that will participate" />}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))", gap: 14 }}>
                {auction.teams.map(team => (
                  <div key={team.id} style={{ background: "#111318", border: `1px solid ${team.color}33`, borderRadius: 14, padding: 16, borderLeft: `4px solid ${team.color}` }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
                      <Avatar src={team.logo} name={team.name} size={44} radius={8} style={{ border: `2px solid ${team.color}` }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 15, fontWeight: 700, color: "#f1f5f9" }}>{team.name}</div>
                        <div style={{ fontSize: 11, color: "#64748b", lineHeight: 1.4, marginTop: 2 }}>{team.description || "No description"}</div>
                      </div>
                      <div style={{ display: "flex", gap: 3 }}>
                        <button onClick={() => setTeamModal(team)} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 13 }}>✏️</button>
                        <button onClick={() => deleteTeam(team.id)} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 13 }}>🗑</button>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 7 }}>
                      <div style={{ flex: 1, background: "rgba(255,255,255,0.04)", borderRadius: 6, padding: "5px 9px" }}>
                        <div style={{ fontSize: 9, color: "#64748b", textTransform: "uppercase" }}>Purse</div>
                        <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 13, fontWeight: 700, color: "#f0b429" }}>{fmt(team.purse)}</div>
                      </div>
                      <div style={{ flex: 1, background: "rgba(255,255,255,0.04)", borderRadius: 6, padding: "5px 9px" }}>
                        <div style={{ fontSize: 9, color: "#64748b", textTransform: "uppercase" }}>Players</div>
                        <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 13, fontWeight: 700, color: "#f1f5f9" }}>{team.players.length}/{auction.playersPerTeam}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PLAYERS TAB */}
          {tab === "players" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
                <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 17, fontWeight: 700, color: "#f1f5f9" }}>{auction.players.length} players</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Btn variant="ghost" onClick={() => setBulkModal(true)}>📥 Bulk Import</Btn>
                  <Btn onClick={() => setPlayerModal("new")}>+ Add Player</Btn>
                </div>
              </div>
              {/* Search */}
              <div style={{ position: "relative", marginBottom: 14 }}>
                <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#64748b", fontSize: 14, pointerEvents: "none" }}>🔍</span>
                <input value={playerSearch} onChange={e => setPlayerSearch(e.target.value)} placeholder="Search players by name, category or mobile..."
                  style={{ width: "100%", background: "#111318", border: "1px solid rgba(255,255,255,0.1)", color: "#f1f5f9", padding: "9px 12px 9px 36px", borderRadius: 10, fontFamily: "Barlow, sans-serif", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
              </div>
              {playerSearch && <div style={{ fontSize: 12, color: "#64748b", marginBottom: 10 }}>{filteredPlayers.length} result{filteredPlayers.length !== 1 ? "s" : ""}</div>}
              {auction.players.length === 0 && <EmptyState icon="👤" title="No players yet" desc="Add players individually or bulk import from Excel" />}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 12 }}>
                {filteredPlayers.map(p => {
                  const cc = catColor[p.category] || "#607D8B";
                  const soldTeam = p.soldTo ? auction.teams.find(t => t.id === p.soldTo) : null;
                  return (
                    <div key={p.id} style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, overflow: "hidden" }}>
                      <div style={{ height: 5, background: cc }} />
                      <div style={{ padding: 12 }}>
                        <div style={{ display: "flex", alignItems: "flex-start", gap: 9, marginBottom: 9 }}>
                          <Avatar src={p.photo} name={p.name} size={42} radius={8} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 14, fontWeight: 700, color: "#f1f5f9", marginBottom: 3 }}>{p.name}</div>
                            <Badge label={p.category} color={cc} />
                          </div>
                          <div style={{ display: "flex", gap: 2 }}>
                            <button onClick={() => setPlayerModal(p)} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 12 }}>✏️</button>
                            <button onClick={() => deletePlayer(p.id)} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 12 }}>🗑</button>
                          </div>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5, fontSize: 11 }}>
                          <div style={{ color: "#64748b" }}>Age: <span style={{ color: "#94a3b8" }}>{p.age || "—"}</span></div>
                          <div style={{ color: "#64748b" }}>Jersey: <span style={{ color: "#94a3b8" }}>#{p.jerseyNumber || "—"} {p.jerseySize}</span></div>
                          <div style={{ color: "#64748b" }}>Name: <span style={{ color: "#94a3b8" }}>{p.jerseyName || "—"}</span></div>
                          <div style={{ color: "#64748b" }}>Base: <span style={{ color: "#f0b429", fontWeight: 600 }}>{fmt(p.baseValue)}</span></div>
                        </div>
                        {p.mobile && <div style={{ marginTop: 6, fontSize: 11, color: "#64748b" }}>📱 {p.mobile}</div>}
                        {p.status === "sold" && soldTeam && (
                          <div style={{ marginTop: 7, background: `${soldTeam.color}22`, borderRadius: 6, padding: "4px 8px", fontSize: 11, color: soldTeam.color, fontWeight: 600 }}>
                            Sold → {soldTeam.name} @ {fmt(p.soldPrice)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SPONSORS TAB */}
          {tab === "sponsors" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 17, fontWeight: 700, color: "#f1f5f9" }}>{auction.sponsors.length} sponsors</div>
                <Btn onClick={() => setSponsorModal(true)}>+ Add Sponsor</Btn>
              </div>
              {auction.sponsors.length === 0 && <EmptyState icon="🤝" title="No sponsors yet" desc="Add sponsors to display during the live auction" />}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
                {auction.sponsors.map(s => (
                  <div key={s.id} style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: 16, textAlign: "center" }}>
                    <Avatar src={s.logo} name={s.name} size={56} radius={10} style={{ margin: "0 auto 10px" }} />
                    <div style={{ fontWeight: 600, color: "#f1f5f9", fontSize: 14, marginBottom: 4 }}>{s.name}</div>
                    {s.website && <a href={s.website} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: "#64748b" }}>{s.website}</a>}
                    <button onClick={() => deleteSponsor(s.id)} style={{ display: "block", margin: "10px auto 0", background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: 12 }}>Remove</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DETAILS TAB */}
          {tab === "details" && (
            <div style={{ maxWidth: 560 }}>
              <div style={{ background: "#111318", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: 24 }}>
                <h3 style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 17, fontWeight: 700, color: "#f1f5f9", marginBottom: 18 }}>Auction Details</h3>
                {[
                  { label: "Name", val: auction.name },
                  { label: "Date", val: auction.date || "Not set" },
                  { label: "Time", val: auction.time || "Not set" },
                  { label: "Venue", val: auction.venue || "Not set" },
                  { label: "Currency", val: `${CURRENCIES[currency]?.symbol} ${CURRENCIES[currency]?.name}` },
                  { label: "Points Balance / Team", val: fmt(auction.pointsBalance) },
                  { label: "Minimum Bid", val: fmt(auction.minimumBid) },
                  { label: "Bid Increment", val: fmt(auction.bidIncrement) },
                  { label: "Players per Team", val: auction.playersPerTeam },
                  { label: "Auction Timer", val: `${auction.timerSeconds} seconds` },
                  { label: "Live Stream", val: auction.liveStreamPlatform ? `${auction.liveStreamPlatform}${auction.liveStreamUrl ? " — " + auction.liveStreamUrl : ""}` : "Not set" },
                  { label: "Status", val: auction.status },
                ].map(item => (
                  <div key={item.label} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                    <span style={{ color: "#64748b", fontSize: 13 }}>{item.label}</span>
                    <span style={{ color: "#f1f5f9", fontWeight: 500, fontSize: 13, textAlign: "right", maxWidth: "60%", wordBreak: "break-all" }}>{item.val}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>

      {teamModal && (
        <TeamModal auctionId={id} team={teamModal === "new" ? null : teamModal} onClose={() => setTeamModal(null)}
          onSaved={saved => {
            setAuction(a => ({ ...a, teams: teamModal === "new" ? [...a.teams, saved] : a.teams.map(t => t.id === saved.id ? saved : t) }));
            setTeamModal(null);
          }} />
      )}
      {playerModal && (
        <PlayerModal auctionId={id} player={playerModal === "new" ? null : playerModal} minimumBid={auction.minimumBid} onClose={() => setPlayerModal(null)}
          onSaved={saved => {
            setAuction(a => ({ ...a, players: playerModal === "new" ? [...a.players, saved] : a.players.map(p => p.id === saved.id ? saved : p) }));
            setPlayerModal(null);
          }} />
      )}
      {bulkModal && <BulkImportModal auctionId={id} onClose={() => setBulkModal(false)} onImported={load} />}
      {sponsorModal && (
        <SponsorModal auctionId={id} onClose={() => setSponsorModal(false)}
          onSaved={saved => { setAuction(a => ({ ...a, sponsors: [...a.sponsors, saved] })); setSponsorModal(false); }} />
      )}
    </div>
  );
}
