# Stock & Coin Live

A live dashboard for 20 large US stocks and 5 major crypto coins: prices move on the screen without refreshing, and each asset has a detail page with its daily numbers and the latest news.

Live demo: **https://market.adharul.my.id** (one click, no sign-up). API health: https://market-api.adharul.my.id/health

| Landing page | Markets, stocks tab | Asset detail on a phone |
| --- | --- | --- |
| ![Landing page](docs/screenshots/landing-desktop.png) | ![Markets page with the stocks tab and the market-closed banner](docs/screenshots/markets-desktop.png) | <img src="docs/screenshots/detail-phone.png" alt="Apple detail page on a phone" width="220"> |

**Not financial advice.** The app shows public market data for learning only.

## What this proves

- **Realtime**: one server poller fetches prices and pushes only the ones that changed to every open browser over Socket.IO; the changed rows flash green or red.
- **Two third-party APIs within their free limits**: Finnhub (stock prices, profiles, news) and CoinGecko (coin prices, one call for all 5 coins). Only the poller calls the price APIs, it runs only while at least one visitor is connected, and it stops polling stocks while the US market is closed.
- **Caching with Redis**: the last known prices, plus profiles (24 h) and news (30 min), so the pages answer from Redis and keep working (with an "old data" warning) when an API fails.
- **Market hours done right**: the US market hours are computed in New York time and shown in WIB, correct with and without US daylight saving time; the Koin tab opens first while stocks are closed.
- **Full-stack with tests**: Express + Sequelize + PostgreSQL, React + Redux Toolkit, Jest + Supertest with the external APIs mocked, CI on GitHub Actions.

## Where to look in the code

| File | Why |
| ---- | --- |
| [server/poller.js](server/poller.js) | The one poller: 30 s loop, market-hours rule, starts with the first visitor and stops with the last, emits only changed prices |
| [server/controllers/AssetController.js](server/controllers/AssetController.js) | `GET /assets` and `GET /assets/:symbol`: prices from Redis, profile and news fetched only on a cache miss |
| [server/helpers/market.js](server/helpers/market.js) | US market open/closed and the next opening, with daylight saving time handled by `Intl` |
| [server/__tests__/poller.test.js](server/__tests__/poller.test.js) | Poller tests with fake timers: start/stop, closed market, API errors, the `prices` event |
| [client/src/pages/MarketsPage.jsx](client/src/pages/MarketsPage.jsx) | Live table: Socket.IO updates, flash, LIVE indicator, market banner |

## How it works

```mermaid
flowchart LR
  Finnhub[Finnhub] -->|stock prices, every 30 s while the market is open| Poller
  CoinGecko[CoinGecko] -->|coin prices, every 30 s| Poller
  Poller[Server poller] -->|last known prices| Redis[(Redis)]
  Poller -->|Socket.IO prices event, changed only| Browser[React client]
  Browser -->|REST + JWT| API[Express API]
  API --> Redis
  API --> DB[(PostgreSQL: User, Asset)]
```

Four routes (`GET /health`, `POST /demo-login`, `GET /assets`, `GET /assets/:symbol`) and one Socket.IO event (`prices`). The poller checks prices every 30 seconds and sends only those that changed; CoinGecko's free data itself updates about every 1–2 minutes, so the coin prices move at that pace.

## Stack

| Part | Tools |
| ---- | ----- |
| Server | Node.js, Express, Socket.IO, Sequelize, PostgreSQL, Redis, axios, jsonwebtoken |
| Data | Finnhub API (key), CoinGecko API (no key) |
| Client | React (Vite), React Router, Redux Toolkit, Socket.IO client, Axios, Tailwind CSS, daisyUI |
| Tests and CI | Jest, Supertest, GitHub Actions (with PostgreSQL and Redis services) |

API contract: [api_doc.md](api_doc.md). Product plan and stories: [docs/PRD.md](docs/PRD.md).

## Demo

There is no sign-up: the "Coba demo" button on the landing page logs in as the demo user `demo@mail.com`.

## Run locally

Requires Node.js 20+, PostgreSQL, and Docker (for Redis).

```bash
# Redis in Docker (container stock-coin-live-redis, port 6379)
docker compose up -d

# databases
createdb stock_coin_live_dev
createdb stock_coin_live_test

# server (http://localhost:3002)
cd server
cp .env.example .env          # set FINNHUB_API_KEY, DATABASE_URL, DATABASE_URL_TEST, JWT_SECRET, DEMO_MODE, REDIS_URL, REDIS_URL_TEST
npm install
npx sequelize-cli db:migrate
npm run reset:demo            # seed the demo user, 20 stocks, and 5 coins
npm run dev

# client (http://localhost:5175)
cd ../client
cp .env.example .env          # VITE_API_URL=http://localhost:3002
npm install
npm run dev
```

CoinGecko needs no key. A free Finnhub key is enough: the poller stays under its 60 calls per minute.

## Tests

```bash
cd server
NODE_ENV=test npx sequelize-cli db:migrate
npm test                      # Finnhub, CoinGecko, and the cache are mocked where a test needs it
```

The tests use the local Redis (database 1) and the test database. CI runs the same tests with PostgreSQL and Redis services, and lints and builds the client, on every pull request.

## Production

- **Client**: Vercel, built from `client/` with `VITE_API_URL`. `client/vercel.json` sends every route to `index.html`, so a refresh on `/markets` or `/assets/AAPL` works.
- **Server**: one shared EC2 instance. nginx is the only entry (HTTPS with Let's Encrypt via certbot) and passes the WebSocket upgrade headers for Socket.IO; the app port is not public. pm2 keeps the app running and restarts it after a reboot.
- **Redis**: installed on the same server (no Docker there), listening on localhost only, with a small memory limit; it holds cached data only.
- **Database**: PostgreSQL on Neon. The production config turns on SSL (Neon accepts encrypted connections only) and turns off SQL logging.

## Operations

### Daily demo reset

The demo data is restored every day at 03:00 WIB, whatever the last visitor did. The reset runs the seeder, which empties the tables, restarts the ids, and inserts the demo data again (the demo user `demo@mail.com`, 20 stocks, and 5 coins). It can be run any number of times: sequelize-cli does not record seeders by default.

Old tokens can point to a user id that no longer exists after a reset; they then answer 401 (the auth middleware loads the user from the database), and the app sends the visitor back to the landing page.

Redis is not reset: it only holds cached prices, profiles, and news, not visitor data.

```bash
cd server
npm run reset:demo
```

On the server, one crontab line (`crontab -e`). Cron uses the server clock, which is UTC on EC2, so 03:00 WIB is 20:00 UTC:

```
0 20 * * * cd /srv/stock-coin-live/server && NODE_ENV=production /usr/bin/npm run reset:demo >> /home/ubuntu/logs/stock-coin-live-reset.log 2>&1
```

This is the line used on the live server. Adjust the paths to your own checkout and create the log folder first (`mkdir -p /home/ubuntu/logs`). If Node.js was installed with nvm, cron does not see it: use the full path from `which npm`. `sequelize-cli` is a dev dependency, so install the server with `npm ci` (not `--omit=dev`).
