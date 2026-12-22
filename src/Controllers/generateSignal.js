/* Helpers. */
const { computeIndicators, adaptToBase, decideTarget } = require('../helpers/strategy');
const { readStrategyValues } = require('../helpers/strategyValues');
const { getNewsStatus } = require('../helpers/newsBlackout');
const { readSiteSettings, clearClosedDirection } = require('../helpers/siteSettings');
const { parseTimeframe, timeframeFromSeconds, gapOfCandles } = require('../helpers/timeframes');
const { environment } = require('../../config');

/* Variables. */
const MIN_CANDLES = 300;   /* The indicators smooth over history, so they need this many closed candles to be trusted. */

/* "BUY" | "SELL" | anything else  ->  1 | -1 | 0 */
const positionToNumber = (position) => {
    const text = String(position || '').trim().toUpperCase();
    if (text === 'BUY') return 1;
    if (text === 'SELL') return -1;
    return 0;
};

/* 1 | -1 | 0  ->  "BUY" | "SELL" | "FLAT" */
const numberToTarget = (number) => {
    if (number === 1) return 'BUY';
    if (number === -1) return 'SELL';
    return 'FLAT';
};

/* Turns the candles sent by the EA into numbers, oldest first. Throws an Error when a candle is not valid. */
const readCandles = (rawCandles) => {
    if (!Array.isArray(rawCandles) || rawCandles.length === 0) throw new Error('Please send the required data (candles array).');

    const candles = rawCandles.map((candle) => ({
        time: Number(candle.time),
        open: Number(candle.open),
        high: Number(candle.high),
        low: Number(candle.low),
        close: Number(candle.close)
    }));

    const allValid = candles.every((candle) => Object.values(candle).every(Number.isFinite));
    if (!allValid) throw new Error('Every candle needs a numeric time, open, high, low and close.');

    return candles.sort((first, second) => first.time - second.time);
};

module.exports = {
    /* POST /api/v1/trading/generateSignal (called by the MT5 EA on every new candle, no login cookie).
       Body     : { symbol, timeframe, position: "BUY" | "SELL" | "NONE", candles: [{ time, open, high, low, close, volume }] }
       Answer   : target_position = BUY | SELL | FLAT. The EA makes its position equal to it (FLAT = close everything).

       The target is FLAT when
         - SuperTrend and HalfTrend disagree, or ADX is too low for a new trade (trend rule),
         - it is the window around a news event (Site Settings : minutes before and after) (news rule, every open trade is closed),
         - trading was stopped by hand (only new trades are blocked).

       Every indicator runs on its own time frame (Strategy Values page) : for example HalfTrend on the 15 minute candles
       the EA sends and SuperTrend on 1 hour candles made from them. */
    generateSignal: async (req, res) => {
        try {

            /* Validate the request. */
            let candles;
            try { candles = readCandles(req.body?.candles); } catch (error) { return res.status(400).json({ status: 400, message: error.message }); }

            if (candles.length < MIN_CANDLES) {
                return res.status(400).json({ status: 400, message: `Please send at least ${MIN_CANDLES} closed candles (5000 recommended, so the bigger time frames have enough candles). Received ${candles.length}.` });
            };

            /* The time frame of the candles : from the EA ("M15"), or from the gap between the candles. */
            const baseTimeframe = parseTimeframe(req.body.timeframe) || timeframeFromSeconds(gapOfCandles(candles));

            /* Indicators on the saved strategy values (each one on its own time frame). */
            const { values, warnings } = adaptToBase(await readStrategyValues(), baseTimeframe);
            const settings = await readSiteSettings();
            let indicators;
            try { indicators = computeIndicators(candles, values, baseTimeframe); } catch (error) { return res.status(400).json({ status: 400, message: error.message }); }

            const last = candles.length - 1;
            const superTrendTrend = indicators.superTrend.trend[last];
            const halfTrendTrend = indicators.halfTrend.trend[last];
            const adxValue = indicators.adx.adx[last];
            const currentPosition = positionToNumber(req.body.position);

            /* Rule 1 : the trend rule. */
            let decision = decideacTarget({ currentPosition, superTrendTrend, halfTrendTrend, adxValue, adxThreshold: values.adx.threshold });

            /* Rule 2 : the trade was closed by hand. The same trend is not entered again, the bot waits for a new trend.
               The wait ends when SuperTrend and HalfTrend stop pointing the closed way. */
            const closedDirection = settings.closedDirection;
            if (closedDirection !== 0) {
                const sameTrendContinues = superTrendTrend === closedDirection && halfTrendTrend === closedDirection;
                if (sameTrendContinues) decision = { target: 0, reason: 'manual_close_waiting_new_trend' };
                else await clearClosedDirection();
            };

            /* Rule 3 : trading is OFF. Only a NEW trade is blocked. */
            const wantsNewTrade = decision.target !== 0 && decision.target !== currentPosition;
            if (!settings.tradingEnabled && wantsNewTrade) decision = { target: 0, reason: 'trading_stopped' };

            /* Rule 4 : news. Always wins : the open trade is closed and no trade is opened. */
            const news = await getNewsStatus();
            if (news.blackout) decision = { target: 0, reason: 'news_blackout' };

            const response = {
                status: 200,
                symbol: req.body.symbol || null,
                timeframe: req.body.timeframe || null,
                timeframe_label: baseTimeframe.label,
                indicator_timeframes: { superTrend: indicators.timeframes.superTrend.id, halfTrend: indicators.timeframes.halfTrend.id, adx: indicators.timeframes.adx.id },
                warnings,
                candle_time: candles[last].time,

                st_bull: superTrendTrend === 1,
                ht_bull: halfTrendTrend === 1,
                st_flipped: superTrendTrend !== indicators.superTrend.trend[last - 1],
                ht_flipped: halfTrendTrend !== indicators.halfTrend.trend[last - 1],

                adx: Number.isFinite(adxValue) ? Number(adxValue.toFixed(2)) : null,
                adx_min: values.adx.threshold,
                adx_ok: Number.isFinite(adxValue) && adxValue >= values.adx.threshold,

                trading_enabled: settings.tradingEnabled,
                news_blackout: news.blackout,
                news_event: news.event ? `${news.event.currency} ${news.event.name}` : null,

                current_position: numberToTarget(currentPosition),
                target_position: numberToTarget(decision.target),
                reason: decision.reason
            };

            if (environment === 'DEVELOPMENT') {
                console.log(`[signal] ${response.symbol || ''} ${baseTimeframe.label} (ST ${response.indicator_timeframes.superTrend}, HT ${response.indicator_timeframes.halfTrend}, ADX ${response.indicator_timeframes.adx}) ST=${response.st_bull ? 'BULL' : 'BEAR'} HT=${response.ht_bull ? 'BULL' : 'BEAR'} ADX=${response.adx} -> ${response.target_position} (${response.reason})`);
            };

            return res.status(200).json(response);

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in signal generation : ${error.message}` }) };
    }
};
