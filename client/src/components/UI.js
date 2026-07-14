import React, { useState } from "react";
import { imgUrl } from "../api";

export function Avatar({ src, name, size = 48, radius = "50%", style = {} }) {
  const initials = (name || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const colors = ["#e63946","#2196F3","#FF9800","#9C27B0","#00BCD4","#4CAF50","#FF5722","#607D8B"];
  const bg = colors[(name || "").charCodeAt(0) % colors.length];
  return src ? (
    <img src={imgUrl(src)} alt={name} style={{ width: size, height: size, borderRadius: radius, objectFit: "cover", flexShrink: 0, ...style }} />
  ) : (
    <div style={{ width: size, height: size, borderRadius: radius, background: bg, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: size * 0.36, color: "#fff", flexShrink: 0, fontFamily: "Barlow Condensed, sans-serif", ...style }}>
      {initials}
    </div>
  );
}

export function Badge({ label, color = "#607D8B" }) {
  return <span style={{ background: color + "22", color, border: `1px solid ${color}55`, padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 600, letterSpacing: "0.04em" }}>{label}</span>;
}

export function Modal({ title, onClose, children, width = 520 }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#181b22", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 16, width: "100%", maxWidth: width, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <h3 style={{ margin: 0, fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 700, color: "#f1f5f9" }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#64748b", fontSize: 20, cursor: "pointer", padding: 4 }}>✕</button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
      </div>
    </div>
  );
}

export function FormField({ label, children, required }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 11, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6, fontWeight: 500 }}>
        {label}{required && <span style={{ color: "#ef4444", marginLeft: 3 }}>*</span>}
      </label>
      {children}
    </div>
  );
}

const inputStyle = { width: "100%", background: "#0f1117", border: "1px solid rgba(255,255,255,0.12)", color: "#f1f5f9", padding: "8px 12px", borderRadius: 8, fontFamily: "Barlow, sans-serif", fontSize: 14, outline: "none", boxSizing: "border-box" };

export function Input({ ...props }) { return <input style={inputStyle} {...props} />; }
export function Select({ children, ...props }) { return <select style={{ ...inputStyle, cursor: "pointer" }} {...props}>{children}</select>; }
export function Textarea({ ...props }) { return <textarea style={{ ...inputStyle, resize: "vertical", minHeight: 80 }} {...props} />; }

export function Btn({ children, variant = "primary", onClick, disabled, style = {}, type = "button" }) {
  const variants = {
    primary: { background: "#f0b429", color: "#000", border: "none" },
    secondary: { background: "transparent", color: "#94a3b8", border: "1px solid rgba(255,255,255,0.15)" },
    danger: { background: "transparent", color: "#ef4444", border: "1px solid rgba(239,68,68,0.4)" },
    green: { background: "#22c55e", color: "#fff", border: "none" },
    red: { background: "#ef4444", color: "#fff", border: "none" },
    blue: { background: "#3b82f6", color: "#fff", border: "none" },
    ghost: { background: "rgba(255,255,255,0.06)", color: "#f1f5f9", border: "1px solid rgba(255,255,255,0.1)" },
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} style={{ padding: "8px 18px", borderRadius: 8, fontFamily: "Barlow Condensed, sans-serif", fontSize: 15, fontWeight: 700, letterSpacing: "0.04em", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.45 : 1, transition: "opacity 0.15s", ...variants[variant], ...style }}>
      {children}
    </button>
  );
}

export function FileUpload({ label, name, accept = "image/*", onChange }) {
  const [preview, setPreview] = useState(null);
  return (
    <label style={{ display: "block", cursor: "pointer" }}>
      <div style={{ border: "2px dashed rgba(255,255,255,0.15)", borderRadius: 10, padding: 16, textAlign: "center", transition: "border-color 0.2s" }}>
        {preview ? <img src={preview} alt="" style={{ maxHeight: 80, borderRadius: 6, objectFit: "contain" }} /> : <div style={{ color: "#64748b", fontSize: 13 }}>📷 {label || "Upload image"}</div>}
      </div>
      <input type="file" name={name} accept={accept} style={{ display: "none" }} onChange={e => { onChange && onChange(e); const f = e.target.files[0]; if (f) { const r = new FileReader(); r.onload = ev => setPreview(ev.target.result); r.readAsDataURL(f); } }} />
    </label>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.05)", borderRadius: 10, padding: 4 }}>
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)} style={{ flex: 1, padding: "8px 16px", borderRadius: 8, border: "none", fontFamily: "Barlow, sans-serif", fontSize: 13, fontWeight: 500, cursor: "pointer", background: active === t.id ? "#fff" : "transparent", color: active === t.id ? "#000" : "#94a3b8", transition: "all 0.15s" }}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, desc }) {
  return (
    <div style={{ textAlign: "center", padding: "3rem 1rem", color: "#64748b" }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontSize: 16, fontWeight: 500, color: "#94a3b8", marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 13 }}>{desc}</div>
    </div>
  );
}

export function Spinner() {
  return <div style={{ width: 24, height: 24, border: "3px solid rgba(255,255,255,0.1)", borderTopColor: "#f0b429", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />;
}
