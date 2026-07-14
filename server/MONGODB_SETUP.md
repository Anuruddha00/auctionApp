# 🍃 MongoDB Atlas Setup Guide

Follow these steps to connect your Cricket Auction app to MongoDB Atlas (free cloud database).

---

## Step 1 — Create a Free Atlas Account

1. Go to **https://www.mongodb.com/atlas**
2. Click **Try Free** → Sign up (Google or email)
3. Choose **Free tier (M0)** — no credit card needed

---

## Step 2 — Create a Cluster

1. After login, click **Build a Database**
2. Choose **M0 FREE** (512 MB free storage)
3. Pick a cloud provider (AWS / Google / Azure) and region closest to you
4. Click **Create** → wait ~2 minutes

---

## Step 3 — Create a Database User

1. In the left sidebar → **Database Access**
2. Click **Add New Database User**
3. Choose **Password** authentication
4. Enter a username and password (save these!)
5. Under "Database User Privileges" → select **Atlas admin** (or **Read and write to any database**)
6. Click **Add User**

---

## Step 4 — Whitelist Your IP Address

1. Left sidebar → **Network Access**
2. Click **Add IP Address**
3. Click **Allow Access from Anywhere** (adds `0.0.0.0/0`)
   - ⚠️ For production, add only your server's specific IP instead
4. Click **Confirm**

---

## Step 5 — Get Your Connection String

1. Left sidebar → **Database** → click **Connect** on your cluster
2. Choose **Drivers**
3. Select **Node.js** driver, version **5.5 or later**
4. Copy the connection string — it looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

---

## Step 6 — Configure Your App

1. In the `server/` folder, copy `.env.example` to `.env`:
   ```bash
   cd server
   cp .env.example .env
   ```

2. Open `server/.env` and fill in your values:
   ```env
   MONGODB_URI=mongodb+srv://yourUsername:yourPassword@cluster0.xxxxx.mongodb.net/cricket_auction?retryWrites=true&w=majority
   JWT_SECRET=any_long_random_string_here_minimum_32_chars
   PORT=4000
   ```
   - Replace `yourUsername` and `yourPassword` with the user you created in Step 3
   - Replace `cluster0.xxxxx` with your actual cluster address
   - Add `cricket_auction` as the database name (Atlas creates it automatically)

---

## Step 7 — Install and Run

```bash
# Install new dependency (mongoose)
cd server
npm install

# Start server
npm run dev
```

You should see:
```
✅  MongoDB Atlas connected
🏏  Cricket Platform v3 (MongoDB): http://localhost:4000
```

---

## What Gets Stored in MongoDB

| Collection | What it stores |
|---|---|
| `users` | User accounts (hashed passwords, email, phone) |
| `auctions` | Everything — auction settings, teams, players, sponsors, auction state |

All data **persists across server restarts** now. Previously, restarting the server lost all data.

---

## Troubleshooting

| Error | Fix |
|---|---|
| `MONGODB_URI is not set` | Create `server/.env` from `.env.example` |
| `Authentication failed` | Wrong username/password in connection string |
| `IP not whitelisted` | Go to Atlas → Network Access → Allow your IP |
| `querySrv ENOTFOUND` | No internet connection or wrong cluster address |
| `MongooseServerSelectionError` | Check Network Access — add `0.0.0.0/0` temporarily to test |

---

## View Your Data in Atlas

1. Atlas Dashboard → **Browse Collections**
2. Select `cricket_auction` database
3. You'll see `users` and `auctions` collections with all your data
