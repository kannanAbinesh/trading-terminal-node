/* Makes the candles of a bigger time frame from smaller ones (5 minutes -> 10 minutes ...).
   Used by the back test when there is no CSV file for a time frame. */
const { SECONDS_IN_A_DAY } = require('./timeframes');

const FIRST_MONDAY_OFFSET = 4 * SECONDS_IN_A_DAY;   /* 1970-01-01 was a Thursday, so the first Monday is 4 days later. */

/* The start of the bigger candle (seconds) that holds `time`. Weeks start on Monday, months on the 1st. */
const bucketStartOf = (time, timeframe) => {
    if (timeframe.unit === 'Month') {
        const day = new Date(time * 1000);
        return Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1) / 1000;
    };
    if (timeframe.unit === 'w') return Math.floor((time - FIRST_MONDAY_OFFSET) / timeframe.seconds) * timeframe.seconds + FIRST_MONDAY_OFFSET;
    return Math.floor(time / timeframe.seconds) * timeframe.seconds;
};

const joinCandles = (candles, timeframe) => {
    const joined = [];
    let currentStart = null;

    candles.forEach((candle) => {
        const start = bucketStartOf(candle.time, timeframe);
        if (start !== currentStart) {
            currentStart = start;
            joined.push({ ...candle, time: start });
            return;
        };
        const last = joined[joined.length - 1];
        last.high = Math.max(last.high, candle.high);
        last.low = Math.min(last.low, candle.low);
        last.close = candle.close;
        last.volume += candle.volume;
    });
    return joined;
};

module.exports = { bucketStartOf, joinCandles };
