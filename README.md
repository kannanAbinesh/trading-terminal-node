# XAUUSD trading bot

**Trading rule:** every ticked direction indicator (SuperTrend, HalfTrend, +DI/-DI, Parabolic SAR, MACD, EMA, SMA, VWAP) says BUY -> hold a BUY; all say SELL -> hold a SELL; they do not agree -> no trade (an open trade is closed).
ADX is a filter only: a new trade needs ADX at or above the minimum (default 25; 40+ strong, 60+ very strong).

**Time frames:** the bot decides when a candle of the **trade time frame** closes. Every indicator has its own time frame and gives the value of its last closed candle.

**Live and back test are separate:** live values are saved in `src/Utils/JSON/liveStrategy.json` (Live Trade > Trade Panel), back test values in `backTestStrategy.json` (New back test). A change in the live panel is used from the next candle close.

**News rule (US news = USD only, `newsCurrencies` in config.js):** from the *before* minutes until the *after* minutes around a scheduled news event (the events the EA sends from the MT5 calendar)
nothing is opened and every open trade is closed, profit or loss. The minutes are set in the Trade Panel. Bank holidays (importance "none") are ignored.

## Run
```
npm install
npm run start-dev        # http://localhost:3000   (start-prod for production)
```
Login users are in `src/Utils/JSON/userDetails.json` (read only by the server). Change `JWT_TOKEN` in `.env`.
The login is a signed cookie that stays until the user presses logout.

## Pages
Dashboard, Live Trade, Live Trade History, Back Testing and News. Any logged in user can change and save strategies.
Trading ON / OFF, Close trade and the news minutes are in the Trade Panel for the developer login only.

## Folder map
```
server.js, config.js, .env   Express app and settings
src/indicators/              ONE file per indicator + index.js (the list)
src/strategy/                engine.js (the rule, used by live and back test), config.js, timeframes.js
src/Routes, Controllers, MiddleWares, helpers
src/Utils/html|style|js      pages (strategy-panel.js = the form of the Trade Panel and the back test)
src/Utils/JSON/              liveStrategy, backTestStrategy, botState, userDetails, sideMenu, countriesDetails
uploads/                     datasets, backTesting, liveData, liveTrades, weeklyNEWS
docs/                        api-docs.yaml and metaBot.mq5 (the EA, v3.00)
```
To add an indicator: add a file in `src/indicators/` and list it in `index.js`.

## Manual controls (Live Trade page > Trade Panel, developer only)
* **Close trade** : the EA exits the open trade within a few seconds and does not enter the same direction again until the combined signal changes.
* **Trading ON / OFF** : while OFF, no new trade is opened. An open trade is not touched.

## MT5
1. MT5: Tools > Options > Expert Advisors > Allow WebRequest, add your server URL (for example `http://192.168.50.136:3000`).
2. Copy `docs/metaBot.mq5` to `MQL5/Experts`, compile it, remove the old EA from the chart and attach this one to an XAUUSD chart. Set `InpApiUrl` and `InpNewsBaseUrl` to your server.
   The chart time frame only decides the live chart candles; the trade time frame comes from the Trade Panel.
3. The EA asks `botControl` for the time frames, sends the closed candles of each one to `generateSignal` when a trade time frame candle closes, and keeps the panel values up to date with `liveCandles`.

## Data files
| Place | Written by | Used by |
|---|---|---|
| `uploads/datasets/` | you (copy the CSV price files here, name them like `XAU_15m_data.csv`) | Back Testing, time frame lists |
| `uploads/backTesting/<name>/` | Back Testing page (New back test button) | Back Testing page (saved list) |
| `uploads/liveData/candles`, `liveData/ticks` | `liveCandles` | history of the live chart |
| `uploads/liveData/account.json` | `liveCandles` | Dashboard after a restart |
| `uploads/liveTrades/live_trades.csv` | `liveTrades` | Live Trade History, chart markers, Dashboard |
| `uploads/weeklyNEWS/` | `collectWeeklyNEWS` | News page, news rule |
