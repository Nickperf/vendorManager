# Vendor Manager

A full-stack web app to manage vendor contacts and feedback (handyman, AC repair, plumber, etc.)

**Stack:** Node.js + Express · PostgreSQL · Vanilla HTML/CSS/JS

---

## Project structure

```
vendor-manager/
├── public/           ← Frontend (HTML, CSS, JS)
│   ├── index.html
│   ├── style.css
│   └── app.js
├── db.js             ← PostgreSQL connection + table setup
├── server.js         ← Express API server
├── package.json
├── .env.example      ← Copy to .env and fill in values
├── .gitignore
├── railway.json      ← Railway deployment config
└── README.md
```

---

## Run locally

### 1. Install PostgreSQL

- Mac: `brew install postgresql` then `brew services start postgresql`
- Windows: Download from https://www.postgresql.org/download/windows/

### 2. Create a database

```bash
psql postgres
CREATE DATABASE vendor_manager;
\q
```

### 3. Install dependencies

```bash
npm install
```

### 4. Set up environment variables

```bash
cp .env.example .env
```

Edit `.env` with your local database credentials:

```
DATABASE_URL=postgresql://YOUR_MAC_USERNAME@localhost:5432/vendor_manager
NODE_ENV=development
PORT=3000
```

> On Mac with the default PostgreSQL install, the username is usually your Mac login name and no password is needed.

### 5. Start the server

```bash
npm run dev        # with auto-restart (uses nodemon)
# or
npm start          # plain node
```

Open http://localhost:3000

---

## Deploy to Railway

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/vendor-manager.git
git branch -M main
git push -u origin main
```

### Step 2 — Create Railway project

1. Go to https://railway.app → New Project
2. Click **Deploy from GitHub repo**
3. Authorize Railway → select `vendor-manager`
4. Railway starts building automatically

### Step 3 — Add a PostgreSQL database

1. Inside your Railway project click **+ New Service → Database → PostgreSQL**
2. Railway creates the database and adds `DATABASE_URL` to your environment automatically

### Step 4 — Set environment variables

In your Railway service → **Variables** tab, add:

```
NODE_ENV=production
```

`DATABASE_URL` is already set automatically by the PostgreSQL plugin.

### Step 5 — Get your live URL

Go to **Settings → Networking → Generate Domain**. Your app is live at:

```
https://vendor-manager-production.up.railway.app
```

---

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/vendors | List all vendors with avg rating |
| POST | /api/vendors | Create a vendor |
| PUT | /api/vendors/:id | Update a vendor |
| DELETE | /api/vendors/:id | Delete a vendor |
| GET | /api/vendors/:id/feedback | Get feedback for a vendor |
| POST | /api/vendors/:id/feedback | Add feedback |
| DELETE | /api/feedback/:id | Delete a feedback entry |

---

## Future ideas

- User authentication (login / signup)
- Photo uploads for vendors
- Export contacts to CSV
- Email reminders for annual service checks
