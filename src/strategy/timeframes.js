/* The time frames of MetaTrader 5. The id is what the files and pages use, mt5 is what the EA uses. */
const { parseTimeframe } = require('../helpers/timeframes');

const MT5_NAMES = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M10', 'M12', 'M15', 'M20', 'M30', 'H1', 'H2', 'H3', 'H4', 'H6', 'H8', 'H12', 'D1', 'W1', 'MN1'];

const ALL_TIMEFRAMES = MT5_NAMES.map((mt5) => ({ ...parseTimeframe(mt5), mt5 }));

/* The time frame for "15m", "M15" ... or null when MT5 has no such time frame. */
const findTimeframe = (text) => {
    const parsed = parseTimeframe(text);
    return parsed ? ALL_TIMEFRAMES.find((timeframe) => timeframe.id === parsed.id) || null : null;
};

/* The moment (seconds) the candle that opened at `time` is closed. Months have different lengths. */
const closeTimeOf = (time, timeframe) => {
    if (timeframe.unit !== 'Month') return time + timeframe.seconds;
    const day = new Date(time * 1000);
    return Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + timeframe.count, 1) / 1000;
};

module.exports = { ALL_TIMEFRAMES, findTimeframe, closeTimeOf };
