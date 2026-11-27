# Screens: Stock & Coin Live

UI text is Indonesian. No designs exist yet (the old `snp-500-ai` has none); make them in Stitch with the prompts below and keep the exports in `notes/stitch/<ID name>/` (`code.html` + `screen.png`, local, not committed).

## Theme

Dark by default (trading apps are usually dark, and green/red prices read better on dark).

| Token | Value | Note |
| ----- | ----- | ---- |
| Background | `#0B0F14` | |
| Surface | `#131A22` | Cards, table |
| Border | `#1F2A36` | |
| Text / muted | `#E6EDF3` / `#8B98A5` | |
| Accent | `#F59E0B` (amber, bitcoin-like) | Buttons, active tab, LIVE dot |
| Up / Down | `#22C55E` / `#EF4444` | Price change and flash |
| Font | Inter (numbers: tabular figures) | |

## Screen list

| ID | Screen | Route |
| -- | ------ | ----- |
| S00 | Landing page | `/` (logged in → `/markets`) |
| S01 | Login with demo button | `/login` |
| S02 | Register | `/register` |
| S03 | Markets: tabs "Saham" and "Koin", live table | `/markets` |
| S04 | Asset detail (stock variant and coin variant) | `/assets/:symbol` |
| S05 | Watchlist | `/watchlist` |

States: price flash up/down, US market closed banner, AI summary loading skeleton, external API failure warning ("Data terakhir 5 menit lalu"), empty watchlist, phone layout (cards instead of table).

## Stitch prompts

**Shared style (paste first in every prompt)**
> Dark trading dashboard, background #0B0F14, cards #131A22, borders #1F2A36, text #E6EDF3, muted #8B98A5, accent amber #F59E0B, up green #22C55E, down red #EF4444, font Inter with tabular numbers, compact and data-dense but clean. All UI text in Indonesian. Product name "Stock & Coin Live", logo: a small pulse line inside a circle.

**S00 Landing page**
> Landing page for "Stock & Coin Live", a live dashboard of 20 large US stocks and 5 crypto coins with AI summaries in Indonesian. Sections: (1) navbar with logo, links "Fitur", "Di balik layar", button "Coba demo"; (2) hero: headline "Harga saham AS dan kripto, bergerak langsung di layar", subtext "Ringkasan AI berbahasa Indonesia untuk setiap aset. Bukan saran investasi.", buttons "Coba demo" and "Lihat kode di GitHub", right side a mock live table with a pulsing amber "LIVE" dot and some prices in green and red; (3) "Fitur" 4 cards: Harga realtime, Saham dan kripto 24 jam, Ringkasan AI, Watchlist; (4) "Di balik layar": a data-flow diagram Finnhub and CoinGecko → poller → Redis → Socket.io → browser, plus Gemini → Redis cache 6 jam; tech badges; (5) FAQ 4 items including "Kenapa harga saham tidak bergerak siang hari?"; (6) footer with "Bukan saran investasi" and "Proyek portofolio".

**S01 Login**
> Login page. Centered card: logo, title "Masuk", large amber button "Coba sebagai Demo", divider "atau", email and password fields, button "Masuk", link "Belum punya akun? Daftar". Show the loading and error states too.

**S03 Markets**
> Main dashboard, desktop. Top bar: logo, menu "Pasar", "Watchlist", user email, "Keluar". Under it: tabs "Saham" and "Koin", a pulsing amber dot "LIVE" with "Diperbarui 12 detik lalu". On the Saham tab, a banner: "Pasar saham AS tutup (buka Senin 21.30–04.00 WIB). Harga yang tampil adalah harga penutupan terakhir." (in the app the day and hours come from `market.opensAt`, so they follow US daylight saving time) and a sector filter dropdown. Table columns: star (watchlist), logo + symbol + name, harga, perubahan, perubahan %, sektor. Show one row with a green flash background (price just went up) and one with a red flash. Also make the Koin tab (BTC, ETH, SOL, BNB, XRP; columns harga, perubahan 24 jam, kapitalisasi pasar) and a 375 px phone version using stacked cards.

**S04 Asset detail**
> Detail page for AAPL. Header: logo, "Apple Inc.", symbol, sector badge, big price with change in green or red, star button "Tambah ke watchlist". Row of small stat cards: Open, High, Low, Previous close, Market cap. A card "Ringkasan AI" with 4 sentences of Indonesian text and a footer "Dibuat oleh Gemini · disimpan 2 jam lalu", plus its loading skeleton version. A list "Berita terbaru" with 5 items (headline, source, time). Also make the coin variant for BTC (24 jam change, market cap, crypto news).

**S05 Watchlist**
> Watchlist page: title "Watchlist saya", a compact live table of saved stocks and coins with remove buttons, and an empty state: illustration, "Belum ada aset di watchlist", button "Jelajahi pasar".
