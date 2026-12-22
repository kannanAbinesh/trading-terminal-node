/* The trading rule. The live signal and the back test both use this file, so they always agree.

   RULE
     SuperTrend and HalfTrend point the same way        -> hold a trade in that direction.
     They point different ways                          -> no trade (an open trade is closed).
     A NEW trade also needs ADX >= the minimum ADX.     An open trade is never closed because of ADX.

   TIME FRAMES
     Every indicator has its own time frame (strategy values : superTrend.timeframe, halfTrend.timeframe, adx.timeframe).
     Example : HalfTrend on 15 minutes, SuperTrend on 1 hour. The candles are 15 minutes; the SuperTrend is calculated on
     1 hour candles made from them and is used only after each 1 hour candle is finished (no look-ahead). */
const { superTrend } = require('./superTrend');
const { halfTrend } = require('./halfTrend');
const { adx } = require('./adx');
const { parseTimeframe, canUseTimeframe } = require('./timeframes');
const { resampleCandles, spreadToCandles, firstIndexOfBar } = require('./timeframeCandles');

/* The indicators : how to run each one, how many candles it needs and which candle is its first valid one. */
const INDICATORS = {
    superTrend: { title: 'SuperTrend', run: superTrend, neededBars: (values) => values.period + 1, firstValidBar: (values) => values.period },
    halfTrend: { title: 'HalfTrend', run: halfTrend, neededBars: (values) => Math.max(values.amplitude, 2), firstValidBar: () => 0 },
    adx: { title: 'ADX', run: adx, neededBars: (values) => values.period * 2, firstValidBar: (values) => values.period * 2 - 1 }
};

/* The time frame an indicator runs on : its saved time frame, or the candles' own time frame when none is saved. */
const timeframeOfIndicator = (indicatorValues, baseTimeframe) => parseTimeframe(indicatorValues.timeframe) || baseTimeframe;

/* Checks that every indicator can run on the candles' time frame. Throws an Error with a readable message when one cannot. */
const checkTimeframes = (values, baseTimeframe) => {
    Object.keys(INDICATORS).forEach((name) => {
        const timeframe = timeframeOfIndicator(values[name], baseTimeframe);
        if (!canUseTimeframe(timeframe, baseTimeframe)) {
            throw new Error(`${INDICATORS[name].title} time frame (${timeframe.label}) cannot be used on ${baseTimeframe.label} candles. Choose ${baseTimeframe.label} or a bigger time frame made of whole ${baseTimeframe.label} candles.`);
        };
    });
};

/* For the live signal : an indicator whose time frame cannot be used on the live candles (for example 5 minutes on 15 minute candles)
   runs on the candles' own time frame instead, so the bot never stops. Returns { values, warnings }. */
const adaptToBase = (values, baseTimeframe) => {
    const adapted = JSON.parse(JSON.stringify(values));
    const warnings = [];

    Object.keys(INDICATORS).forEach((name) => {
        const timeframe = timeframeOfIndicator(values[name], baseTimeframe);
        if (canUseTimeframe(timeframe, baseTimeframe)) return;

        adapted[name].timeframe = baseTimeframe.id;
        warnings.push(`${INDICATORS[name].title} time frame (${timeframe.label}) cannot be used on ${baseTimeframe.label} candles, so ${baseTimeframe.label} was used.`);
    });

    return { values: adapted, warnings };
};

/* Runs one indicator on its own time frame and gives the result back on the original candles. */
const runIndicator = (name, candles, indicatorValues, baseTimeframe) => {
    const indicator = INDICATORS[name];
    const timeframe = timeframeOfIndicator(indicatorValues, baseTimeframe);
    const resampled = resampleCandles(candles, baseTimeframe, timeframe);

    if (resampled.bars.length < indicator.neededBars(indicatorValues)) {
        throw new Error(`${indicator.title} on ${timeframe.label} needs at least ${indicator.neededBars(indicatorValues)} candles of ${timeframe.label}, but ${candles.length} candles of ${baseTimeframe.label} make only ${resampled.bars.length}. Send more candles.`);
    };

    const result = spreadToCandles(indicator.run(resampled.bars, indicatorValues), resampled, candles.length);
    const firstValidIndex = firstIndexOfBar(resampled, indicator.firstValidBar(indicatorValues));

    return { result, timeframe, firstValidIndex };
};

/* Runs the three indicators on the candles (oldest first), each on its own time frame.
   `values` = the strategy values, `baseTimeframe` = the time frame of the candles.
   `firstValidIndex` is the first candle where all three indicators have a value. */
const computeIndicators = (candles, values, baseTimeframe) => {
    checkTimeframes(values, baseTimeframe);

    const superTrendRun = runIndicator('superTrend', candles, values.superTrend, baseTimeframe);
    const halfTrendRun = runIndicator('halfTrend', candles, values.halfTrend, baseTimeframe);
    const adxRun = runIndicator('adx', candles, values.adx, baseTimeframe);

    return {
        superTrend: superTrendRun.result,
        halfTrend: halfTrendRun.result,
        adx: adxRun.result,
        timeframes: { superTrend: superTrendRun.timeframe, halfTrend: halfTrendRun.timeframe, adx: adxRun.timeframe },
        firstValidIndex: Math.max(superTrendRun.firstValidIndex, halfTrendRun.firstValidIndex, adxRun.firstValidIndex)
    };
};

/* How many candles of the biggest time frame the indicators need before their values can be trusted (used for the warm-up of a back test). */
const biggestTimeframeRatio = (values, baseTimeframe) => {
    const ratios = Object.keys(INDICATORS).map((name) => {
        const timeframe = timeframeOfIndicator(values[name], baseTimeframe);
        return Math.max(1, Math.ceil(timeframe.seconds / baseTimeframe.seconds));
    });
    return Math.max(...ratios);
};

/* Decides the wanted position for the candle that just closed.
     currentPosition : 1 = buy, -1 = sell, 0 = no trade
     returns         : { target: 1 | -1 | 0, reason } */
const decideTarget = ({ currentPosition, superTrendTrend, halfTrendTrend, adxValue, adxThreshold }) => {

    const trendsAgree = superTrendTrend !== 0 && superTrendTrend === halfTrendTrend;
    if (!trendsAgree) return { target: 0, reason: 'trend_disagree' };

    const direction = superTrendTrend;   /* 1 = both bull, -1 = both bear. */

    if (currentPosition === direction) return { target: direction, reason: 'hold' };

    const adxIsStrongEnough = Number.isFinite(adxValue) && adxValue >= adxThreshold;
    if (adxIsStrongEnough) return { target: direction, reason: 'entry' };

    return { target: 0, reason: 'adx_low' };
};

module.exports = { computeIndicators, runIndicator, adaptToBase, checkTimeframes, timeframeOfIndicator, biggestTimeframeRatio, decideTarget };