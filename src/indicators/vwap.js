/* VWAP (volume weighted average price, starts again every day) : BUY while the close is above it, SELL while below.
   MT5 gives tick volume (number of price changes), which is what is used here. */
const { compare } = require('./shared');

const compute = (candles) => {
    const total = candles.length;
    const vwap = new Float64Array(total).fill(NaN);
    const signal = new Int8Array(total);

    let day = null;
    let priceVolume = 0;
    let volume = 0;
    let firstValid = Infinity;
    const firstDay = total ? Math.floor(candles[0].time / 86400) : 0;

    for (let index = 0; index < total; index++) {
        const candle = candles[index];
        const today = Math.floor(candle.time / 86400);
        if (today !== day) { day = today; priceVolume = 0; volume = 0; };

        const weight = candle.volume > 0 ? candle.volume : 1e-9;   /* A candle without volume still has a price. */
        priceVolume += ((candle.high + candle.low + candle.close) / 3) * weight;
        volume += weight;

        /* The first day of the list may start in the middle of the day, so its VWAP is not used. */
        if (today === firstDay && candle.time % 86400 !== 0) continue;

        vwap[index] = priceVolume / volume;
        signal[index] = compare(candle.close, vwap[index]);
        if (firstValid === Infinity) firstValid = index;
    };

    return { signal, lines: { vwap }, firstValid };
};

module.exports = {
    id: 'vwap',
    title: 'VWAP',
    type: 'direction',
    help: 'Buy while the price is above the VWAP of the day, sell while below. Needs a time frame smaller than 1 day.',
    params: {},
    intradayOnly: true,
    lines: [{ key: 'vwap', label: 'VWAP', pane: 'price', color: '#854d0e' }],
    compute,
    describe: (lines, index) => `VWAP ${lines.vwap[index].toFixed(2)}`
};
