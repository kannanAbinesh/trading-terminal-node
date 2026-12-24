/* HalfTrend (the standard "HalfTrend" of everget on TradingView) : BUY while the trend is up, SELL while it is down. */
const { notReady } = require('./shared');

const compute = (candles, { amplitude }) => {
    const total = candles.length;
    if (total < Math.max(amplitude, 2)) return notReady(total, ['line']);

    const trend = new Int8Array(total);
    const line = new Float64Array(total).fill(NaN);

    /* State carried from candle to candle. */
    let isDown = false;
    let lookingForUp = true;
    let highestLow = candles[0].low;
    let lowestHigh = candles[0].high;
    let upLine = NaN;
    let downLine = NaN;

    for (let index = 0; index < total; index++) {
        const { close } = candles[index];
        const previousHigh = index > 0 ? candles[index - 1].high : candles[index].high;
        const previousLow = index > 0 ? candles[index - 1].low : candles[index].low;

        /* Highest high, lowest low and the averages of the last `amplitude` candles. */
        const windowStart = Math.max(0, index - amplitude + 1);
        let highestHigh = -Infinity;
        let lowestLow = Infinity;
        let highSum = 0;
        let lowSum = 0;
        for (let position = windowStart; position <= index; position++) {
            const candle = candles[position];
            if (candle.high > highestHigh) highestHigh = candle.high;
            if (candle.low < lowestLow) lowestLow = candle.low;
            highSum += candle.high;
            lowSum += candle.low;
        };
        const windowSize = index - windowStart + 1;
        const averageHigh = highSum / windowSize;
        const averageLow = lowSum / windowSize;

        /* Did the trend turn on this candle ? */
        const wasDown = isDown;
        if (!lookingForUp) {
            highestLow = Math.max(lowestLow, highestLow);
            if (averageHigh < highestLow && close < previousLow) {
                isDown = true;
                lookingForUp = true;
                lowestHigh = highestHigh;
            };
        } else {
            lowestHigh = Math.min(highestHigh, lowestHigh);
            if (averageLow > lowestHigh && close > previousHigh) {
                isDown = false;
                lookingForUp = false;
                highestLow = lowestLow;
            };
        };

        /* The line. When the trend turns, the new line continues from the old opposite line. */
        if (!isDown) {
            if (index > 0 && wasDown) upLine = downLine;
            else upLine = Number.isNaN(upLine) ? highestLow : Math.max(highestLow, upLine);
            line[index] = upLine;
        } else {
            if (index > 0 && !wasDown) downLine = upLine;
            else downLine = Number.isNaN(downLine) ? lowestHigh : Math.min(lowestHigh, downLine);
            line[index] = downLine;
        };

        trend[index] = isDown ? -1 : 1;
    };

    return { signal: trend, lines: { line }, firstValid: Math.max(amplitude, 2) - 1 };
};

module.exports = {
    id: 'halfTrend',
    title: 'HalfTrend',
    type: 'direction',
    help: 'Buy while HalfTrend shows up, sell while it shows down.',
    params: {
        amplitude: { label: 'Amplitude', default: 2, min: 1, max: 50, integer: true }
    },
    lines: [{ key: 'line', label: 'HalfTrend', pane: 'price', color: '#2563eb', fallingColor: '#a21caf' }],
    compute,
    describe: (lines, index) => `Line ${lines.line[index].toFixed(2)}`
};
