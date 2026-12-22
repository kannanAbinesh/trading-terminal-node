/* Helpers. */
const live = require('../helpers/liveStore');
const { readStrategyValues, mergeStrategyValues } = require('../helpers/strategyValues');
const { runIndicator, adaptToBase } = require('../helpers/strategy');
const { parseTimeframe, timeframeFromSeconds, gapOfCandles } = require('../helpers/timeframes');
const { round } = require('../helpers/csv');

/* [{ time, value, trend }] for the chart : one point per live candle, from the first candle where the indicator has a value. */
const toChartPoints = (candles, run) => {
    const points = [];
    for (let index = run.firstValidIndex; index < candles.length; index++) {
        points.push({ time: candles[index].time, value: round(run.result.line[index], 3), trend: run.result.trend[index] });
    };
    return points;
};

module.exports = {
    /* GET /api/v1/trading/liveIndicators : the SuperTrend and HalfTrend lines of the live candles, for the Live Trade chart.
       Optional query (from the Trade Panel) : superTrendPeriod, superTrendMultiplier, superTrendTimeframe, halfTrendAmplitude, halfTrendTimeframe.
       A value that is not sent (or is empty) uses the saved strategy value.
       Each line runs on its own time frame (for example SuperTrend on 1 hour, drawn over the 15 minute candles). */
    liveIndicators: async (req, res) => {
        try {

            const store = live.getActiveStore();
            if (!store) return res.status(200).json({ status: 200, waiting: true });

            /* Values : what the Trade Panel sent, then the saved strategy values for everything else. */
            const typedValues = {
                superTrend: { period: req.query.superTrendPeriod, multiplier: req.query.superTrendMultiplier, timeframe: req.query.superTrendTimeframe },
                halfTrend: { amplitude: req.query.halfTrendAmplitude, timeframe: req.query.halfTrendTimeframe }
            };
            let values;
            try { values = mergeStrategyValues(typedValues, await readStrategyValues()); } catch (error) { return res.status(400).json({ status: 400, message: error.message }); }

            const candles = store.candles;
            const baseTimeframe = parseTimeframe(store.timeframe) || timeframeFromSeconds(gapOfCandles(candles));
            const adapted = adaptToBase(values, baseTimeframe);

            /* Only the two trend lines are drawn (ADX is not needed here). */
            let superTrendRun;
            let halfTrendRun;
            try {
                superTrendRun = runIndicator('superTrend', candles, adapted.values.superTrend, baseTimeframe);
                halfTrendRun = runIndicator('halfTrend', candles, adapted.values.halfTrend, baseTimeframe);
            } catch (error) { return res.status(200).json({ status: 200, waiting: true, message: error.message }); }

            return res.status(200).json({
                status: 200,
                baseTimeframe,
                values: { superTrend: adapted.values.superTrend, halfTrend: adapted.values.halfTrend },
                warnings: adapted.warnings,
                superTrend: toChartPoints(candles, superTrendRun),
                halfTrend: toChartPoints(candles, halfTrendRun)
            });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in calculating the live indicators : ${error.message}` }) };
    }
};
