/* MACD : BUY while the MACD line is above its signal line, SELL while it is below. */
const { exponentialAverage, compareLists, closesOf, notReady } = require('./shared');

const compute = (candles, { fast, slow, smoothing }) => {
    const total = candles.length;
    const firstValid = slow + smoothing - 2;
    if (total <= firstValid) return notReady(total, ['macd', 'signalLine']);

    const closes = closesOf(candles);
    const fastAverage = exponentialAverage(closes, fast);
    const slowAverage = exponentialAverage(closes, slow);
    const macd = Float64Array.from(closes, (close, index) => fastAverage[index] - slowAverage[index]);
    const signalLine = exponentialAverage(macd, smoothing, slow - 1);

    return { signal: compareLists(macd, signalLine), lines: { macd, signalLine }, firstValid };
};

module.exports = {
    id: 'macd',
    title: 'MACD',
    type: 'direction',
    help: 'Buy while the MACD line is above the signal line, sell while it is below.',
    params: {
        fast: { label: 'Fast length', default: 12, min: 2, max: 200, integer: true },
        slow: { label: 'Slow length', default: 26, min: 3, max: 400, integer: true },
        smoothing: { label: 'Signal length', default: 9, min: 1, max: 100, integer: true }
    },
    lines: [
        { key: 'macd', label: 'MACD', pane: 'macd', color: '#2563eb' },
        { key: 'signalLine', label: 'MACD signal', pane: 'macd', color: '#f97316' }
    ],
    check: ({ fast, slow }) => { if (fast >= slow) throw new Error('MACD : the fast length must be smaller than the slow length.'); },
    compute,
    describe: (lines, index) => `MACD ${lines.macd[index].toFixed(2)} / signal ${lines.signalLine[index].toFixed(2)}`
};
