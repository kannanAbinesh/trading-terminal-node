/* +DI / -DI : BUY while +DI is above -DI, SELL while -DI is above +DI. */
const { directionalMovement } = require('./directionalMovement');
const { compareLists, notReady } = require('./shared');

const compute = (candles, { period }) => {
    const total = candles.length;
    if (total < period + 1) return notReady(total, ['plusDI', 'minusDI']);

    const { plusDI, minusDI } = directionalMovement(candles, period);
    return { signal: compareLists(plusDI, minusDI), lines: { plusDI, minusDI }, firstValid: period };
};

module.exports = {
    id: 'di',
    title: '+DI / -DI',
    type: 'direction',
    help: 'Buy while +DI is above -DI, sell while -DI is above +DI.',
    params: {
        period: { label: 'DI period', default: 14, min: 2, max: 100, integer: true }
    },
    lines: [
        { key: 'plusDI', label: '+DI', pane: 'adx', color: '#089981' },
        { key: 'minusDI', label: '-DI', pane: 'adx', color: '#e5383b' }
    ],
    compute,
    describe: (lines, index) => `+DI ${lines.plusDI[index].toFixed(1)} / -DI ${lines.minusDI[index].toFixed(1)}`
};
