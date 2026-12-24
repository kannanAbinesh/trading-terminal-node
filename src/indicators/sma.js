/* SMA : BUY while the fast SMA is above the slow SMA, SELL while it is below. (Fast length 1 = the price against the slow SMA.) */
const { simpleAverage, compareLists, closesOf, notReady } = require('./shared');

const compute = (candles, { fast, slow }) => {
    const total = candles.length;
    if (total < slow) return notReady(total, ['fast', 'slow']);

    const closes = closesOf(candles);
    const lines = { fast: simpleAverage(closes, fast), slow: simpleAverage(closes, slow) };

    return { signal: compareLists(lines.fast, lines.slow), lines, firstValid: slow - 1 };
};

module.exports = {
    id: 'sma',
    title: 'SMA',
    type: 'direction',
    help: 'Buy while the fast SMA is above the slow SMA, sell while below. Fast length 1 compares the price with the slow SMA.',
    params: {
        fast: { label: 'Fast length', default: 20, min: 1, max: 400, integer: true },
        slow: { label: 'Slow length', default: 50, min: 2, max: 500, integer: true }
    },
    lines: [
        { key: 'fast', label: 'SMA fast', pane: 'price', color: '#db2777' },
        { key: 'slow', label: 'SMA slow', pane: 'price', color: '#4c1d95' }
    ],
    check: ({ fast, slow }) => { if (fast >= slow) throw new Error('SMA : the fast length must be smaller than the slow length.'); },
    compute,
    describe: (lines, index) => `Fast ${lines.fast[index].toFixed(2)} / slow ${lines.slow[index].toFixed(2)}`
};
