const mongoose = require("mongoose");

// ─── User ─────────────────────────────────────────────────────────────────────
const UserSchema = new mongoose.Schema({
  username:  { type: String, required: true, unique: true, trim: true },
  email:     { type: String, default: "", trim: true },
  phone:     { type: String, default: "", trim: true },
  password:  { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
// Compound index: email unique only when non-empty
UserSchema.index({ email: 1 }, { unique: true, sparse: true, partialFilterExpression: { email: { $gt: "" } } });
UserSchema.index({ phone: 1 }, { unique: true, sparse: true, partialFilterExpression: { phone: { $gt: "" } } });

// ─── Sponsor (embedded) ────────────────────────────────────────────────────────
const SponsorSchema = new mongoose.Schema({
  name:    String,
  website: String,
  logo:    String,
}, { _id: true });

// ─── Player (embedded inside Auction) ─────────────────────────────────────────
const PlayerSchema = new mongoose.Schema({
  name:         { type: String, required: true },
  mobile:       { type: String, default: "" },
  age:          { type: Number, default: 0 },
  photo:        { type: String, default: null },
  category:     { type: String, default: "Batter" },
  baseValue:    { type: Number, default: 100000 },
  jerseySize:   { type: String, default: "M" },
  trouserSize:  { type: String, default: "32" },
  jerseyName:   { type: String, default: "" },
  jerseyNumber: { type: String, default: "" },
  battingStyle: { type: String, default: "" },
  bowlingStyle: { type: String, default: "" },
  status:       { type: String, enum: ["unsold","sold","final_unsold"], default: "unsold" },
  soldTo:       { type: String, default: null },
  soldPrice:    { type: Number, default: null },
}, { _id: true });

// ─── Team (embedded inside Auction) ───────────────────────────────────────────
const TeamSchema = new mongoose.Schema({
  name:        { type: String, required: true },
  description: { type: String, default: "" },
  logo:        { type: String, default: null },
  color:       { type: String, default: "#f0b429" },
  purse:       { type: Number, default: 1000000 },
  spent:       { type: Number, default: 0 },
  players:     [String], // array of player _id strings
}, { _id: true });

// ─── AuctionState (embedded inside Auction) ────────────────────────────────────
const AuctionStateSchema = new mongoose.Schema({
  status:         { type: String, default: "waiting" },
  currentPlayer:  { type: mongoose.Schema.Types.Mixed, default: null },
  currentBid:     { type: Number, default: 0 },
  currentBidTeam: { type: mongoose.Schema.Types.Mixed, default: null },
  bidHistory:     [mongoose.Schema.Types.Mixed],
  timerSeconds:   { type: Number, default: 30 },
  soldLog:        [mongoose.Schema.Types.Mixed],
  unsoldQueue:    [String],
  nominationMode: { type: String, default: "random" },
  round:          { type: Number, default: 1 },
  round1Complete: { type: Boolean, default: false },
  categoryOrder:   { type: [String], default: () => ["Batter","Bowler","All-Rounder","Wicket-Keeper","Fast Bowler","Spin Bowler","Opening Batter","Middle Order","Finisher"] },
  nominatedIds:   [String],
  round2UnsoldIds:[String],
  pendingDecision:{ type: mongoose.Schema.Types.Mixed, default: null },
}, { _id: false });

// ─── Auction ──────────────────────────────────────────────────────────────────
const AuctionSchema = new mongoose.Schema({
  ownerId:            { type: String, required: true, index: true },
  name:               { type: String, required: true },
  logo:               { type: String, default: null },
  date:               { type: String, default: "" },
  time:               { type: String, default: "" },
  venue:              { type: String, default: "" },
  pointsBalance:      { type: Number, default: 1000000 },
  minimumBid:         { type: Number, default: 100000 },
  bidIncrement:       { type: Number, default: 100000 },
  playersPerTeam:     { type: Number, default: 11 },
  currency:           { type: String, default: "LKR" },
  timerSeconds:       { type: Number, default: 30 },
  liveStreamUrl:      { type: String, default: "" },
  liveStreamPlatform: { type: String, default: "" },
  status:             { type: String, enum: ["draft","live","ended"], default: "draft" },
  teams:              [TeamSchema],
  players:            [PlayerSchema],
  sponsors:           [SponsorSchema],
  state:              { type: AuctionStateSchema, default: () => ({}) },
  createdAt:          { type: Date, default: Date.now },
});

const User    = mongoose.model("User",    UserSchema);
const Auction = mongoose.model("Auction", AuctionSchema);

module.exports = { User, Auction };
