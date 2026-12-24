/* Helpers. */
const live = require('../helpers/liveStore');
const INDICATORS = require('../indicators');
const { readStrategy, cleanStrategy } = require('../strategy/config');
const { neededTimeframes, runIndicators, evaluate, chartLines } = require('../strategy/engine');
const { findTimeframe } = require('../strategy/timeframes');

module.exports = {
    /* POST /api/v1/trading/liveIndicators { strategy?, show: ["superTrend"] }
       The current value of EVERY indicator for the settings in the panel (saved or not), the combined signal,
       and the chart lines of the indicators in `show`. Nothing is saved. */
    liveIndicators: async (req, res) => {
        try {

            let strategy;
            try { strategy = req.body?.strategy ? cleanStrategy(req.body.strategy, await readStrategy('live')) : await readStrategy('live'); }
            catch (error) { return res.status(400).json({ status: 400, message: error.message }); }

            live.requestTimeframes(neededTimeframes(strategy, { all: true }));

            const store = live.getActiveStore();
            const series = live.closedSeries();
            const tradeCandles = series[strategy.tradeTimeframe];
            if (!store || !tradeCandles || !tradeCandles.length) return res.status(200).json({ status: 200, waiting: true });

            /* The signal : read on the last closed candle of the trade time frame, exactly like generateSignal. */
            const lastBar = tradeCandles[tradeCandles.length - 1];
            const results = runIndicators(strategy, series, [lastBar.time]);
            const evaluation = evaluate(strategy, results, 0);

            const indicators = {};
            INDICATORS.forEach((indicator) => {
                const result = results[indicator.id];
                const settings = strategy.indicators[indicator.id];
                if (!result.ready[0]) {
                    indicators[indicator.id] = { ready: false, text: result.hasData ? 'Not enough candles' : `Waiting for ${findTimeframe(settings.timeframe).label} candles` };
                    return;
                };
                const lines = Object.fromEntries(Object.entries(result.lines));
                indicators[indicator.id] = { ready: true, signal: result.signal[0], text: indicator.describe(lines, 0, settings) };
            });

            /* Chart lines on the candles of the chart. The chart uses UTC, the indicator candles use server time. */
            const show = Array.isArray(req.body?.show) ? req.body.show : [];
            const offset = live.getUtcOffset();
            const times = store.candles.map((candle) => candle.time);
            const chartFrame = findTimeframe(store.timeframe);
            let lines = [];
            if (chartFrame && show.length) {
                const chartStrategy = { ...strategy, tradeTimeframe: chartFrame.id };
                const chartResults = runIndicators(chartStrategy, series, times.map((time) => time + offset));
                lines = chartLines(chartStrategy, chartResults, (indicator) => show.includes(indicator.id) && indicator.lines[0].pane === 'price');
            };

            return res.status(200).json({
                status: 200,
                indicators,
                signal: {
                    active: evaluation.active,
                    ready: evaluation.ready,
                    direction: evaluation.direction,
                    filtersOk: evaluation.filtersOk,
                    timeframe: findTimeframe(strategy.tradeTimeframe).label
                },
                times,
                lines
            });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in calculating the indicators : ${error.message}` }) };
    }
};
