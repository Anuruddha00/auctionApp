require("dotenv").config();
const express   = require("express");
const http      = require("http");
const { Server } = require("socket.io");
const cors      = require("cors");
const { v4: uuidv4 } = require("uuid");
const multer    = require("multer");
const path      = require("path");
const fs        = require("fs");
const bcrypt    = require("bcryptjs");
const jwt       = require("jsonwebtoken");
const mongoose  = require("mongoose");
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]); // Force Google DNS — fixes ECONNREFUSED on some networks
const { User, Auction } = require("./models");
const { validateBidForTeam } = require("./auctionValidation");

const JWT_SECRET = process.env.JWT_SECRET || "cricket_auction_secret_2025";
const MONGODB_URI = process.env.MONGODB_URI || "";

// ─── Connect to MongoDB Atlas ──────────────────────────────────────────────────
if (!MONGODB_URI) {
  console.error("\n❌  MONGODB_URI is not set.");
  console.error("   Copy server/.env.example to server/.env and fill in your Atlas connection string.\n");
  process.exit(1);
}

mongoose.connect(MONGODB_URI)
  .then(() => console.log("✅  MongoDB Atlas connected"))
  .catch(err => { console.error("❌  MongoDB connection error:", err.message); process.exit(1); });

// ─── Express + Socket.IO ──────────────────────────────────────────────────────
const app    = express();
const server = http.createServer(app);
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";
const io     = new Server(server, {
  cors: { origin: FRONTEND_URL, methods: ["GET","POST","PUT","DELETE"] }
});

app.use(cors({ origin: FRONTEND_URL }));
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

// Serve uploaded files
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename:    (req, file, cb) => cb(null, uuidv4() + path.extname(file.originalname))
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// ─── In-memory auction state (timer/socket data — NOT persisted every tick) ───
// We persist to DB on meaningful events (sold, unsold, round complete, etc.)
// Timer ticks only go via socket, not DB, for performance.
let auctionStates = {}; // { auctionId: stateObj }
let timers = {};

// ─── Helper: save auction state to DB ─────────────────────────────────────────
async function saveAuctionState(auctionId) {
  const s = auctionStates[auctionId];
  if (!s) return;
  await Auction.findByIdAndUpdate(auctionId, { "state": s }).catch(console.error);
}

async function saveAuctionFull(auctionId) {
  const a = await Auction.findById(auctionId);
  if (a) await a.save().catch(console.error);
}

// ─── Broadcast helper ─────────────────────────────────────────────────────────
async function broadcastAuction(auctionId) {
  const auction = await Auction.findById(auctionId).lean();
  const state   = auctionStates[auctionId];
  if (auction) {
    // Convert _id to id for client compatibility
    const a = mongoToClient(auction);
    io.to(auctionId).emit("auction:update", { auction: a, state });
  }
}

function mongoToClient(doc) {
  if (!doc) return null;
  const obj = { ...doc, id: doc._id?.toString() };
  delete obj._id; delete obj.__v;
  if (obj.teams)   obj.teams   = obj.teams.map(t   => ({ ...t, id: t._id?.toString() }));
  if (obj.players) obj.players = obj.players.map(p => ({ ...p, id: p._id?.toString() }));
  if (obj.sponsors)obj.sponsors= obj.sponsors.map(s => ({ ...s, id: s._id?.toString() }));
  return obj;
}

// ─── Auth Middleware ──────────────────────────────────────────────────────────
function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "Unauthorized" });
  try { req.user = jwt.verify(header.slice(7), JWT_SECRET); next(); }
  catch { res.status(401).json({ error: "Invalid token" }); }
}

// ─── Auth Routes ──────────────────────────────────────────────────────────────
app.post("/api/auth/register", async (req, res) => {
  try {
    const { username, email, phone, password } = req.body;
    if (!password || (!email && !phone)) return res.status(400).json({ error: "Email/phone and password required" });
    if (!username) return res.status(400).json({ error: "Username required" });
    const exists = await User.findOne({ $or: [
      { username },
      ...(email ? [{ email }] : []),
      ...(phone ? [{ phone }] : []),
    ]});
    if (exists) return res.status(400).json({ error: "User already exists with this email, phone or username" });
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email: email||"", phone: phone||"", password: hashed });
    const token = jwt.sign({ id: user._id, username: user.username, email: user.email, phone: user.phone }, JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({ token, user: { id: user._id, username: user.username, email: user.email, phone: user.phone } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) return res.status(400).json({ error: "Identifier and password required" });
    const user = await User.findOne({ $or: [{ email: identifier }, { phone: identifier }, { username: identifier }] });
    if (!user) return res.status(400).json({ error: "User not found" });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ error: "Invalid password" });
    const token = jwt.sign({ id: user._id, username: user.username, email: user.email, phone: user.phone }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: user._id, username: user.username, email: user.email, phone: user.phone } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/auth/forgot-password", async (req, res) => {
  try {
    const { identifier, newPassword } = req.body;
    if (!identifier || !newPassword) return res.status(400).json({ error: "Identifier and new password required" });
    const user = await User.findOne({ $or: [{ email: identifier }, { phone: identifier }] });
    if (!user) return res.status(400).json({ error: "No account found with this email/phone" });
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ success: true, message: "Password updated successfully" });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/auth/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "Not found" });
    res.json({ id: user._id, username: user.username, email: user.email, phone: user.phone });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put("/api/auth/profile", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "Not found" });
    if (req.body.username) user.username = req.body.username;
    if (req.body.password) user.password = await bcrypt.hash(req.body.password, 10);
    await user.save();
    res.json({ id: user._id, username: user.username, email: user.email, phone: user.phone });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Auction CRUD ─────────────────────────────────────────────────────────────
app.get("/api/auctions", authMiddleware, async (req, res) => {
  try {
    const auctions = await Auction.find({ ownerId: req.user.id }).lean();
    res.json(auctions.map(mongoToClient));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/auctions/:id", authMiddleware, async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id).lean();
    if (!auction) return res.status(404).json({ error: "Not found" });
    // Sync in-memory state with DB state
    if (!auctionStates[req.params.id] && auction.state) {
      auctionStates[req.params.id] = auction.state;
    }
    const state = auctionStates[req.params.id] || auction.state;
    res.json({ auction: mongoToClient(auction), state });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/auctions", authMiddleware, upload.single("logo"), async (req, res) => {
  try {
    const { name, date, time, venue, pointsBalance, minimumBid, bidIncrement,
            playersPerTeam, currency, timerSeconds, liveStreamUrl, liveStreamPlatform } = req.body;
    if (!name) return res.status(400).json({ error: "name required" });
    const tSec = Number(timerSeconds) || 30;
    const initialState = {
      status: "waiting", currentPlayer: null, currentBid: 0,
      currentBidTeam: null, bidHistory: [], timerSeconds: tSec,
      soldLog: [], unsoldQueue: [], nominationMode: "random",
      categoryOrder: ["Batter","Bowler","All-Rounder","Wicket-Keeper","Fast Bowler","Spin Bowler","Opening Batter","Middle Order","Finisher"],
      round: 1, round1Complete: false, nominatedIds: [],
      round2UnsoldIds: [], pendingDecision: null,
    };
    const auction = await Auction.create({
      ownerId: req.user.id, name,
      logo: req.file ? `/uploads/${req.file.filename}` : null,
      date: date||"", time: time||"", venue: venue||"",
      pointsBalance: Number(pointsBalance)||1000000,
      minimumBid: Number(minimumBid)||100000,
      bidIncrement: Number(bidIncrement)||100000,
      playersPerTeam: Number(playersPerTeam)||11,
      currency: currency||"LKR",
      timerSeconds: tSec,
      liveStreamUrl: liveStreamUrl||"",
      liveStreamPlatform: liveStreamPlatform||"",
      state: initialState,
    });
    auctionStates[auction._id.toString()] = initialState;
    res.status(201).json(mongoToClient(auction.toObject()));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put("/api/auctions/:id", authMiddleware, upload.single("logo"), async (req, res) => {
  try {
    const auction = await Auction.findOne({ _id: req.params.id, ownerId: req.user.id });
    if (!auction) return res.status(404).json({ error: "Not found" });
    const strFields = ["name","date","time","venue","currency","liveStreamUrl","liveStreamPlatform"];
    const numFields = ["pointsBalance","minimumBid","bidIncrement","playersPerTeam","timerSeconds"];
    strFields.forEach(f => { if (req.body[f] !== undefined) auction[f] = req.body[f]; });
    numFields.forEach(f => { if (req.body[f] !== undefined) auction[f] = Number(req.body[f]); });
    if (req.file) auction.logo = `/uploads/${req.file.filename}`;
    if (req.body.timerSeconds && auctionStates[req.params.id]) {
      auctionStates[req.params.id].timerSeconds = Number(req.body.timerSeconds);
    }
    await auction.save();
    res.json(mongoToClient(auction.toObject()));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete("/api/auctions/:id", authMiddleware, async (req, res) => {
  try {
    await Auction.findOneAndDelete({ _id: req.params.id, ownerId: req.user.id });
    delete auctionStates[req.params.id];
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Teams ────────────────────────────────────────────────────────────────────
app.post("/api/auctions/:id/teams", authMiddleware, upload.single("logo"), async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ error: "Not found" });
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: "name required" });
    const team = {
      name, description: description||"",
      logo: req.file ? `/uploads/${req.file.filename}` : null,
      purse: auction.pointsBalance, spent: 0, players: [],
      color: `hsl(${Math.floor(Math.random()*360)},70%,55%)`
    };
    auction.teams.push(team);
    await auction.save();
    const saved = auction.teams[auction.teams.length - 1];
    await broadcastAuction(req.params.id);
    res.status(201).json({ ...saved.toObject(), id: saved._id.toString() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put("/api/auctions/:auctionId/teams/:teamId", authMiddleware, upload.single("logo"), async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.auctionId);
    if (!auction) return res.status(404).json({ error: "Not found" });
    const team = auction.teams.id(req.params.teamId);
    if (!team) return res.status(404).json({ error: "Team not found" });
    if (req.body.name) team.name = req.body.name;
    if (req.body.description !== undefined) team.description = req.body.description;
    if (req.file) team.logo = `/uploads/${req.file.filename}`;
    await auction.save();
    await broadcastAuction(req.params.auctionId);
    res.json({ ...team.toObject(), id: team._id.toString() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete("/api/auctions/:auctionId/teams/:teamId", authMiddleware, async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.auctionId);
    if (!auction) return res.status(404).json({ error: "Not found" });
    auction.teams.pull(req.params.teamId);
    await auction.save();
    await broadcastAuction(req.params.auctionId);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Players ──────────────────────────────────────────────────────────────────
app.post("/api/auctions/:id/players", authMiddleware, upload.single("photo"), async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ error: "Not found" });
    const { name, mobile, age, category, baseValue, jerseySize, trouserSize, jerseyName, jerseyNumber, battingStyle, bowlingStyle } = req.body;
    if (!name) return res.status(400).json({ error: "name required" });
    const player = {
      name, mobile: mobile||"", age: Number(age)||0,
      photo: req.file ? `/uploads/${req.file.filename}` : null,
      category: category||"Batter",
      baseValue: Number(baseValue)||auction.minimumBid,
      jerseySize: jerseySize||"M", trouserSize: trouserSize||"32",
      jerseyName: jerseyName||name, jerseyNumber: jerseyNumber||"",
      battingStyle: battingStyle||"",
      bowlingStyle: bowlingStyle||"",
    };
    auction.players.push(player);
    await auction.save();
    const saved = auction.players[auction.players.length - 1];
    await broadcastAuction(req.params.id);
    res.status(201).json({ ...saved.toObject(), id: saved._id.toString() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/auctions/:id/players/bulk", authMiddleware, async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ error: "Not found" });
    const { players: incoming } = req.body;
    if (!Array.isArray(incoming)) return res.status(400).json({ error: "players array required" });
    const errors = []; const created = [];
    incoming.forEach((p, i) => {
      const row = i + 2;
      if (!p.name?.toString().trim()) { errors.push(`Row ${row}: Player Name required`); return; }
      if (!p.category?.toString().trim()) { errors.push(`Row ${row}: Category required`); return; }
      if (!p.baseValue || isNaN(Number(p.baseValue)) || Number(p.baseValue) <= 0) { errors.push(`Row ${row}: Valid Base Value required`); return; }
      const player = {
        name: String(p.name).trim(), mobile: p.mobile ? String(p.mobile).trim() : "",
        age: Number(p.age)||0, photo: null,
        category: String(p.category).trim(), baseValue: Number(p.baseValue),
        jerseySize: p.jerseySize||"M", trouserSize: p.trouserSize ? String(p.trouserSize):"32",
        jerseyName: p.jerseyName||String(p.name).trim(), jerseyNumber: p.jerseyNumber ? String(p.jerseyNumber):"",
        battingStyle: p.battingStyle ? String(p.battingStyle).trim() : "",
        bowlingStyle: p.bowlingStyle ? String(p.bowlingStyle).trim() : "",
      };
      auction.players.push(player);
      created.push(player);
    });
    await auction.save();
    await broadcastAuction(req.params.id);
    res.json({ created: created.length, errors });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put("/api/auctions/:auctionId/players/:playerId", authMiddleware, upload.single("photo"), async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.auctionId);
    if (!auction) return res.status(404).json({ error: "Not found" });
    const player = auction.players.id(req.params.playerId);
    if (!player) return res.status(404).json({ error: "Player not found" });
    const fields = ["name","mobile","category","baseValue","jerseySize","trouserSize","jerseyName","jerseyNumber","battingStyle","bowlingStyle"];
    fields.forEach(f => { if (req.body[f] !== undefined) player[f] = req.body[f]; });
    if (req.body.age !== undefined) player.age = Number(req.body.age);
    if (req.body.baseValue !== undefined) player.baseValue = Number(req.body.baseValue);
    if (req.file) player.photo = `/uploads/${req.file.filename}`;
    await auction.save();
    await broadcastAuction(req.params.auctionId);
    res.json({ ...player.toObject(), id: player._id.toString() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete("/api/auctions/:auctionId/players/:playerId", authMiddleware, async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.auctionId);
    if (!auction) return res.status(404).json({ error: "Not found" });
    auction.players.pull(req.params.playerId);
    await auction.save();
    await broadcastAuction(req.params.auctionId);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Sponsors ─────────────────────────────────────────────────────────────────
app.post("/api/auctions/:id/sponsors", authMiddleware, upload.single("logo"), async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ error: "Not found" });
    auction.sponsors.push({ name: req.body.name||"", website: req.body.website||"", logo: req.file ? `/uploads/${req.file.filename}` : null });
    await auction.save();
    const saved = auction.sponsors[auction.sponsors.length - 1];
    await broadcastAuction(req.params.id);
    res.status(201).json({ ...saved.toObject(), id: saved._id.toString() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete("/api/auctions/:auctionId/sponsors/:sponsorId", authMiddleware, async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.auctionId);
    if (!auction) return res.status(404).json({ error: "Not found" });
    auction.sponsors.pull(req.params.sponsorId);
    await auction.save();
    await broadcastAuction(req.params.auctionId);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Timer logic ──────────────────────────────────────────────────────────────
function stopTimer(auctionId) {
  if (timers[auctionId]) { clearInterval(timers[auctionId]); delete timers[auctionId]; }
  const s = auctionStates[auctionId];
  if (s) s.timerRunning = false;
}

function startTimer(auctionId) {
  stopTimer(auctionId);
  const s = auctionStates[auctionId];
  if (!s) return;
  s.timerRunning = true;
  timers[auctionId] = setInterval(async () => {
    s.timerSeconds--;
    io.to(auctionId).emit("auction:timer", s.timerSeconds);
    if (s.timerSeconds <= 0) {
      stopTimer(auctionId);
      if (s.currentBidTeam) {
        await finalizePlayer(auctionId);
        const st = auctionStates[auctionId];
        if (!st) return;
        if (st.status !== "admin_decision") {
          st.status = "picking";
          await broadcastAuction(auctionId);
          if (st.nominationMode === "random") setTimeout(() => pickRandomPlayer(auctionId), 2500);
          else setTimeout(async () => { if (st) { st.status = "waiting_pick"; await broadcastAuction(auctionId); } }, 2500);
        }
      } else {
        const st = auctionStates[auctionId];
        if (st) await broadcastAuction(auctionId);
      }
    }
  }, 1000);
}

// ─── Auction game logic ────────────────────────────────────────────────────────
async function pickRandomPlayer(auctionId) {
  const auction = await Auction.findById(auctionId);
  const s = auctionStates[auctionId];
  if (!auction || !s) return;
  if (!s.nominatedIds) s.nominatedIds = [];
  if (!s.round2UnsoldIds) s.round2UnsoldIds = [];

  const available = auction.players.filter(p => p.status === "unsold" && !s.nominatedIds.includes(p._id.toString()));
  const orderedCategories = Array.isArray(s.categoryOrder) && s.categoryOrder.length > 0
    ? s.categoryOrder
    : ["Batter","Bowler","All-Rounder","Wicket-Keeper","Fast Bowler","Spin Bowler","Opening Batter","Middle Order","Finisher"];
  const availableByCategory = available.reduce((map, player) => {
    (map[player.category] = map[player.category] || []).push(player);
    return map;
  }, {});

  if (available.length > 0) {
    let chosenGroup = null;
    for (const category of orderedCategories) {
      if (availableByCategory[category]?.length) {
        chosenGroup = availableByCategory[category];
        break;
      }
    }
    if (!chosenGroup) {
      const remainingCategories = Object.keys(availableByCategory).filter(c => !orderedCategories.includes(c));
      for (const category of remainingCategories) {
        if (availableByCategory[category]?.length) {
          chosenGroup = availableByCategory[category];
          break;
        }
      }
    }
    const chosen = chosenGroup ? chosenGroup[Math.floor(Math.random() * chosenGroup.length)] : available[Math.floor(Math.random() * available.length)];
    emitRollingAnimation(auctionId, auction, chosen);
    return;
  }

  if (!s.round1Complete) {
    s.round1Complete = true; s.round = 2;
    await saveAuctionState(auctionId);
    await broadcastAuction(auctionId);
    io.to(auctionId).emit("auction:round1_complete", { unsoldCount: s.unsoldQueue.length, soldCount: s.soldLog.length });
    if (s.unsoldQueue.length === 0) {
      s.status = "ended"; auction.status = "ended";
      await auction.save(); await saveAuctionState(auctionId);
      await broadcastAuction(auctionId);
      io.to(auctionId).emit("auction:ended", { auction: mongoToClient(auction.toObject()), state: s });
      return;
    }
    setTimeout(() => startRound2(auctionId), 4000);
    return;
  }

  if (s.unsoldQueue.length > 0) {
    const pid = s.unsoldQueue.shift();
    const p = auction.players.id(pid);
    if (p && p.status === "unsold") { emitRollingAnimation(auctionId, auction, p); return; }
    pickRandomPlayer(auctionId); return;
  }

  s.status = "ended"; auction.status = "ended";
  await auction.save(); await saveAuctionState(auctionId);
  await broadcastAuction(auctionId);
  io.to(auctionId).emit("auction:ended", { auction: mongoToClient(auction.toObject()), state: s });
}

async function startRound2(auctionId) {
  const auction = await Auction.findById(auctionId);
  const s = auctionStates[auctionId];
  if (!auction || !s) return;
  if (s.unsoldQueue.length === 0) {
    s.status = "ended"; auction.status = "ended";
    await auction.save(); await saveAuctionState(auctionId);
    io.to(auctionId).emit("auction:ended", { auction: mongoToClient(auction.toObject()), state: s });
    await broadcastAuction(auctionId);
    return;
  }
  pickRandomPlayer(auctionId);
}

function emitRollingAnimation(auctionId, auction, chosenPlayer) {
  const s = auctionStates[auctionId];
  if (!s) return;
  s.status = "picking";
  broadcastAuction(auctionId);
  const others = auction.players.filter(p => p.status === "unsold" && p._id.toString() !== chosenPlayer._id.toString());
  let step = 0;
  const delays = [120, 160, 200, 280, 380, 500];
  function flash() {
    if (step < 6 && others.length > 0) {
      const rand = others[Math.floor(Math.random() * others.length)];
      io.to(auctionId).emit("auction:rolling", { player: { ...rand.toObject(), id: rand._id.toString() }, step });
      setTimeout(flash, delays[step++] || 300);
    } else {
      const cp = { ...chosenPlayer.toObject(), id: chosenPlayer._id.toString() };
      io.to(auctionId).emit("auction:rolling_done", { player: cp });
      setTimeout(() => nominatePlayer(auctionId, chosenPlayer), 400);
    }
  }
  flash();
}

async function nominatePlayer(auctionId, player) {
  const auction = await Auction.findById(auctionId);
  const s = auctionStates[auctionId];
  if (!auction || !s) return;
  const pid = player._id.toString();
  if (!s.nominatedIds.includes(pid)) s.nominatedIds.push(pid);
  const cp = { ...player.toObject(), id: pid };
  s.currentPlayer = cp; s.currentBid = player.baseValue;
  s.currentBidTeam = null; s.bidHistory = [];
  s.timerSeconds = auction.timerSeconds || 30;
  s.status = "live"; auction.status = "live";
  await auction.save();
  await saveAuctionState(auctionId);
  await broadcastAuction(auctionId);
  io.to(auctionId).emit("auction:player_nominated", { player: cp });
  startTimer(auctionId);
}

async function finalizePlayer(auctionId) {
  const auction = await Auction.findById(auctionId);
  const s = auctionStates[auctionId];
  if (!auction || !s || !s.currentPlayer) return;
  const player = auction.players.id(s.currentPlayer.id || s.currentPlayer._id);
  if (!player) return;

  if (s.currentBidTeam) {
    const team = auction.teams.id(s.currentBidTeam.id || s.currentBidTeam._id);
    if (team) {
      player.status = "sold"; player.soldTo = team._id.toString(); player.soldPrice = s.currentBid;
      team.players.push(player._id.toString()); team.spent += s.currentBid; team.purse -= s.currentBid;
      const cp = { ...player.toObject(), id: player._id.toString() };
      const ct = { id: team._id.toString(), name: team.name, color: team.color };
      s.soldLog.unshift({ player: cp, team: ct, price: s.currentBid, ts: new Date().toISOString() });
      io.to(auctionId).emit("auction:sold", { player: cp, team: ct, price: s.currentBid });
    }
  } else {
    if (s.round1Complete && s.round === 2) {
      player.status = "unsold";
      s.round2UnsoldIds.push(player._id.toString());
      s.pendingDecision = { ...player.toObject(), id: player._id.toString() };
      s.status = "admin_decision";
      const cp = { ...player.toObject(), id: player._id.toString() };
      io.to(auctionId).emit("auction:unsold", { player: cp });
      io.to(auctionId).emit("auction:admin_decision_required", { player: cp, message: `${player.name} is unsold after Round 2. Choose an action.` });
    } else {
      player.status = "unsold";
      s.unsoldQueue.push(player._id.toString());
      io.to(auctionId).emit("auction:unsold", { player: { ...player.toObject(), id: player._id.toString() } });
    }
  }

  s.currentPlayer = null; s.currentBid = 0; s.currentBidTeam = null; s.bidHistory = [];
  await auction.save();
  await saveAuctionState(auctionId);
  await broadcastAuction(auctionId);
}

// ─── Socket.IO ────────────────────────────────────────────────────────────────
io.on("connection", (socket) => {

  socket.on("join:auction", async (auctionId) => {
    socket.join(auctionId);
    const auction = await Auction.findById(auctionId).lean();
    const state   = auctionStates[auctionId] || auction?.state;
    if (!auctionStates[auctionId] && state) auctionStates[auctionId] = state;
    if (auction) socket.emit("auction:update", { auction: mongoToClient(auction), state });
  });

  socket.on("admin:start", async ({ auctionId }) => {
    const s = auctionStates[auctionId];
    if (!s) return;
    if (!["waiting","paused","waiting_pick"].includes(s.status)) return;
    if (s.currentPlayer) { startTimer(auctionId); s.status = "live"; await broadcastAuction(auctionId); }
    else if (s.nominationMode === "random") pickRandomPlayer(auctionId);
    else { s.status = "waiting_pick"; await broadcastAuction(auctionId); }
  });

  socket.on("admin:set_mode", async ({ auctionId, mode }) => {
    const s = auctionStates[auctionId];
    if (s && ["random","manual"].includes(mode)) { s.nominationMode = mode; await broadcastAuction(auctionId); }
  });

  socket.on("admin:set_category_order", async ({ auctionId, categoryOrder }) => {
    const s = auctionStates[auctionId];
    if (!s || !Array.isArray(categoryOrder)) return;
    s.categoryOrder = categoryOrder.map(String).filter(c => c.trim());
    await saveAuctionState(auctionId);
    await broadcastAuction(auctionId);
  });

  socket.on("admin:next", async ({ auctionId }) => {
    const s = auctionStates[auctionId];
    if (s?.status === "admin_decision") return;
    stopTimer(auctionId);
    if (!s) return;
    if (s.currentPlayer) {
      const auction = await Auction.findById(auctionId);
      const p = auction?.players.id(s.currentPlayer.id);
      if (p && p.status === "unsold") s.unsoldQueue.push(p._id.toString());
    }
    s.currentPlayer = null; s.currentBid = 0; s.currentBidTeam = null; s.bidHistory = [];
    if (s.nominationMode === "random") pickRandomPlayer(auctionId);
    else { s.status = "waiting_pick"; await broadcastAuction(auctionId); }
  });

  socket.on("admin:pause", async ({ auctionId }) => {
    const s = auctionStates[auctionId];
    if (s?.status === "admin_decision") return;
    stopTimer(auctionId);
    if (s) { s.status = "paused"; await broadcastAuction(auctionId); }
  });

  socket.on("admin:resume", async ({ auctionId }) => {
    const s = auctionStates[auctionId];
    if (s?.currentPlayer) { s.status = "live"; startTimer(auctionId); await broadcastAuction(auctionId); }
  });

  socket.on("admin:sold", async ({ auctionId }) => {
    const s = auctionStates[auctionId];
    if (s?.status === "admin_decision") return;
    if (!s || !s.currentBidTeam) {
      socket.emit("admin:error", { message: "Cannot mark sold because there is no active bid." });
      return;
    }
    stopTimer(auctionId); await finalizePlayer(auctionId);
    if (!s) return;
    if (s.status !== "admin_decision") {
      s.status = "picking"; await broadcastAuction(auctionId);
      if (s.nominationMode === "random") setTimeout(() => pickRandomPlayer(auctionId), 2500);
      else setTimeout(async () => { if (s) { s.status = "waiting_pick"; await broadcastAuction(auctionId); } }, 2500);
    }
  });

  socket.on("admin:unsold", async ({ auctionId }) => {
    const s = auctionStates[auctionId];
    if (s?.status === "admin_decision") return;
    stopTimer(auctionId);
    if (s) s.currentBidTeam = null;
    await finalizePlayer(auctionId);
    if (!s) return;
    if (s.status !== "admin_decision") {
      s.status = "picking"; await broadcastAuction(auctionId);
      if (s.nominationMode === "random") setTimeout(() => pickRandomPlayer(auctionId), 2500);
      else setTimeout(async () => { if (s) { s.status = "waiting_pick"; await broadcastAuction(auctionId); } }, 2500);
    }
  });

  socket.on("admin:decision", async ({ auctionId, action, teamId, customPrice }) => {
    const auction = await Auction.findById(auctionId);
    const s = auctionStates[auctionId];
    if (!auction || !s || !s.pendingDecision) return;
    const player = auction.players.id(s.pendingDecision.id || s.pendingDecision._id);
    if (!player) return;

    if (action === "final_unsold") {
      player.status = "final_unsold";
      io.to(auctionId).emit("auction:final_unsold", { player: { ...player.toObject(), id: player._id.toString() } });
      s.pendingDecision = null; s.status = "picking";
      await auction.save(); await saveAuctionState(auctionId);
      await broadcastAuction(auctionId);
      setTimeout(() => pickRandomPlayer(auctionId), 800);

    } else if (action === "sell_manual") {
      const team = auction.teams.id(teamId);
      if (!team) return;
      const price = Number(customPrice) || player.baseValue;
      if (team.purse < price) {
        socket.emit("admin:error", { message: "This team does not have enough balance for that price." });
        return;
      }
      const validation = validateBidForTeam({
        purse: team.purse,
        playersBought: team.players.length,
        playersPerTeam: auction.playersPerTeam || 0,
        minimumBid: auction.minimumBid || 0,
        bidAmount: price,
      });
      if (!validation.isValid) {
        socket.emit("admin:error", { message: validation.message || "This price exceeds the remaining budget rule." });
        return;
      }
      player.status = "sold"; player.soldTo = team._id.toString(); player.soldPrice = price;
      team.players.push(player._id.toString()); team.spent += price; team.purse -= price;
      const cp = { ...player.toObject(), id: player._id.toString() };
      const ct = { id: team._id.toString(), name: team.name, color: team.color };
      s.soldLog.unshift({ player: cp, team: ct, price, ts: new Date().toISOString() });
      io.to(auctionId).emit("auction:sold", { player: cp, team: ct, price });
      s.pendingDecision = null; s.status = "picking";
      await auction.save(); await saveAuctionState(auctionId);
      await broadcastAuction(auctionId);
      setTimeout(() => pickRandomPlayer(auctionId), 800);

    } else if (action === "rebid") {
      player.status = "unsold";
      s.round2UnsoldIds = s.round2UnsoldIds.filter(id => id !== player._id.toString());
      s.unsoldQueue.push(player._id.toString());
      s.pendingDecision = null; s.status = "picking";
      await auction.save(); await saveAuctionState(auctionId);
      await broadcastAuction(auctionId);
      setTimeout(() => pickRandomPlayer(auctionId), 800);
    }
  });

  socket.on("admin:nominate", async ({ auctionId, playerId }) => {
    const s = auctionStates[auctionId];
    if (s?.status === "admin_decision") return;
    stopTimer(auctionId);
    if (!s) return;
    if (s.currentPlayer) {
      const auction = await Auction.findById(auctionId);
      const cp = auction?.players.id(s.currentPlayer.id);
      if (cp && cp.status === "unsold") s.unsoldQueue.push(cp._id.toString());
    }
    s.currentPlayer = null; s.currentBid = 0; s.currentBidTeam = null; s.bidHistory = [];
    const auction = await Auction.findById(auctionId);
    const player = auction?.players.id(playerId);
    if (player && player.status === "unsold") nominatePlayer(auctionId, player);
  });

  socket.on("bid:up", async ({ auctionId, teamId }) => {
    const auction = await Auction.findById(auctionId);
    const s = auctionStates[auctionId];
    if (!auction || !s || (s.status !== "live" && s.status !== "paused") || !s.currentPlayer) return;
    const team = auction.teams.id(teamId);
    if (!team) return;
    const firstBid = !s.currentBidTeam;
    const newBid = firstBid ? Math.max(s.currentPlayer.baseValue, s.currentBid) : s.currentBid + auction.bidIncrement;
    if (team.purse < newBid) { socket.emit("bid:error", { message: "Insufficient purse!" }); return; }
    const validation = validateBidForTeam({
      purse: team.purse,
      playersBought: team.players.length,
      playersPerTeam: auction.playersPerTeam || 0,
      minimumBid: auction.minimumBid || 0,
      bidAmount: newBid,
    });
    if (!validation.isValid) {
      socket.emit("bid:error", { message: validation.message || "This bid exceeds the remaining budget rule." });
      return;
    }
    s.currentBid = newBid;
    s.currentBidTeam = { id: team._id.toString(), name: team.name, color: team.color };
    s.timerSeconds = Math.max(5, Math.round((auction.timerSeconds || 30) * 0.5));
    s.bidHistory.unshift({ teamId: team._id.toString(), teamName: team.name, color: team.color, amount: newBid, ts: new Date().toISOString() });
    if (s.bidHistory.length > 10) s.bidHistory = s.bidHistory.slice(0, 10);
    io.to(auctionId).emit("bid:new", { teamId: team._id.toString(), teamName: team.name, color: team.color, amount: newBid });
    await broadcastAuction(auctionId);
  });

  socket.on("bid:down", async ({ auctionId, teamId }) => {
    const auction = await Auction.findById(auctionId);
    const s = auctionStates[auctionId];
    if (!auction || !s || (s.status !== "live" && s.status !== "paused") || !s.currentPlayer) return;
    if (!s.currentBidTeam || s.currentBidTeam.id !== teamId) { socket.emit("bid:error", { message: "You are not the current bidder" }); return; }
    const newBid = Math.max(s.currentPlayer.baseValue, s.currentBid - auction.bidIncrement);
    const prev = s.bidHistory[1];
    if (newBid === s.currentBid) {
      if (!prev) {
        // first/only bid withdrawn: keep player live and clear current bidder
        s.currentBidTeam = null;
        s.bidHistory.shift();
        io.to(auctionId).emit("bid:new", { teamId: null, teamName: null, color: null, amount: newBid });
        await broadcastAuction(auctionId);
      }
      return;
    }
    s.currentBid = newBid;
    s.currentBidTeam = prev ? { id: prev.teamId, name: prev.teamName, color: prev.color } : null;
    s.bidHistory.shift();
    io.to(auctionId).emit("bid:new", { teamId: prev?.teamId, teamName: prev?.teamName, color: prev?.color, amount: newBid });
    await broadcastAuction(auctionId);
  });

  socket.on("disconnect", () => {});
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`\n🏏 Cricket Platform v3 (MongoDB): http://localhost:${PORT}\n`));
