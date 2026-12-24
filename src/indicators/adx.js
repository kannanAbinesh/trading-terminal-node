/* ADX : the STRENGTH of the trend, not its direction. It is a filter : a new trade opens only when ADX >= the minimum.
   An open trade is never closed because of ADX. Direction comes from the other indicators (for example +DI / -DI). */
const { directionalMovement } = require('./directionalMovement');
const { notReady } = require('./shared');

/* Above these values the trend is called strong / very strong. */
const STRONG = 40;
const VERY_STRONG = 60;

const compute = (candles, { period, threshold }) => {
    const total = candles.length;
    if (total < period * 2) return notReady(total, ['adx']);

    const { dx } = directionalMovement(candles, period);
    const adx = new Float64Array(total).fill(NaN);

    /* The first value is the average of the first `period` DX values, then Wilder smoothing. */
    const first = (period * 2) - 1;
    let sum = 0;
    for (let index = period; index <= first; index++) sum += dx[index];
    adx[first] = sum / period;
    for (let index = first + 1; index < total; index++) adx[index] = ((adx[index - 1] * (period - 1)) + dx[index]) / period;

    /* For a filter, signal 1 = "a new trade is allowed". */
    const signal = Int8Array.from(adx, (value) => value >= threshold ? 1 : 0);

    return { signal, lines: { adx }, firstValid: first };
};

const strengthOf = (value, threshold) => {
    if (value < threshold) return 'Weak / no trend';
    if (value >= VERY_STRONG) return 'Very strong trend';
    if (value >= STRONG) return 'Strong trend';
    return 'Good trend';
};

module.exports = {
    id: 'adx',
    title: 'ADX (trend strength)',
    type: 'filter',
    help: `Filter only : a new trade needs ADX at or above the minimum. ${STRONG}+ is strong, ${VERY_STRONG}+ is very strong.`,
    params: {
        period: { label: 'ADX period', default: 14, min: 2, max: 100, integer: true },
        threshold: { label: 'Minimum ADX', default: 25, min: 0, max: 100 }
    },
    lines: [{ key: 'adx', label: 'ADX', pane: 'adx', color: '#1f3a3b' }],
    compute,
    describe: (lines, index, values) => `ADX ${lines.adx[index].toFixed(1)} - ${strengthOf(lines.adx[index], values.threshold)}`
};
