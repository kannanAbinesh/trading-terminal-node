/* Choppiness Index indicator.
   Input  : candles (oldest first) and the period (default 14).
   Output : { choppiness }
              choppiness[i] = value between 0 and 100. NaN while not ready.
              High (above ~61.8) = sideways / choppy market, low (below ~38.2) = strong trend. */
const choppinessIndex = (candles, { period = 14 } = {}) => {

    if (period < 2) throw new Error("Choppiness Index needs a period of at least 2.");
    if (candles.length < period) throw new Error(`Choppiness Index needs at least ${period} candles.`);

    const total = candles.length;
    const choppiness = new Float64Array(total).fill(NaN);
    const trueRanges = new Float64Array(total);
    const logPeriod = Math.log10(period);

    let rangeSum = 0;   /* Rolling sum of the last `period` true ranges. */

    for (let index = 0; index < total; index++) {
        const { high, low } = candles[index];
        const previousClose = index > 0 ? candles[index - 1].close : null;

        /* True range of this candle. */
        trueRanges[index] = previousClose === null
            ? high - low
            : Math.max(high - low, Math.abs(high - previousClose), Math.abs(low - previousClose));

        /* Add the new true range and drop the one that left the window. */
        rangeSum += trueRanges[index];
        if (index >= period) rangeSum -= trueRanges[index - period];

        /* Not ready until `period` candles were seen. */
        if (index < period - 1) continue;

        /* Highest high and lowest low of the window. */
        let highest = -Infinity;
        let lowest = Infinity;
        for (let offset = index - period + 1; offset <= index; offset++) {
            if (candles[offset].high > highest) highest = candles[offset].high;
            if (candles[offset].low < lowest) lowest = candles[offset].low;
        };

        /* Flat window : no range at all, so no meaningful value. */
        const windowRange = highest - lowest;
        if (windowRange <= 0) continue;

        choppiness[index] = 100 * Math.log10(rangeSum / windowRange) / logPeriod;
    };

    return { choppiness };
};

module.exports = { choppinessIndex };