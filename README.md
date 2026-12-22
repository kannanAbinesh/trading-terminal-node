# XAUUSD bot : SuperTrend + HalfTrend + ADX

**Trend rule:** SuperTrend and HalfTrend point the same way -> hold a trade in that direction. One of them changes -> close / do not trade.
ADX is the filter: a new trade only opens when ADX >= the minimum (an open trade is never closed by ADX).

**Time frames per indicator:** every indicator has its own time frame, for example *HalfTrend on 15 minutes and SuperTrend on 1 hour*.
The candles stay 15 minutes; an indicator on a bigger time frame is calculated on bigger candles made from them and is used only after each bigger candle is finished (no look-ahead).
It works the same in live trading, in the live chart lines and in the Back Testing. Time frames are named like the CSV files: `XAU_15m_data.csv` is "15 minutes", `XAU_1h_data.csv` is "1 hour".

**News rule (US news = USD only, `newsCurrencies` in config.js):** from the *before* minutes until the *after* minutes around a scheduled news event (the events the EA sends from the MT5 calendar)
nothing is opened and every open trade is closed, profit or loss. The minutes are set in the **Site Settings** page. Bank holidays (importance "none") are ignored.

## Run
```
npm install
npm run start-dev        # http://localhost:3000   (start-prod for production)
```
Login users are in `src/Utils/JSON/userDetails.json` (read only by the server). Change `JWT_TOKEN` in `.env`.
The login is a signed cookie that stays until the user presses logout.

## Pages
| Page | Who | What |
|---|---|---|
| Dashboard, Live Trade, Live Trade History, Back Testing, NEWS | everybody | |
| Strategy Values | developer | SuperTrend / HalfTrend / ADX values and their time frames (used by the live signal) |
| **Site Settings** | developer | logo, application name, Trading ON / OFF, news minutes before / after |
| Trade Panel (Live Trade) | developer for the buttons | Trading ON / OFF, Close trade, indicator lines with their own time frames |

All Site Settings values are saved in one file, `src/Utils/JSON/siteSettings.json`, and the live signal, the news rule and the EA read them from there.

## Folder map
```
server.js                  Express app
config.js, .env            port, environment, login cookie secret, news currencies
src/Routes/                authRoutes, pageRoutes, siteSettingsRoutes, botRoutes (MT5), liveTradeRoutes, strategyValuesRoutes, backTestRoutes, newsRoutes
src/MiddleWares/           verifyToken (login check, lists the paths MT5 may call without login), requireDeveloper, errorHandler
src/Controllers/           ONE controller per file, named after what it does
src/helpers/               the server logic, used where it is required
    superTrend.js halfTrend.js adx.js        the indicators
    strategy.js                              the trading rule + every indicator on its own time frame
    timeframes.js, timeframeCandles.js       time frame names (from the CSV file names) and the bigger candles
    strategyValues.js                        read / check / save the strategy values
    siteSettings.js                          the site settings, Trading ON/OFF and Close trade
    newsBlackout.js                          the news window
    backTest*.js                             dataset reader, engine, summary, saved runs, form check
    liveStore.js, liveStorage.js             live data in memory / in CSV files
    session.js, singleFileUpload.js, ...     login cookie, logo upload and small helpers
src/Utils/html|style|js    pages. Every CSS class starts with the name of its page (login-, wrapper-, dashboard-, ...)
src/Utils/JSON/            siteSettings.json, strategyValues.json, userDetails.json, sideMenu.json, countriesDetails.json
src/Utils/thirdParty/      lightweight-charts.js (chart library)
uploads/                   datasets, backTesting, liveData, liveTrades, weeklyNEWS, siteSettings (the logo)
docs/                      api-docs.yaml (Swagger, development only) and metaBot.mq5 (the EA, v2.80)
```
Only `sideMenu.json` and `countriesDetails.json` can be read by the browser; the other JSON files (passwords, settings) are never served.

## Manual controls (Live Trade page > Trade Panel, developer only)
* **Close trade** : the EA exits the open trade within a few seconds. Trading stays ON, and the same trend is not entered again; the bot waits until SuperTrend and HalfTrend stop agreeing, then trades the next trend.
* **Trading ON / OFF** : while OFF, no new trade is opened. An open trade is not touched (use Close trade for that). The same switch is in Site Settings.

## MT5
1. MT5: Tools > Options > Expert Advisors > Allow WebRequest, add your server URL (for example `http://192.168.50.136:3000`).
2. Copy `docs/metaBot.mq5` to `MQL5/Experts`, compile, attach to an XAUUSD chart (the 15 minute chart is what the strategy values use by default).
3. The EA sends: signal request (every new candle, 5000 candles so the bigger time frames have enough history), live candle + position + account (every second),
   closed trades (every `InpTradeSyncSeconds`) and the weekly news. Every `InpControlCheckSeconds` (3) it asks `newsStatus` and `botControl`:
   it closes the open trade when the news window starts or when Close trade is pressed, and opens nothing while Trading is OFF.
   Paths MT5 calls without login: `collectWeeklyNEWS`, `generateSignal`, `newsStatus`, `botControl`, `liveCandles`, `liveTrades` (listed in `src/MiddleWares/verifyToken.js`). The URLs did not change.

## Data files
| Place | Written by | Used by |
|---|---|---|
| `uploads/datasets/` | you (copy the CSV price files here, name them like `XAU_15m_data.csv`) | Back Testing, time frame lists |
| `uploads/backTesting/<name>/` | Back Testing page (New back test button) | Back Testing page (saved list) |
| `uploads/liveData/candles`, `liveData/ticks` | `liveCandles` | history of the live chart |
| `uploads/liveData/account.json` | `liveCandles` | Dashboard after a restart |
| `uploads/liveTrades/live_trades.csv` | `liveTrades` | Live Trade History, chart markers, Dashboard |
| `uploads/weeklyNEWS/` | `collectWeeklyNEWS` | News page, news rule |
| `uploads/siteSettings/` | Site Settings page | the logo |
