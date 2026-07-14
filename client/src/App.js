import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SocketProvider } from "./context/SocketContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AuthPage from "./pages/AuthPage";
import HomePage from "./pages/HomePage";
import ProfilePage from "./pages/ProfilePage";
import AuctionPage from "./pages/AuctionPage";
import LiveAuctionPage from "./pages/LiveAuctionPage";
import ReportPage from "./pages/ReportPage";
import BroadcastPage from "./pages/BroadcastPage";
import "./App.css";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0a0c10" }}>
      <div style={{ width: 32, height: 32, border: "3px solid rgba(255,255,255,0.1)", borderTopColor: "#f0b429", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/auction/:id" element={<ProtectedRoute><AuctionPage /></ProtectedRoute>} />
            <Route path="/auction/:id/live" element={<ProtectedRoute><LiveAuctionPage /></ProtectedRoute>} />
            <Route path="/auction/:id/report" element={<ProtectedRoute><ReportPage /></ProtectedRoute>} />
            <Route path="/auction/:id/broadcast" element={<BroadcastPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}
