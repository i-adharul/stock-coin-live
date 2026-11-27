# PRD: Stock & Coin Live

|          |                                                                     |
| -------- | ------------------------------------------------------------------- |
| Product  | Stock & Coin Live                                                   |
| Version  | 1.1 (26 Nov 2026)                                                   |
| Author   | @i-adharul                                                          |
| Status   | Draft for build                                                     |
| Replaces | `snp-500-ai` (about 8,500 lines; this version targets about 2,500) |

This document answers **what is built, for whom, and why**. The request and response contract is in [`api_doc.md`](../api_doc.md).

## 1. Summary

A live dashboard for **20 large US stocks and 5 major crypto coins**. Prices update on the screen without refreshing (Socket.io), each asset has a short AI summary in plain Indonesian (Gemini), and users keep a personal watchlist.

Coins trade 24 hours a day, so the dashboard is always moving, even when the US stock market is closed (night in the US = daytime in Indonesia).

**Not financial advice.** The app shows public market data and AI summaries for learning only.

## 2. Problem

- Beginner investors in Indonesia follow US stocks and crypto but find English news and raw numbers hard to read quickly.
- Checking prices means refreshing several sites again and again.

**Honest note:** this is a portfolio project. The problem is a realistic example, not a validated market need.

## 3. What the project proves

| # | Ability | Where it shows |
| - | ------- | -------------- |
| G1 | **Realtime**: the server pushes price updates to every open browser | Socket.io `prices` event; prices flash green or red on change |
| G2 | **Integration of two third-party APIs within their limits** | Finnhub (stocks, news) and CoinGecko (coins); one poller serves all users and stops when nobody is connected |
| G3 | **Caching with Redis**: prices cached seconds, AI summaries cached hours | Redis keys with TTL; the UI shows the cache age |
| G4 | **Practical AI**: LLM output used for a clear, bounded task | Gemini summary per asset from its data and recent news |
| G5 | **Full-stack with auth**: per-user watchlist, protected routes, tests, CI | Watchlist routes + Jest tests + GitHub Actions |

## 4. Who uses it

### 4.1 Product roles

One role: **User** (logged in). Anyone can register; a demo user is ready.

### 4.2 Project visitors (the primary audience)

| Visitor | Time they give | What they need |
| ------- | -------------- | -------------- |
| **Non-technical visitor** | 30–60 seconds | See numbers moving live at any hour, open one asset, read an AI summary in Indonesian |
| **Technical reviewer** | 5–10 minutes | Understand how one poller feeds many clients, how the API quotas are protected, find the socket and cache code |

## 5. Visitor experience (requirements)

| ID | Requirement |
| -- | ----------- |
| VX-01 | **One-click demo**: "Coba sebagai Demo" on the login page; the demo user already has 2 stocks and 2 coins in the watchlist |
| VX-02 | **Live is obvious**: a pulsing "LIVE" dot, "Diperbarui 12 detik lalu", and price cells that flash on change |
| VX-03 | **Coins first when stocks sleep**: when the US market is closed, the Coins tab opens by default and the Stocks tab shows "Pasar saham AS tutup (buka Senin 21.30–04.00 WIB). Harga yang tampil adalah harga penutupan terakhir." The day and WIB hours come from `market.opensAt` (09:30–16:00 New York), so they are right with and without US daylight saving time (21.30–04.00 WIB in winter, 20.30–03.00 WIB in summer) |
| VX-04 | **AI summary on demand**: the detail page shows a summary card with "Dibuat oleh Gemini · disimpan 2 jam lalu". First load shows a skeleton, not a blank space |
| VX-05 | **Graceful failure**: if Finnhub, CoinGecko, or Gemini fails, show the last cached data with a small warning, never a broken page |
| VX-06 | **Daily demo reset** of the demo watchlist at 03:00 WIB |
| VX-07 | **Works on a phone**: card list on small screens, table on large screens |
| VX-08 | **README for both visitors**: pitch, demo link, GIF of prices updating, data-flow diagram, "What this proves", "Where to look in the code", the not-financial-advice note |
| VX-09 | **Landing page** at `/` for visitors who are not logged in: what the app is, the problem, features, how it works, one-click demo buttons, a dark "Di balik layar" section for technical reviewers (stack, diagram, GitHub link), FAQ. Screens and sections in [`screens.md`](screens.md) |

## 6. Functional requirements

| ID | As a | I want to | Priority |
| -- | ---- | --------- | -------- |
| FR-01 | Visitor | Register and log in, or log in with one click as the demo user | P0 |
| FR-02 | User | See 20 stocks and 5 coins with price, change, and change % updating live, in two tabs | P0 |
| FR-03 | User | Filter stocks by sector | P0 |
| FR-04 | User | Open a stock: profile, quote, 5 latest company news | P0 |
| FR-05 | User | Open a coin: price, 24 h change, market cap, 5 latest crypto news | P0 |
| FR-06 | User | Read an AI summary of the asset in Indonesian | P0 |
| FR-07 | User | Add and remove assets from my watchlist and see it on its own page | P0 |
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
   │                 insight: Redis (TTL 6 h) else Gemini
PostgreSQL (Neon): User, Asset, Watchlist
```

Quota check: stocks 20 symbols every 30 s = 40 Finnhub calls per minute; coins 2 CoinGecko calls per minute. Both are under the free limits (verify the current limits before build).

### API surface

Ten routes and one socket event. Details in [`api_doc.md`](../api_doc.md).

| Method | Path | Auth |
| ------ | ---- | ---- |
| GET | `/health` | public |
| POST | `/register` | public |
| POST | `/login` | public |
| POST | `/demo-login` | public, only when `DEMO_MODE=true` |
| GET | `/assets` | user (`?type=stock\|coin`, `?sector=`) |
| GET | `/assets/:symbol` | user |
| GET | `/assets/:symbol/insight` | user |
| GET | `/watchlist` | user |
| POST | `/watchlist` | user |
| DELETE | `/watchlist/:assetId` | user |

### Data

- **User**: email, password (hashed)
- **Asset**: symbol (unique), name, type (`stock` \| `coin`), sector (stocks only), coingeckoId (coins only), logoUrl. 25 seeded rows
- **Watchlist**: UserId, AssetId (unique together)

## 8. Non-functional requirements

| Item | Decision |
| ---- | -------- |
| Size budget | ≤ 50 source files, ≤ 2,500 lines (excluding tests), 10 routes, 1 socket event |
| Quota safety | Only the pollers call the price APIs; route handlers read Redis. Gemini is called at most once per asset per 6 hours |
| Resilience | Every external call has a timeout (8 s) and falls back to cache |
| Security | bcrypt, JWT, secrets in env, API keys never sent to the client |
| Language | UI and AI summaries in Indonesian; code, commits, docs in English |
| Tests | Jest + Supertest: auth, assets (external APIs mocked), watchlist, cache hit vs miss |

## 9. Scope

**Built**: everything in sections 5 to 7.

**Deliberately not built** (these made the old version large): candlestick charts and time ranges, Google OAuth, cron jobs storing candles and quotes in Postgres, trading or portfolio profit tracking, all 500 symbols, price alerts, exchange WebSocket feeds.

## 10. Build plan

Work follows GitHub flow. One story = one short-lived branch (for example `e2-02-pollers`) and one pull request, merged with *Squash and merge* after CI passes. Commits use Conventional Commits (`feat: add login endpoint`, `test: ...`, `fix: ...`).

| ID | Story | Size |
| -- | ----- | ---- |
| E0-01 | Repo, server skeleton, env template, error handler, `GET /health` | S |
| E0-02 | Models and migrations: User, Asset, Watchlist; seed 20 stocks, 5 coins, and the demo user | M |
| E0-03 | Redis connection (Docker locally) and a tiny cache helper (`get`, `set` with TTL) | S |
| E0-04 | Client skeleton: Vite, router, Tailwind + daisyUI, Redux, axios | S |
| E0-05 | CI: GitHub Actions runs the server tests (with Postgres and Redis services) on every pull request | S |
| E1-01 | `POST /register`, `POST /login`, auth middleware + tests | M |
| E1-02 | `POST /demo-login`; Login and Register pages with demo button | M |
| E2-01 | Finnhub and CoinGecko helpers with timeout + tests with mocks | M |
| E2-02 | Pollers: stocks (market hours aware) and coins, write to Redis, run only while clients are connected | M |
| E2-03 | Socket.io server: emit `prices` after each poll | S |
| E2-04 | `GET /assets` (DB + cached prices, type and sector filter) + tests | S |
| E3-01 | Home page: Stocks and Coins tabs, live updates, flash on change, LIVE indicator (VX-02), sector filter | M |
| E3-02 | Market-hours banner and default tab (VX-03) | S |
| E4-01 | `GET /assets/:symbol` + detail page (stock and coin variants) | M |
| E4-02 | Gemini helper + `GET /assets/:symbol/insight` with 6 h Redis cache + tests | M |
| E4-03 | AI summary card with skeleton and cache age (VX-04) | S |
| E5-01 | Watchlist routes + tests | M |
| E5-02 | Star button on cards and detail, Watchlist page | M |
| E6-01 | Fallback states (VX-05), phone layout (VX-07) | M |
| E6-03 | Landing page S00 (`/`), logged-in users go to `/markets` (VX-09) | M |
| E6-02 | Demo reset script and cron (VX-06) | S |
| E7-01 | Deploy on the shared EC2: pm2, nginx (with WebSocket upgrade headers), Redis in Docker, Neon | M |
| E7-02 | README final (VX-08) | S |

## 11. Assumptions and dependencies

- External services: Finnhub (free plan), CoinGecko (free plan), Gemini API (free tier), Neon. Limits and terms change; check the official pages before building the parts that depend on them.

## 12. Glossary

| Term | Meaning |
| ---- | ------- |
| Asset | A stock or a coin |
| Quote | Current price, change, and change % of an asset |
| Poller | One server loop that fetches prices on a timer for all users |
| TTL | How long a cached value lives in Redis before it expires |
| Insight | The AI summary of one asset |
