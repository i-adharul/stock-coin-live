# Stock & Coin Live

A live dashboard for 20 large US stocks and 5 major crypto coins. Prices update without refreshing (Socket.io), each asset has a short AI summary in Indonesian (Gemini), and users keep a personal watchlist. Coins trade 24/7, so the dashboard is always moving.

**Stack:** Node.js, Express, Sequelize, PostgreSQL (Neon), Redis, Socket.io, Finnhub API, CoinGecko API, Gemini, React

Not financial advice.

Plan: [docs/PRD.md](docs/PRD.md) · API: [api_doc.md](api_doc.md)

## Operations

### Daily demo reset

The demo data is restored every day at 03:00 WIB, whatever the last visitor did. The reset runs the seeder, which empties the tables, restarts the ids, and inserts the demo data again (the demo user `demo@mail.com` / `demo123`, 20 stocks, 5 coins, and a watchlist with AAPL, NVDA, BTC, and ETH). It can be run any number of times: sequelize-cli does not record seeders by default.

The seeder empties **all** tables, so accounts registered by visitors are removed too. Their old tokens then answer 401 (the auth middleware loads the user from the database), and the app sends them back to the login page.

Redis is not reset: it only holds cached prices, news, and AI summaries, not visitor data.

```bash
cd server
npm run reset:demo
```

On the server, one crontab line (`crontab -e`). Cron uses the server clock, which is UTC on EC2, so 03:00 WIB is 20:00 UTC:

```
0 20 * * * cd /home/ubuntu/stock-coin-live/server && NODE_ENV=production npm run reset:demo >> /home/ubuntu/logs/stock-coin-live-reset.log 2>&1
```

Adjust the paths to the real checkout and create the log folder first (`mkdir -p /home/ubuntu/logs`). If Node.js was installed with nvm, cron does not see it: use the full path from `which npm`. `sequelize-cli` is a dev dependency, so install the server with `npm ci` (not `--omit=dev`).
