/* SuperTrend : BUY while the price is above the SuperTrend line, SELL while it is below. */
const { notReady } = require('./shared');

const compute = (candles, { period, multiplier }) => {
    const total = candles.length;
    if (total < period + 1) return notReady(total, ['line']);

    const trend = new Int8Array(total);
    const line = new Float64Array(total).fill(NaN);
    const finalUpper = new Float64Array(total).fill(NaN);
    const finalLower = new Float64Array(total).fill(NaN);

    let atr = NaN;
    let rangeSum = 0;   /* Sum of the first `period` true ranges (the first ATR is their average). */

    for (let index = 0; index < total; index++) {
        const { high, low, close } = candles[index];
        const previousClose = index > 0 ? candles[index - 1].close : close;

        const trueRange = index === 0
            ? high - low
            : Math.max(high - low, Math.abs(high - previousClose), Math.abs(low - previousClose));

        /* ATR with Wilder smoothing. */
        if (index < period - 1) {
            rangeSum += trueRange;
            continue;
        };
        atr = index === period - 1 ? (rangeSum + trueRange) / period : ((atr * (period - 1)) + trueRange) / period;

        const middle = (high + low) / 2;
        const basicUpper = middle + multiplier * atr;
        const basicLower = middle - multiplier * atr;

        if (index === period - 1) {
            finalUpper[index] = basicUpper;
            finalLower[index] = basicLower;
            trend[index] = 1;
            line[index] = basicLower;
            continue;
        };

        /* The bands only move in the direction of the trend. */
        const previousUpper = finalUpper[index - 1];
        const previousLower = finalLower[index - 1];
        finalLower[index] = previousClose > previousLower ? Math.max(basicLower, previousLower) : basicLower;
        finalUpper[index] = previousClose < previousUpper ? Math.min(basicUpper, previousUpper) : basicUpper;

        /* The trend changes when the close goes beyond the opposite band. */
        const previousTrend = trend[index - 1];
        if (previousTrend === -1 && close > previousUpper) trend[index] = 1;
        else if (previousTrend === 1 && close < previousLower) trend[index] = -1;
        else trend[index] = previousTrend;

        line[index] = trend[index] === 1 ? finalLower[index] : finalUpper[index];
    };

    return { signal: trend, lines: { line }, firstValid: period };
};

module.exports = {
    id: 'superTrend',
    title: 'SuperTrend',
    type: 'direction',
    help: 'Buy while the price is above the line, sell while it is below.',
    params: {
        period: { label: 'ATR length', default: 10, min: 2, max: 200, integer: true },
        multiplier: { label: 'Multiplier', default: 3, min: 0.1, max: 20, step: 0.1 }
    },
    lines: [{ key: 'line', label: 'SuperTrend', pane: 'price', color: '#0ea5a8', fallingColor: '#f97316' }],
    compute,
    describe: (lines, index) => `Line ${lines.line[index].toFixed(2)}`
};
