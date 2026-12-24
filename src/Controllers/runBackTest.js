/* Helpers. */
const { readBackTestRequest } = require('../helpers/backTestForm');
const { readSeries } = require('../helpers/backTestSeries');
const { runBackTest: runStrategyOnCandles } = require('../helpers/backTestEngine');
const { summarizeTrades } = require('../helpers/backTestSummary');
const { folderNameOf, isFinished, saveRun, addTimeframeLabels } = require('../helpers/backTestRuns');
const { isoOf, round } = require('../helpers/csv');
const { findTimeframe, closeTimeOf } = require('../strategy/timeframes');
const { neededTimeframes, chartLines } = require('../strategy/engine');
const { writeStrategy } = require('../strategy/config');

/* Variables. */
const MAX_CANDLES = 60000;            /* Trade candles tested and drawn per run. A longer range uses its newest 60000. */
const WARMUP_CANDLES = 600;           /* Candles read before the start date, so the indicators are settled when trading starts. */
const MAX_INDICATOR_CANDLES = 400000; /* For an indicator on a much smaller time frame than the trade time frame. */
const MIN_CANDLES = 100;

/* The data of the result graphs, for the tested candles only. Every list has one value per candle. */
const buildChart = (bars, startIndex, strategy, results, equity) => ({
    candles: bars.slice(startIndex).map((bar) => [bar.time, round(bar.open, 3), round(bar.high, 3), round(bar.low, 3), round(bar.close, 3)]),
    lines: chartLines(strategy, results).map((line) => ({ ...line, values: line.values.slice(startIndex), trend: line.trend && line.trend.slice(startIndex) })),
    equity
});

module.exports = {
    /* POST /api/v1/trading/runBackTest : runs the strategy, saves the run in uploads/backTesting and returns the result. */
    runBackTest: async (req, res) => {
        try {

            let request;
            try { request = await readBackTestRequest(req.body); } catch (error) { return res.status(400).json({ status: 400, message: error.message }); }
            const { name, from, to, strategy, trade } = request;

            /* The name is the folder name, so it must be new. */
            const folder = folderNameOf(name);
            if (await isFinished(folder)) return res.status(409).json({ status: 409, message: `A back test named "${name}" already exists. Choose another name.` });

            const fromSeconds = from ? Date.parse(`${from}T00:00:00Z`) / 1000 : null;
            const toSeconds = to ? Date.parse(`${to}T00:00:00Z`) / 1000 + 86399 : null;

            /* The candles of the trade time frame first, then the candles of every other indicator time frame for the same period. */
            const tradeTimeframe = findTimeframe(strategy.tradeTimeframe);
            let data;
            const series = {};
            const datasets = {};
            try {
                data = await readSeries(tradeTimeframe, { fromSeconds, toSeconds, warmup: WARMUP_CANDLES, maxCandles: MAX_CANDLES });
                const available = data.candles.length - data.startIndex;
                if (available < MIN_CANDLES) return res.status(400).json({ status: 400, message: `Only ${Math.max(0, available)} candles found in this range (need at least ${MIN_CANDLES})` });

                series[tradeTimeframe.id] = data.candles;
                datasets[tradeTimeframe.id] = data.file;

                const firstTime = data.candles[data.startIndex].time;
                const lastTime = closeTimeOf(data.candles[data.candles.length - 1].time, tradeTimeframe) - 1;
                for (const id of neededTimeframes(strategy)) {
                    if (series[id]) continue;
                    const timeframe = findTimeframe(id);
                    const other = await readSeries(timeframe, { fromSeconds: firstTime, toSeconds: lastTime, warmup: WARMUP_CANDLES, maxCandles: MAX_INDICATOR_CANDLES });
                    if (other.truncated) return res.status(400).json({ status: 400, message: `This range is too long for an indicator on ${timeframe.label}. Choose a shorter range.` });
                    series[id] = other.candles;
                    datasets[id] = other.file;
                };
            } catch (error) { return res.status(400).json({ status: 400, message: error.message }); }

            let result;
            try { result = runStrategyOnCandles(data.candles, data.startIndex, strategy, trade, series); } catch (error) { return res.status(400).json({ status: 400, message: error.message }); }
            const { trades, equity, results, startIndex } = result;
            const summary = summarizeTrades(trades, equity, trade.initialBalance);

            const tested = data.candles.slice(startIndex);
            const chart = buildChart(data.candles, startIndex, strategy, results, equity);
            const note = data.truncated
                ? `This range has more than ${MAX_CANDLES} candles, so only the newest ${MAX_CANDLES} were tested (from ${isoOf(tested[0].time).slice(0, 10)}).`
                : '';

            const meta = addTimeframeLabels({
                version: 2,
                name,
                folder,
                createdAt: new Date().toISOString(),
                datasets,
                timeframe: { id: tradeTimeframe.id, label: tradeTimeframe.label },
                from: isoOf(tested[0].time),
                to: isoOf(tested[tested.length - 1].time),
                candleCount: tested.length,
                note,
                config: { ...strategy, trade },
                summary
            });

            await saveRun(folder, { meta, trades, chart });   /* Fails with EEXIST when two runs use the same name at the same moment. */
            await writeStrategy('backTest', strategy);        /* The form shows these values again next time. */

            return res.status(200).json({ status: 200, meta, trades, chart });

        } catch (error) {
            if (error && error.code === 'EEXIST') return res.status(409).json({ status: 409, message: 'A back test with this name already exists. Choose another name.' });
            return res.status(400).json({ status: 400, message: error.message || `Something went wrong in the back test : ${error}` });
        };
    }
};
