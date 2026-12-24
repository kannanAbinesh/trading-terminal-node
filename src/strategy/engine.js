/* The trading rule. Live signal, live panel and back test all use this file, so they always agree.

   RULE (only the ENABLED indicators count)
     Every direction indicator says BUY        -> hold a BUY.
     Every direction indicator says SELL       -> hold a SELL.
     They do not agree                         -> no trade (an open trade is closed).
     A NEW trade also needs every filter (ADX) to pass. A filter never closes an open trade.

   TIME FRAMES
     The bot decides when a candle of the TRADE time frame closes. At that moment every indicator gives the value of the
     last CLOSED candle of its own time frame (no look-ahead, no repainting). */
const INDICATORS = require('../indicators');
const { findTimeframe, closeTimeOf } = require('./timeframes');

/* The time frames whose candles are needed. `all` = also the indicators that are not enabled (the live panel shows their values). */
const neededTimeframes = (strategy, { all = false } = {}) => {
    const ids = INDICATORS.filter((indicator) => all || strategy.indicators[indicator.id].enabled)
        .map((indicator) => strategy.indicators[indicator.id].timeframe);
    return [...new Set([strategy.tradeTimeframe, ...ids])];
};

/* Runs the indicators and brings every result onto the candles of the trade time frame.

     series      { "15m": [candles], "1h": [candles] ... }   closed candles, oldest first
     barTimes    open times of the trade time frame candles
     returns     { superTrend: { ready[], signal[], lines: { line[] }, hasData } ... }   one value per trade candle */
const runIndicators = (strategy, series, barTimes, { onlyEnabled = false } = {}) => {
    const tradeTimeframe = findTimeframe(strategy.tradeTimeframe);
    const total = barTimes.length;
    const results = {};

    INDICATORS.forEach((indicator) => {
        const settings = strategy.indicators[indicator.id];
        if (onlyEnabled && !settings.enabled) return;

        const timeframe = findTimeframe(settings.timeframe);
        const candles = series[timeframe.id] || [];
        const output = candles.length ? indicator.compute(candles, settings) : null;

        const ready = new Uint8Array(total);
        const signal = new Int8Array(total);
        const lines = Object.fromEntries(indicator.lines.map((line) => [line.key, new Float64Array(total).fill(NaN)]));

        let closed = 0;   /* How many candles of the indicator are closed at this moment. */
        for (let index = 0; output && index < total; index++) {
            const moment = closeTimeOf(barTimes[index], tradeTimeframe);
            while (closed < candles.length && closeTimeOf(candles[closed].time, timeframe) <= moment) closed++;

            const source = closed - 1;
            if (source < 0 || source < output.firstValid) continue;

            ready[index] = 1;
            signal[index] = output.signal[source];
            indicator.lines.forEach((line) => { lines[line.key][index] = output.lines[line.key][source]; });
        };

        results[indicator.id] = { ready, signal, lines, hasData: candles.length > 0 };
    });

    return results;
};

/* What the enabled indicators say on trade candle number `index`.
     returns { active, ready, direction: 1 | -1 | 0, filtersOk, missing: [titles] } */
const evaluate = (strategy, results, index) => {
    const enabled = INDICATORS.filter((indicator) => strategy.indicators[indicator.id].enabled);
    const directional = enabled.filter((indicator) => indicator.type === 'direction');
    const missing = enabled.filter((indicator) => !results[indicator.id].ready[index]).map((indicator) => indicator.title);

    if (!directional.length) return { active: false, ready: false, direction: 0, filtersOk: false, missing };
    if (missing.length) return { active: true, ready: false, direction: 0, filtersOk: false, missing };

    const first = results[directional[0].id].signal[index];
    const agree = directional.every((indicator) => results[indicator.id].signal[index] === first);
    const filtersOk = enabled.filter((indicator) => indicator.type === 'filter').every((indicator) => results[indicator.id].signal[index] === 1);

    return { active: true, ready: true, direction: agree ? first : 0, filtersOk, missing };
};

/* The position the bot must hold after this candle.
     currentPosition : 1 = buy, -1 = sell, 0 = none
     returns         : { target: 1 | -1 | 0, reason } */
const decideTarget = (currentPosition, evaluation) => {
    /* Nothing selected, or not enough candles : an open trade is left as it is. */
    if (!evaluation.active) return { target: currentPosition, reason: 'no_strategy_selected' };
    if (!evaluation.ready) return { target: currentPosition, reason: 'indicators_not_ready' };

    if (evaluation.direction === 0) return { target: 0, reason: 'signals_disagree' };
    if (currentPosition === evaluation.direction) return { target: currentPosition, reason: 'hold' };
    if (evaluation.filtersOk) return { target: evaluation.direction, reason: 'entry' };
    return { target: 0, reason: 'adx_low' };
};

/* The indicator lines for a chart, one value per trade candle (null = no value). */
const chartLines = (strategy, results, filter = () => true) => INDICATORS.filter((indicator) => results[indicator.id] && filter(indicator)).flatMap((indicator) => {
    const result = results[indicator.id];
    const timeframe = findTimeframe(strategy.indicators[indicator.id].timeframe);

    return indicator.lines.map((line) => ({
        indicator: indicator.id,
        key: line.key,
        label: line.label,
        timeframe: timeframe.id,
        pane: line.pane,
        color: line.color,
        fallingColor: line.fallingColor || null,
        style: line.style || 'line',
        values: Array.from(result.lines[line.key], (value) => Number.isFinite(value) ? Number(value.toFixed(3)) : null),
        trend: line.fallingColor ? Array.from(result.signal) : null
    }));
});

module.exports = { neededTimeframes, runIndicators, evaluate, decideTarget, chartLines };
