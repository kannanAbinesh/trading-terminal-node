/* Parabolic SAR (Wilder) : BUY while the dots are below the price, SELL while they are above. */
const { notReady } = require('./shared');

const compute = (candles, { start, increment, maximum }) => {
    const total = candles.length;
    if (total < 3) return notReady(total, ['sar']);

    const sar = new Float64Array(total).fill(NaN);
    const signal = new Int8Array(total);

    let isUp = candles[1].close >= candles[0].close;
    let value = isUp ? candles[0].low : candles[0].high;     /* The SAR of the current candle. */
    let extreme = isUp ? candles[0].high : candles[0].low;   /* Highest high (up) or lowest low (down) of this trend. */
    let step = start;

    for (let index = 1; index < total; index++) {
        const { high, low } = candles[index];
        value += step * (extreme - value);

        /* The SAR may not be inside the range of the two candles before. */
        const before = candles[Math.max(0, index - 2)];
        const last = candles[index - 1];
        value = isUp ? Math.min(value, last.low, before.low) : Math.max(value, last.high, before.high);

        const isTouched = isUp ? low < value : high > value;
        if (isTouched) {
            isUp = !isUp;
            /* The first dot of the new trend is the old extreme, never inside the last two candles. */
            value = isUp ? Math.min(extreme, last.low, low) : Math.max(extreme, last.high, high);
            extreme = isUp ? high : low;
            step = start;
        } else if (isUp ? high > extreme : low < extreme) {
            extreme = isUp ? high : low;
            step = Math.min(step + increment, maximum);
        };

        sar[index] = value;
        signal[index] = isUp ? 1 : -1;
    };

    return { signal, lines: { sar }, firstValid: 2 };
};

module.exports = {
    id: 'parabolicSar',
    title: 'Parabolic SAR',
    type: 'direction',
    help: 'Buy while the SAR dots are below the price, sell while they are above.',
    params: {
        start: { label: 'Start', default: 0.02, min: 0.001, max: 1, step: 0.001 },
        increment: { label: 'Increment', default: 0.02, min: 0.001, max: 1, step: 0.001 },
        maximum: { label: 'Maximum', default: 0.2, min: 0.01, max: 1, step: 0.01 }
    },
    lines: [{ key: 'sar', label: 'Parabolic SAR', pane: 'price', color: '#475569', style: 'dots' }],
    compute,
    describe: (lines, index) => `SAR ${lines.sar[index].toFixed(2)}`
};
