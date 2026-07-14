# 🏏 Cricket Auction Platform v3

Full-stack cricket auction app — React + Node.js + Socket.IO + JWT Auth.

---

## Quick Start

```bash
# Terminal 1 — Backend
cd server
npm install
npm run dev        # runs on http://localhost:4000

# Terminal 2 — Frontend
cd client
npm install
npm start          # runs on http://localhost:3000
```

---

## What's New in v3

### 1. User Auth (JWT)
- Register with username + email or phone + password
- Login with email / phone / username
- Forgot password — reset via email/phone
- Protected routes — must be logged in to access
- User profile: edit username, change password

### 2. Auction Form — Venue Field
- Create/edit auction now includes Venue field (shown in header and details)

### 3. Players Tab — Search
- Search box filters by name, category, or mobile number in real-time

### 4. Add Player — Jersey Name & Number
- Removed "Skills" field
- Added: Jersey Name, Jersey Number

### 5. Bulk Import via Excel
- Upload .xlsx, .xls, or .csv file
- Download sample Excel template
- Required columns: Player Name*, Category*, Base Value*
- Optional: Mobile, Age, Jersey Name, Jersey Number, Jersey Size, Trouser Size
- Proper row-by-row error messages for invalid data

### 6. Edit Auction
- Edit button (✏️) on each auction card
- Edit name, date, time, venue, currency, timer, points, bids, live stream

### 7. Live Stream Option
- Choose platform: YouTube, Facebook, Instagram, Twitch, Custom URL
- Stream URL shown as clickable link during live auction

### 8. Random / Manual Player Selection
- 🎲 Random mode: after sold/unsold, next player auto-selected with slot-machine animation
- ✋ Manual mode: after sold/unsold, shows "Pick Player" prompt — admin searches & picks
- Toggle between modes in the live auction header bar

### 9. Custom Auction Timer
- Set timer per auction (10–300 seconds) in Create/Edit Auction form
- Timer resets to min(15s, max) on each new bid

### 10. Multi-Currency Support
- INR (₹), USD ($), GBP (£), AED (د.إ), LKR (Rs)
- Set per auction — applies throughout auction and live bidding display

---

## File Structure

```
cricket-platform/
├── server/
│   ├── index.js          ← Express + Socket.IO + JWT auth
│   └── package.json      ← bcryptjs + jsonwebtoken added
└── client/src/
    ├── api.js            ← Auth helpers + currency formatter
    ├── App.js            ← Protected routes
    ├── context/
    │   ├── AuthContext.js   ← User state, login/logout
    │   └── SocketContext.js
    └── pages/
        ├── AuthPage.js      ← Login / Register / Forgot Password
        ├── ProfilePage.js   ← User profile + logout
        ├── HomePage.js      ← Auction list + create/edit
        ├── AuctionPage.js   ← Teams, Players (search+bulk), Sponsors, Details
        └── LiveAuctionPage.js ← Live bidding + mode toggle + currency
```

---

## API Reference

### Auth (public)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/forgot-password` | Reset password |

### Auth (protected — needs Bearer token)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/auth/me` | Get profile |
| PUT | `/api/auth/profile` | Update profile |
| GET | `/api/auctions` | My auctions |
| POST | `/api/auctions` | Create auction |
| PUT | `/api/auctions/:id` | Edit auction |
| DELETE | `/api/auctions/:id` | Delete auction |
| POST | `/api/auctions/:id/players/bulk` | Bulk import players |

### Socket Events
| Event | Direction | Description |
|-------|-----------|-------------|
| `admin:set_mode` | Client → Server | `{ auctionId, mode: "random"\|"manual" }` |
| `auction:rolling` | Server → All | Slot-machine flash |
| `auction:rolling_done` | Server → All | Final player locked |
| `auction:player_nominated` | Server → All | Bidding starts |
| `auction:sold` | Server → All | Player sold |
| `auction:unsold` | Server → All | Player unsold |

---

## Excel Bulk Import Format

| Player Name* | Category* | Base Value* | Mobile | Age | Jersey Name | Jersey Number | Jersey Size | Trouser Size |
|---|---|---|---|---|---|---|---|---|
| Arjun Sharma | Batter | 500000 | 9876543210 | 25 | Arjun | 10 | M | 32 |

Valid categories: Batter, Bowler, All-Rounder, Wicket-Keeper, Fast Bowler, Spin Bowler, Opening Batter, Middle Order, Finisher
