/* Wilder's directional movement : +DI and -DI. Used by adx.js (trend strength) and di.js (trend direction). */
const directionalMovement = (candles, period) => {
    const total = candles.length;
    const plusDI = new Float64Array(total).fill(NaN);
    const minusDI = new Float64Array(total).fill(NaN);
    const dx = new Float64Array(total).fill(NaN);

    let smoothRange = 0;
    let smoothPlus = 0;
    let smoothMinus = 0;

    for (let index = 1; index < total; index++) {
        const { high, low } = candles[index];
        const previous = candles[index - 1];

        const upMove = high - previous.high;
        const downMove = previous.low - low;
        const plusMove = upMove > downMove && upMove > 0 ? upMove : 0;
        const minusMove = downMove > upMove && downMove > 0 ? downMove : 0;
        const trueRange = Math.max(high - low, Math.abs(high - previous.close), Math.abs(low - previous.close));

        if (index <= period) {
            smoothRange += trueRange;
            smoothPlus += plusMove;
            smoothMinus += minusMove;
            if (index < period) continue;
        } else {
            smoothRange = smoothRange - (smoothRange / period) + trueRange;
            smoothPlus = smoothPlus - (smoothPlus / period) + plusMove;
            smoothMinus = smoothMinus - (smoothMinus / period) + minusMove;
        };

        plusDI[index] = smoothRange === 0 ? 0 : (smoothPlus / smoothRange) * 100;
        minusDI[index] = smoothRange === 0 ? 0 : (smoothMinus / smoothRange) * 100;

        const sum = plusDI[index] + minusDI[index];
        dx[index] = sum === 0 ? 0 : (Math.abs(plusDI[index] - minusDI[index]) / sum) * 100;
    };

    return { plusDI, minusDI, dx };
};

module.exports = { directionalMovement };
