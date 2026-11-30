# PRD: Stock & Coin Live

|          |                                                                     |
| -------- | ------------------------------------------------------------------- |
| Product  | Stock & Coin Live                                                   |
| Version  | 1.2 (27 Nov 2026): scope trimmed in E6-04 (no AI summary, no register/login, no watchlist) |
| Author   | @i-adharul                                                          |
| Status   | Draft for build                                                     |
| Replaces | `snp-500-ai` (about 8,500 lines; this version stays under 2,000) |

This document answers **what is built, for whom, and why**. The request and response contract is in [`api_doc.md`](../api_doc.md).

## 1. Summary

A live dashboard for **20 large US stocks and 5 major crypto coins**. Prices update on the screen without refreshing (Socket.io), and each asset has a detail page with its daily numbers and the latest news.

Coins trade 24 hours a day, so the dashboard is always moving, even when the US stock market is closed (night in the US = daytime in Indonesia).

**Not financial advice.** The app shows public market data for learning only.

## 2. Problem

- Beginner investors in Indonesia follow US stocks and crypto, but the prices are spread over several sites.
- Checking prices means refreshing several sites again and again.

**Honest note:** this is a portfolio project. The problem is a realistic example, not a validated market need.

## 3. What the project proves

| # | Ability | Where it shows |
| - | ------- | -------------- |
| G1 | **Realtime**: the server pushes price updates to every open browser | Socket.io `prices` event; prices flash green or red on change |
| G2 | **Integration of two third-party APIs within their limits** | Finnhub (stocks, news) and CoinGecko (coins); one poller serves all users and stops when nobody is connected |
| G3 | **Caching with Redis**: prices kept as the last known value, profile and news cached hours or minutes | Redis keys with TTL; the UI warns when a price is old |
| G4 | **Full-stack with auth**: one-click demo login (JWT), protected routes, tests, CI | Auth middleware + Jest tests + GitHub Actions |

## 4. Who uses it

### 4.1 Product roles

One role: **User** (the demo user). There is no sign-up: visitors enter with the demo button.

### 4.2 Project visitors (the primary audience)

| Visitor | Time they give | What they need |
| ------- | -------------- | -------------- |
| **Non-technical visitor** | 30–60 seconds | See numbers moving live at any hour, open one asset and its latest news |
| **Technical reviewer** | 5–10 minutes | Understand how one poller feeds many clients, how the API quotas are protected, find the socket and cache code |

## 5. Visitor experience (requirements)

| ID | Requirement |
| -- | ----------- |
| VX-01 | **One-click demo**: "Coba sebagai Demo" on the landing page is the only way in (no sign-up, no password) |
| VX-02 | **Live is obvious**: a pulsing "LIVE" dot, "Perubahan harga terakhir 12 detik lalu" (counted from the newest price time from the data source, per tab, and hidden on the Saham tab while the US market is closed; prices are checked every 30 s and sent only when they change), and price cells that flash on change |
| VX-03 | **Coins first when stocks sleep**: when the US market is closed, the Coins tab opens by default and the Stocks tab shows "Pasar saham AS tutup (buka Senin 21.30–04.00 WIB). Harga yang tampil adalah harga penutupan terakhir." The day and WIB hours come from `market.opensAt` (09:30–16:00 New York), so they are right with and without US daylight saving time (21.30–04.00 WIB in winter, 20.30–03.00 WIB in summer) |
| VX-04 | Removed in E6-04 (AI summary) |
| VX-05 | **Graceful failure**: if Finnhub or CoinGecko fails, show the last cached data with a small warning, never a broken page |
| VX-06 | **Daily demo reset** of the demo data at 03:00 WIB |
| VX-07 | **Works on a phone**: card list on small screens, table on large screens |
| VX-08 | **README for both visitors**: pitch, demo link, GIF of prices updating, data-flow diagram, "What this proves", "Where to look in the code", the not-financial-advice note |
| VX-09 | **Landing page** at `/` for visitors who are not logged in: what the app is, the problem, features, how it works, one-click demo buttons, a dark "Di balik layar" section for technical reviewers (stack, diagram, GitHub link), FAQ. Screens and sections in [`screens.md`](screens.md) |

## 6. Functional requirements

| ID | As a | I want to | Priority |
| -- | ---- | --------- | -------- |
| FR-01 | Visitor | Log in with one click as the demo user | P0 |
| FR-02 | User | See 20 stocks and 5 coins with price, change, and change % updating live, in two tabs | P0 |
| FR-03 | User | Filter stocks by sector | P0 |
| FR-04 | User | Open a stock: profile, quote, 5 latest company news | P0 |
| FR-05 | User | Open a coin: price, 24 h change, market cap, 5 latest crypto news | P0 |
| FR-06 | — | Removed in E6-04 (AI summary) | — |
| FR-07 | — | Removed in E6-04 (watchlist) | — |
| FR-08 | User | Know whether the US stock market is open | P0 |
| FR-09 | Operator | Check that the API, database, and Redis are up (`GET /health`) | P0 |

## 7. Architecture

```
Finnhub   ◄── stock poller (every 30 s, only while the US market is open
              and ≥ 1 client is connected; once at startup otherwise)
CoinGecko ◄── coin poller (every 30 s while ≥ 1 client is connected;
              one request for all 5 coins)
                    │ write prices
                    ▼
                  Redis ──► Socket.io "prices" ──► every browser
                    ▲
Express API ────────┘ /assets reads prices from Redis
   │                 profile and news: Redis (24 h / 30 min) else Finnhub
PostgreSQL (Neon): User, Asset
```

Quota check: stocks 20 symbols every 30 s = 40 Finnhub calls per minute; coins 2 CoinGecko calls per minute. Both are under the free limits (verify the current limits before build).

### API surface

Four routes and one socket event. Details in [`api_doc.md`](../api_doc.md).

| Method | Path | Auth |
| ------ | ---- | ---- |
| GET | `/health` | public |
| POST | `/demo-login` | public, only when `DEMO_MODE=true` |
| GET | `/assets` | user (`?type=stock\|coin`, `?sector=`) |
| GET | `/assets/:symbol` | user |

### Data

- **User**: email (unique). Only the seeded demo user
- **Asset**: symbol (unique), name, type (`stock` \| `coin`), sector (stocks only), coingeckoId (coins only), logoUrl. 25 seeded rows

## 8. Non-functional requirements

| Item | Decision |
| ---- | -------- |
| Size budget | ≤ 50 source files, < 2,000 lines (excluding tests), 4 routes, 1 socket event |
| Quota safety | Only the pollers call the price APIs; route handlers read Redis. Profile and news are fetched only on a cache miss |
| Resilience | Every external call has a timeout (8 s) and falls back to cache |
| Security | JWT, secrets in env, API keys never sent to the client |
| Language | UI in Indonesian; code, commits, docs in English |
| Tests | Jest + Supertest: auth, assets (external APIs mocked), poller, cache hit vs miss |

## 9. Scope

**Built**: everything in sections 5 to 7.

**Deliberately not built** (these made the old version large): candlestick charts and time ranges, Google OAuth, cron jobs storing candles and quotes in Postgres, trading or portfolio profit tracking, all 500 symbols, price alerts, exchange WebSocket feeds.

## 10. Build plan

Work follows GitHub flow. One story = one short-lived branch (for example `e2-02-pollers`) and one pull request, merged with *Squash and merge* after CI passes. Commits use Conventional Commits (`feat: add login endpoint`, `test: ...`, `fix: ...`).

| ID | Story | Size |
| -- | ----- | ---- |
| E0-01 | Repo, server skeleton, env template, error handler, `GET /health` | S |
| E0-02 | Models and migrations: User, Asset (Watchlist until E6-04); seed 20 stocks, 5 coins, and the demo user | M |
| E0-03 | Redis connection (Docker locally) and a tiny cache helper (`get`, `set` with TTL) | S |
| E0-04 | Client skeleton: Vite, router, Tailwind + daisyUI, Redux, axios | S |
| E0-05 | CI: GitHub Actions runs the server tests (with Postgres and Redis services) on every pull request | S |
| E1-01 | Auth middleware + tests (`POST /register` and `POST /login` removed in E6-04) | M |
| E1-02 | `POST /demo-login` (Login and Register pages removed in E6-04) | M |
| E2-01 | Finnhub and CoinGecko helpers with timeout + tests with mocks | M |
| E2-02 | Pollers: stocks (market hours aware) and coins, write to Redis, run only while clients are connected | M |
| E2-03 | Socket.io server: emit `prices` after each poll | S |
| E2-04 | `GET /assets` (DB + cached prices, type and sector filter) + tests | S |
| E3-01 | Home page: Stocks and Coins tabs, live updates, flash on change, LIVE indicator (VX-02), sector filter | M |
| E3-02 | Market-hours banner and default tab (VX-03) | S |
| E4-01 | `GET /assets/:symbol` + detail page (stock and coin variants) | M |
| E4-02 | AI summary endpoint (removed in E6-04) | M |
| E4-03 | AI summary card (removed in E6-04) | S |
| E5-01 | Watchlist routes (removed in E6-04) | M |
| E5-02 | Star button and Watchlist page (removed in E6-04) | M |
| E6-01 | Fallback states (VX-05), phone layout (VX-07) | M |
| E6-03 | Landing page S00 (`/`), logged-in users go to `/markets` (VX-09) | M |
| E6-02 | Demo reset script and cron (VX-06) | S |
| E6-04 | Trim scope: remove the AI summary, register/login, and the watchlist; 4 routes, under 2,000 lines | M |
| E6-05 | Small UI fixes: keep the amber theme in OS dark mode, drop the lone navbar link, clearer price-change texts, one Redis log line per outage | S |
| E7-01 | Deploy on the shared EC2: pm2, nginx (with WebSocket upgrade headers), Redis installed on the server (localhost only), Neon | M |
| E7-02 | README final (VX-08) | S |

## 11. Assumptions and dependencies

- External services: Finnhub (free plan), CoinGecko (free plan), Neon. Limits and terms change; check the official pages before building the parts that depend on them.

## 12. Glossary

| Term | Meaning |
| ---- | ------- |
| Asset | A stock or a coin |
| Quote | Current price, change, and change % of an asset |
| Poller | One server loop that fetches prices on a timer for all users |
| TTL | How long a cached value lives in Redis before it expires |
