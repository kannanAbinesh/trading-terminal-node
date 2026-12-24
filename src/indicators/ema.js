/* EMA : BUY while the fast EMA is above the slow EMA, SELL while it is below. (Fast length 1 = the price against the slow EMA.) */
const { exponentialAverage, compareLists, closesOf, notReady } = require('./shared');

const compute = (candles, { fast, slow }) => {
    const total = candles.length;
    if (total < slow) return notReady(total, ['fast', 'slow']);

    const closes = closesOf(candles);
    const lines = { fast: exponentialAverage(closes, fast), slow: exponentialAverage(closes, slow) };

    return { signal: compareLists(lines.fast, lines.slow), lines, firstValid: slow - 1 };
};

module.exports = {
    id: 'ema',
    title: 'EMA',
    type: 'direction',
    help: 'Buy while the fast EMA is above the slow EMA, sell while below. Fast length 1 compares the price with the slow EMA.',
    params: {
        fast: { label: 'Fast length', default: 9, min: 1, max: 400, integer: true },
        slow: { label: 'Slow length', default: 21, min: 2, max: 500, integer: true }
    },
    lines: [
        { key: 'fast', label: 'EMA fast', pane: 'price', color: '#d97706' },
        { key: 'slow', label: 'EMA slow', pane: 'price', color: '#7c2d12' }
    ],
    check: ({ fast, slow }) => { if (fast >= slow) throw new Error('EMA : the fast length must be smaller than the slow length.'); },
    compute,
    describe: (lines, index) => `Fast ${lines.fast[index].toFixed(2)} / slow ${lines.slow[index].toFixed(2)}`
};
