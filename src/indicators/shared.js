/* Small calculations that more than one indicator needs. */

/* Simple moving average. NaN until `length` values were seen. */
const simpleAverage = (values, length) => {
    const result = new Float64Array(values.length).fill(NaN);
    let sum = 0;
    for (let index = 0; index < values.length; index++) {
        sum += values[index];
        if (index >= length) sum -= values[index - length];
        if (index >= length - 1) result[index] = sum / length;
    };
    return result;
};

/* Exponential moving average, started with the simple average of the first `length` values (same as MT5 / TradingView).
   `firstIndex` = the first position of `values` that holds a real number. */
const exponentialAverage = (values, length, firstIndex = 0) => {
    const result = new Float64Array(values.length).fill(NaN);
    const seedIndex = firstIndex + length - 1;
    if (seedIndex >= values.length) return result;

    let sum = 0;
    for (let index = firstIndex; index <= seedIndex; index++) sum += values[index];
    result[seedIndex] = sum / length;

    const weight = 2 / (length + 1);
    for (let index = seedIndex + 1; index < values.length; index++) {
        result[index] = result[index - 1] + weight * (values[index] - result[index - 1]);
    };
    return result;
};

/* 1 when `first` is above `second`, -1 when below, 0 when equal or not ready. */
const compare = (first, second) => {
    if (first > second) return 1;
    if (first < second) return -1;
    return 0;
};

/* A signal list made from two lists of numbers. */
const compareLists = (first, second) => Int8Array.from(first, (value, index) => compare(value, second[index]));

const closesOf = (candles) => Float64Array.from(candles, (candle) => candle.close);

/* The result every indicator returns when there are not enough candles yet. */
const notReady = (total, lineKeys) => ({
    signal: new Int8Array(total),
    lines: Object.fromEntries(lineKeys.map((key) => [key, new Float64Array(total).fill(NaN)])),
    firstValid: Infinity
});

module.exports = { simpleAverage, exponentialAverage, compare, compareLists, closesOf, notReady };
