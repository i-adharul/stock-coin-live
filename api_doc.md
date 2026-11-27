# Stock & Coin Live API Documentation

## Models

_User_

```
- email : string, required, unique, email format
- password : string, required, min length 5
```

_Asset_

```
- symbol : string, required, unique (example: AAPL, BTC)
- name : string, required
- type : string, required (isIn: stock, coin)
- sector : string, stocks only (example: Technology)
- coingeckoId : string, coins only (example: bitcoin)
- logoUrl : string
```

_Watchlist_

```
- UserId : integer, required
- AssetId : integer, required
- (UserId, AssetId) unique together
```

## Relationship

- `User` has many `Watchlist`
- `Asset` has many `Watchlist`
- `Watchlist` belongs to `User` and `Asset`

## Endpoints

List of available endpoints:

- `GET /health`
- `POST /register`
- `POST /login`
- `POST /demo-login` (only when `DEMO_MODE=true`)

Routes below need authentication:

- `GET /assets`
- `GET /assets/:symbol`
- `GET /assets/:symbol/insight`
- `GET /watchlist`
- `POST /watchlist`
- `DELETE /watchlist/:assetId`

Socket.io event:

- `prices` (server → client)

&nbsp;

## 0. GET /health

_Response (200 - OK)_

```json
{
  "status": "ok",
  "database": "ok",
  "redis": "ok"
}
```

_Response (503 - Service Unavailable)_

```json
{
  "status": "error",
  "database": "ok",
  "redis": "error"
}
```

&nbsp;

## 1. POST /register

Request:

- body:

```json
{
  "email": "string",
  "password": "string"
}
```

_Response (201 - Created)_

```json
{
  "id": "integer",
  "email": "string"
}
```

_Response (400 - Bad Request)_

```json
{ "message": "Email is required" }
OR
{ "message": "Invalid email format" }
OR
{ "message": "Email must be unique" }
OR
{ "message": "Password is required" }
OR
{ "message": "Password must be at least 5 characters" }
```

&nbsp;

## 2. POST /login

Request:

- body:

```json
{
  "email": "string",
  "password": "string"
}
```

_Response (200 - OK)_

```json
{
  "access_token": "string",
  "email": "string"
}
```

_Response (400 - Bad Request)_

```json
{ "message": "Email is required" }
OR
{ "message": "Password is required" }
```

_Response (401 - Unauthorized)_

```json
{ "message": "Invalid email/password" }
```

&nbsp;

## 3. POST /demo-login

Description:

- Log in as the seeded demo user with one click. Only exists when `DEMO_MODE=true`; otherwise 404.

_Response (200 - OK)_

```json
{
  "access_token": "string",
  "email": "demo@mail.com"
}
```

_Response (404 - Not Found)_

```json
{ "message": "Not found" }
```

&nbsp;

## 4. GET /assets

Description:

- Get all assets with their latest cached price. Prices come from Redis, never straight from the external APIs.

Request:

- headers:

```json
{ "Authorization": "Bearer <access_token>" }
```

- query (optional):

```
type   : stock | coin
sector : string (stocks only, example: Technology)
```

_Response (200 - OK)_

```json
{
  "market": {
    "usStockOpen": false,
    "opensAt": "2026-11-26T14:30:00.000Z"
  },
  "assets": [
    {
      "id": 1,
      "symbol": "AAPL",
      "name": "Apple Inc.",
      "type": "stock",
      "sector": "Technology",
      "logoUrl": "https://...",
      "price": 231.42,
      "change": -1.18,
      "changePercent": -0.51,
      "updatedAt": "2026-11-26T04:00:00.000Z",
      "marketCap": null
    },
    {
      "id": 21,
      "symbol": "BTC",
      "name": "Bitcoin",
      "type": "coin",
      "sector": null,
      "logoUrl": "https://...",
      "price": 96350.12,
      "change": 1210.5,
      "changePercent": 1.27,
      "updatedAt": "2026-11-26T07:41:30.000Z",
      "marketCap": 1910000000000
    },
    ...
  ]
}
```

Note: `price`, `change`, `changePercent`, `updatedAt`, and `marketCap` are `null` when no price has been cached yet. `marketCap` (USD) is filled for coins only; stocks always have `null` (the stock market cap is on `GET /assets/:symbol`).

Note: `market.opensAt` is the next US market opening (09:30 New York time on a weekday; holidays are not counted). While the market is open, it is the next trading day's opening. An unknown `type` or `sector` returns an empty `assets` list.

&nbsp;

## 5. GET /assets/:symbol

Request:

- headers:

```json
{ "Authorization": "Bearer <access_token>" }
```

- params:

```json
{ "symbol": "string (required, example: AAPL or BTC)" }
```

_Response (200 - OK), stock_

```json
{
  "id": 1,
  "symbol": "AAPL",
  "name": "Apple Inc.",
  "type": "stock",
  "sector": "Technology",
  "logoUrl": "https://...",
  "quote": {
    "price": 231.42,
    "change": -1.18,
    "changePercent": -0.51,
    "high": 233.1,
    "low": 230.05,
    "open": 232.6,
    "previousClose": 232.6,
    "updatedAt": "2026-11-26T04:00:00.000Z"
  },
  "profile": {
    "country": "US",
    "exchange": "NASDAQ",
    "marketCap": 3480000000000,
    "website": "https://www.apple.com"
  },
  "news": [
    {
      "headline": "string",
      "source": "string",
      "url": "string",
      "publishedAt": "2026-11-25T21:10:00.000Z"
    }
  ]
}
```

_Response (200 - OK), coin_

```json
{
  "id": 21,
  "symbol": "BTC",
  "name": "Bitcoin",
  "type": "coin",
  "logoUrl": "https://...",
  "quote": {
    "price": 96350.12,
    "change24h": 1210.5,
    "changePercent24h": 1.27,
    "marketCap": 1910000000000,
    "updatedAt": "2026-11-26T07:41:30.000Z"
  },
  "news": [ ... ]
}
```

_Response (404 - Not Found)_

```json
{ "message": "Asset not found" }
```

&nbsp;

## 6. GET /assets/:symbol/insight

Description:

- AI summary of the asset in Indonesian. Cached in Redis for 6 hours per asset; Gemini is called only on a cache miss.

Request:

- headers:

```json
{ "Authorization": "Bearer <access_token>" }
```

_Response (200 - OK)_

```json
{
  "symbol": "AAPL",
  "summary": "string (3-5 sentences, Indonesian)",
  "generatedAt": "2026-11-26T05:12:00.000Z",
  "cached": true
}
```

_Response (404 - Not Found)_

```json
{ "message": "Asset not found" }
```

_Response (503 - Service Unavailable)_

```json
{ "message": "AI summary is not available right now" }
```

&nbsp;

## 7. GET /watchlist

Request:

- headers:

```json
{ "Authorization": "Bearer <access_token>" }
```

_Response (200 - OK)_

```json
[
  {
    "id": 1,
    "AssetId": 1,
    "Asset": {
      "symbol": "AAPL",
      "name": "Apple Inc.",
      "type": "stock",
      "price": 231.42,
      "changePercent": -0.51
    }
  },
  ...
]
```

&nbsp;

## 8. POST /watchlist

Request:

- headers:

```json
{ "Authorization": "Bearer <access_token>" }
```

- body:

```json
{ "assetId": "integer" }
```

_Response (201 - Created)_

```json
{
  "id": 5,
  "UserId": 1,
  "AssetId": 21
}
```

_Response (400 - Bad Request)_

```json
{ "message": "assetId is required" }
OR
{ "message": "Asset is already in your watchlist" }
```

_Response (404 - Not Found)_

```json
{ "message": "Asset not found" }
```

&nbsp;

## 9. DELETE /watchlist/:assetId

Request:

- headers:

```json
{ "Authorization": "Bearer <access_token>" }
```

_Response (200 - OK)_

```json
{ "message": "Asset removed from your watchlist" }
```

_Response (404 - Not Found)_

```json
{ "message": "Asset is not in your watchlist" }
```

&nbsp;

## Socket.io: `prices`

Sent by the server after each poll, to every connected client. Only assets whose price changed are included.

```json
[
  {
    "symbol": "BTC",
    "price": 96410.8,
    "change": 1271.18,
    "changePercent": 1.34,
    "updatedAt": "2026-11-26T07:42:00.000Z"
  }
]
```

&nbsp;

## Global Error

_Response (401 - Unauthorized)_

```json
{ "message": "Invalid token" }
```

_Response (500 - Internal Server Error)_

```json
{ "message": "Internal server error" }
```
