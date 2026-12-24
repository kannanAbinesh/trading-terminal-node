/* Back tests saved by the previous version (SuperTrend + HalfTrend + ADX only) are changed to the new shape when they are opened.
   The files are not rewritten. */
const INDICATORS = require('../indicators');
const { defaultStrategy } = require('../strategy/config');
const { timeframeOfFile } = require('./timeframes');

const upgradeMeta = (meta) => {
    if (meta.version === 2) return meta;

    const old = meta.config || {};
    const datasetFrame = timeframeOfFile(meta.dataset);
    const tradeTimeframe = meta.timeframe?.id || datasetFrame?.id || '15m';
    const strategy = defaultStrategy();
    strategy.tradeTimeframe = tradeTimeframe;

    INDICATORS.forEach(({ id }) => {
        const saved = old[id];
        if (!saved) { strategy.indicators[id].enabled = false; return; };
        const { atrPeriod, timeframeLabel, ...values } = saved;
        if (values.period === undefined && atrPeriod !== undefined) values.period = atrPeriod;
        Object.assign(strategy.indicators[id], values, { enabled: true, timeframe: saved.timeframe || tradeTimeframe });
    });

    return { ...meta, timeframe: meta.timeframe || { id: tradeTimeframe, label: datasetFrame?.label || tradeTimeframe }, config: { ...strategy, trade: old.trade || {} } };
};

const upgradeChart = (chart) => {
    if (chart.lines) return chart;

    const lines = [];
    const addLine = (id, key, rows, column, trendColumn) => {
        if (!rows) return;
        const line = INDICATORS.find((indicator) => indicator.id === id).lines.find((item) => item.key === key);
        lines.push({
            indicator: id, key, label: line.label, pane: line.pane, color: line.color, fallingColor: line.fallingColor || null, style: 'line',
            values: rows.map((row) => row[column]), trend: trendColumn ? rows.map((row) => row[trendColumn]) : null
        });
    };
    addLine('superTrend', 'line', chart.superTrend, 1, 2);
    addLine('halfTrend', 'line', chart.halfTrend, 1, 2);
    addLine('adx', 'adx', chart.adx, 1);
    addLine('di', 'plusDI', chart.adx, 2);
    addLine('di', 'minusDI', chart.adx, 3);

    return { candles: chart.candles, lines, equity: chart.equity };
};

module.exports = { upgradeMeta, upgradeChart };
