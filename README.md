# SharePerfect — Live Indian Stock Tracker

A fast, self-hostable Indian NSE/BSE stock tracker with live Yahoo Finance quotes, **My Shares** portfolio tracking, **Watchlist** (7-day details), **GOLDZone** (strong shares under ₹200 & under ₹50), **AlertJone** (5%+ drop alerts & high-risk flags), **Price Alerts**, and full historical charts with support/resistance levels.

## Quick Start (Free — Local Machine)

1. Clone this repository:
   ```bash
   git clone <your-repo-url>
   cd shareperfect
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
4. Start the app:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

Built-in **Email & Password** Sign Up / Login works **100% free out of the box** — no paid database or API keys required. User accounts and saved portfolios (`My Shares`, `Watchlist`, `AlertJone`, `Price Alerts`) are stored locally inside the git-ignored `data/` folder.

## Optional: Enable Free Google Sign-In

If you want users running this app from GitHub to sign in with Google for free (no credit card required):

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create a free project.
2. Go to **APIs & Services → OAuth consent screen** and configure **External** (add your test emails or publish).
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID → Web application**.
4. Add your authorized JavaScript origin (e.g. `http://localhost:3000` and your deployed domain).
5. Copy the **Client ID** (ends with `.apps.googleusercontent.com`) into `.env`:
   ```env
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   ```
6. Restart the server (`npm run dev`). The **Continue with Google** button activates automatically.

## Key Pages

- **Dashboard**: 3-day profit streak shares, continuation outlook, and recently listed IPOs (last 1 month) profit table.
- **My Shares**: Add your owned shares with buy rate, quantity, live current rate, P&L (`₹` & `%`), Day High/Low, and 52-Week High/Low range bar. Click any share to open its chart.
- **Watchlist**: Live auto-refreshing quotes with 7-day OHLCV breakdown and direct Chart button.
- **GOLDZone**: Fundamentally strong NSE shares under ₹200 with filters including **Under ₹50**, **Under ₹100**, **Under ₹150**, and **Deep Discount 25%+**.
- **AlertJone**: Automatically synced to your Watchlist — flags 5%+ drops, red high-risk fall warnings, and green bullish recovery explanations.
- **Price Alerts**: Custom target alerts (`above`, `below`, `drop %`) with in-app & browser notifications.
- **Stock History**: Interactive multi-range charts (`1M`–`MAX`) with automatic **R1/R2** target and **S1/S2** support lines plus CSV export.
- **Floating Right Dock**: Glossy black floating menu with **Back** (previous page), **Create** (quick add share / watchlist / alert), **Notifications**, and **Account**.

## Security Notes

- Passwords are salted and hashed with `crypto.scrypt` on the server and verified with constant-time comparison.
- Session tokens are random opaque tokens hashed with SHA-256 on the server and kept only in React memory on the client (never stored in `localStorage`).
- Google ID tokens are verified server-side against Google's token endpoint and checked against `GOOGLE_CLIENT_ID`.
- Personal account files are stored inside `data/`, which is listed in `.gitignore`.
