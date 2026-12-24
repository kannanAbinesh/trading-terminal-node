/* Helpers. */
const INDICATORS = require('../indicators');
const { readStrategy } = require('../strategy/config');
const { neededTimeframes, runIndicators, evaluate, decideTarget } = require('../strategy/engine');
const { findTimeframe } = require('../strategy/timeframes');
const { getNewsStatus } = require('../helpers/newsBlackout');
const { readBotState, clearClosedDirection } = require('../helpers/botState');
const { environment } = require('../../config');

/* "BUY" | "SELL" | anything else  ->  1 | -1 | 0 */
const positionToNumber = (position) => ({ BUY: 1, SELL: -1 })[String(position || '').trim().toUpperCase()] || 0;
const numberToTarget = (number) => number === 1 ? 'BUY' : number === -1 ? 'SELL' : 'FLAT';

/* The candles of one time frame as numbers, oldest first. Throws when one is not valid. */
const readCandles = (rawCandles) => {
    const candles = rawCandles.map((candle) => ({
        time: Number(candle.time),
        open: Number(candle.open),
        high: Number(candle.high),
        low: Number(candle.low),
        close: Number(candle.close),
        volume: Number(candle.volume) || 0
    }));
    if (!candles.every((candle) => Object.values(candle).every(Number.isFinite))) throw new Error('Every candle needs a numeric time, open, high, low and close.');
    return candles.sort((first, second) => first.time - second.time);
};

module.exports = {
    /* POST /api/v1/trading/generateSignal (called by the MT5 EA when a candle of the TRADE time frame closes, no login cookie).
       Body   : { symbol, position: "BUY" | "SELL" | "NONE", series: { "M15": [closed candles], "H1": [...] } }
       Answer : target_position = BUY | SELL | FLAT. The EA makes its position equal to it.
       The settings are the ones saved in the Trade Panel (liveStrategy.json). */
    generateSignal: async (req, res) => {
        try {

            const strategy = await readStrategy('live');
            const tradeTimeframe = findTimeframe(strategy.tradeTimeframe);
            const rawSeries = req.body?.series;

            if (!rawSeries || typeof rawSeries !== 'object') {
                return res.status(400).json({ status: 400, message: 'No candles per time frame received. Compile and attach the new metaBot.mq5 (v3.00).' });
            };

            const series = {};
            try {
                Object.entries(rawSeries).forEach(([mt5Name, list]) => {
                    const frame = findTimeframe(mt5Name);
                    if (frame && Array.isArray(list) && list.length) series[frame.id] = readCandles(list);
                });
            } catch (error) { return res.status(400).json({ status: 400, message: error.message }); }

            /* Every enabled indicator needs the candles of its time frame (they can be missing right after a settings change). */
            const missing = neededTimeframes(strategy).filter((id) => !series[id]);
            if (missing.length) return res.status(400).json({ status: 400, message: `Candles are missing for: ${missing.map((id) => findTimeframe(id).mt5).join(', ')}.` });

            /* Decide on the last closed candle of the trade time frame. */
            const lastBar = series[tradeTimeframe.id][series[tradeTimeframe.id].length - 1];
            const results = runIndicators(strategy, series, [lastBar.time]);
            const evaluation = evaluate(strategy, results, 0);
            const currentPosition = positionToNumber(req.body.position);

            /* Rule 1 : the strategy. */
            let decision = decideTarget(currentPosition, evaluation);

            /* Rule 2 : the trade was closed by hand. The same direction is not entered again until the signal changes. */
            const state = await readBotState();
            if (state.closedDirection !== 0 && evaluation.ready) {
                if (evaluation.direction === state.closedDirection) decision = { target: 0, reason: 'manual_close_waiting_new_trend' };
                else await clearClosedDirection();
            };

            /* Rule 3 : trading is OFF. Only a NEW trade is blocked. */
            if (!state.tradingEnabled && decision.target !== 0 && decision.target !== currentPosition) decision = { target: 0, reason: 'trading_stopped' };

            /* Rule 4 : news. Always wins : the open trade is closed and no trade is opened. */
            const news = await getNewsStatus();
            if (news.blackout) decision = { target: 0, reason: 'news_blackout' };

            /* A short text for the EA log : "SuperTrend[10m]=BUY ADX[15m]=OK". */
            const summary = INDICATORS.filter((indicator) => strategy.indicators[indicator.id].enabled).map((indicator) => {
                const result = results[indicator.id];
                const text = !result.ready[0] ? 'NOT-READY'
                    : indicator.type === 'filter' ? (result.signal[0] === 1 ? 'OK' : 'LOW')
                        : ({ 1: 'BUY', '-1': 'SELL' })[result.signal[0]] || 'NEUTRAL';
                return `${indicator.title.split(' (')[0]}[${strategy.indicators[indicator.id].timeframe}]=${text}`;
            }).join(' ');

            const response = {
                status: 200,
                symbol: req.body.symbol || null,
                trade_timeframe: tradeTimeframe.mt5,
                candle_time: lastBar.time,
                summary: summary || 'no indicator enabled',
                trading_enabled: state.tradingEnabled,
                news_blackout: news.blackout,
                current_position: numberToTarget(currentPosition),
                target_position: numberToTarget(decision.target),
                reason: decision.reason
            };

            if (environment === 'DEVELOPMENT') console.log(`[signal] ${response.symbol || ''} ${tradeTimeframe.label} : ${response.summary} -> ${response.target_position} (${response.reason})`);

            return res.status(200).json(response);

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in signal generation : ${error.message}` }) };
    }
};
