/* The candles a back test needs : one list per time frame.
   A time frame with its own CSV file is read from it. Any other (for example 10 minutes) is made from the biggest
   CSV file that divides it (10 minutes = two 5 minute candles). */
const { listDatasetTimeframes, canUseTimeframe } = require('./timeframes');
const { readDataset } = require('./backTestDataset');
const { bucketStartOf, joinCandles } = require('./timeframeCandles');

/* A function : time frame -> the dataset it can be made from (or undefined). */
const datasetSources = async () => {
    const datasets = (await listDatasetTimeframes()).filter((dataset) => Number.isFinite(dataset.seconds));
    return (timeframe) => datasets.find((dataset) => dataset.id === timeframe.id)
        || [...datasets].reverse().find((dataset) => dataset.seconds < timeframe.seconds && canUseTimeframe(timeframe, dataset));
};

/* Returns { candles, startIndex, truncated, file }. warmup / maxCandles are counted in candles of `timeframe`. */
const readSeries = async (timeframe, { fromSeconds, toSeconds, warmup, maxCandles }) => {
    const source = (await datasetSources())(timeframe);
    if (!source) throw new Error(`There is no CSV file in uploads/datasets that can make ${timeframe.label} candles.`);

    const ratio = Math.max(1, Math.round(timeframe.seconds / source.seconds));
    const data = await readDataset(source.file, { fromSeconds, toSeconds, warmupCandles: warmup * ratio, maxCandles: maxCandles * ratio });
    if (ratio === 1) return { ...data, file: source.file };

    const candles = joinCandles(data.candles, timeframe);
    const firstTime = data.candles[data.startIndex]?.time ?? Infinity;
    const startIndex = candles.findIndex((candle) => candle.time >= bucketStartOf(firstTime, timeframe));
    return { candles, startIndex: startIndex < 0 ? candles.length : startIndex, truncated: data.truncated, file: source.file };
};

module.exports = { datasetSources, readSeries };
