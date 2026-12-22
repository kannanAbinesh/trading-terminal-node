/* Makes the candles of a bigger time frame from the candles we have (15 minutes -> 1 hour, 4 hours ...),
   and brings an indicator that was calculated on those bigger candles back onto the original candles.

   NO LOOK-AHEAD : a bigger candle is used only after it is finished. While a 1 hour candle is still forming,
   the indicator keeps showing the value of the last finished 1 hour candle. The live signal and the back test both use this file,
   so they give the same answer. */
const { SECONDS_IN_A_DAY } = require('./timeframes');

const FIRST_MONDAY_OFFSET = 4 * SECONDS_IN_A_DAY;   /* 1970-01-01 was a Thursday, so the first Monday is 4 days later. */

/* The start of the bigger candle (UTC seconds) that holds `time`. Weeks start on Monday, months on the 1st. */
const bucketStartOf = (time, timeframe) => {
    if (timeframe.unit === 'Month') {
        const day = new Date(time * 1000);
        return Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1) / 1000;
    };
    if (timeframe.unit === 'w') {
        const weekSeconds = timeframe.seconds;
        return Math.floor((time - FIRST_MONDAY_OFFSET) / weekSeconds) * weekSeconds + FIRST_MONDAY_OFFSET;
    };
    return Math.floor(time / timeframe.seconds) * timeframe.seconds;
};

const bucketEndOf = (start, timeframe) => {
    if (timeframe.unit === 'Month') {
        const day = new Date(start * 1000);
        return Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + timeframe.count, 1) / 1000;
    };
    return start + timeframe.seconds;
};

/* The same time frame as the candles : every candle is its own bigger candle. */
const isSameAsBase = (timeframe, baseTimeframe) => timeframe.unit === baseTimeframe.unit && timeframe.seconds === baseTimeframe.seconds;

/* candles    : oldest first, each { time, open, high, low, close }
   returns    : { bars, availableFrom }
     bars[k]          the bigger candle { time, open, high, low, close }
     availableFrom[k] the index of the first original candle at whose close bar k is finished and may be used (Infinity = not finished yet) */
const resampleCandles = (candles, baseTimeframe, timeframe) => {

    if (isSameAsBase(timeframe, baseTimeframe)) {
        return { bars: candles, availableFrom: Float64Array.from(candles, (candle, index) => index) };
    };

    const bars = [];
    const firstIndexes = [];
    const lastIndexes = [];
    let currentStart = null;

    candles.forEach((candle, index) => {
        const start = bucketStartOf(candle.time, timeframe);

        if (start !== currentStart) {
            bars.push({ time: start, open: candle.open, high: candle.high, low: candle.low, close: candle.close });
            firstIndexes.push(index);
            lastIndexes.push(index);
            currentStart = start;
            return;
        };

        const bar = bars[bars.length - 1];
        if (candle.high > bar.high) bar.high = candle.high;
        if (candle.low < bar.low) bar.low = candle.low;
        bar.close = candle.close;
        lastIndexes[lastIndexes.length - 1] = index;
    });

    const availableFrom = new Float64Array(bars.length);
    bars.forEach((bar, position) => {
        const lastCandle = candles[lastIndexes[position]];
        const reachesTheEnd = lastCandle.time + baseTimeframe.seconds >= bucketEndOf(bar.time, timeframe);

        if (reachesTheEnd) availableFrom[position] = lastIndexes[position];                   /* Its last candle closed exactly at the end of the bigger candle. */
        else if (position + 1 < bars.length) availableFrom[position] = firstIndexes[position + 1];   /* Market closed early : finished when the next one starts. */
        else availableFrom[position] = Infinity;                                              /* Still forming. */
    });

    return { bars, availableFrom };
};

/* An indicator result calculated on the bigger candles ({ trend: [...], line: [...] }) -> the same lists, one value per original candle.
   `total` is the number of original candles. Before the first finished bigger candle a value is NaN (0 for the trend). */
const spreadToCandles = (indicatorResult, resampled, total) => {
    const spread = {};
    const { availableFrom } = resampled;

    Object.keys(indicatorResult).forEach((name) => {
        const values = indicatorResult[name];
        const output = new values.constructor(total);
        if (output instanceof Float64Array) output.fill(NaN);

        let finishedBars = 0;   /* How many bigger candles are finished at this index. */
        for (let index = 0; index < total; index++) {
            while (finishedBars < availableFrom.length && availableFrom[finishedBars] <= index) finishedBars++;
            if (finishedBars > 0) output[index] = values[finishedBars - 1];
        };

        spread[name] = output;
    });

    return spread;
};

/* The first original candle where bar number `barIndex` of the bigger candles is finished (Infinity = never). */
const firstIndexOfBar = (resampled, barIndex) => barIndex < resampled.availableFrom.length ? resampled.availableFrom[barIndex] : Infinity;

module.exports = { resampleCandles, spreadToCandles, firstIndexOfBar, bucketStartOf };
