/* The strategy settings. Live trading and the back test have their OWN file, so changing one never changes the other.

     src/Utils/JSON/liveStrategy.json       saved from the Trade Panel of the Live Trade page : what MetaTrader 5 trades with
     src/Utils/JSON/backTestStrategy.json   the values of the last back test (shown again when the form is opened)

   { tradeTimeframe: "15m",                                  when the bot decides and opens trades
     indicators: { superTrend: { enabled, timeframe, period, multiplier }, ... } }    each one on its own time frame */
const fs = require('fs').promises;

const INDICATORS = require('../indicators');
const { findTimeframe } = require('./timeframes');
const { readNumber } = require('../helpers/numberField');
const { LIVE_STRATEGY_FILE, BACK_TEST_STRATEGY_FILE } = require('../helpers/paths');

const FILES = { live: LIVE_STRATEGY_FILE, backTest: BACK_TEST_STRATEGY_FILE };
const DEFAULT_TIMEFRAME = '15m';
const ENABLED_BY_DEFAULT = ['superTrend', 'halfTrend', 'adx'];

const defaultStrategy = () => ({
    tradeTimeframe: DEFAULT_TIMEFRAME,
    indicators: Object.fromEntries(INDICATORS.map((indicator) => [indicator.id, {
        enabled: ENABLED_BY_DEFAULT.includes(indicator.id),
        timeframe: DEFAULT_TIMEFRAME,
        ...Object.fromEntries(Object.entries(indicator.params).map(([name, rule]) => [name, rule.default]))
    }]))
});

const isMissing = (value) => value === undefined || value === null || value === '';

const readTimeframe = (label, typed, fallback) => {
    const timeframe = findTimeframe(isMissing(typed) ? fallback : typed);
    if (!timeframe) throw new Error(`${label} : choose a MetaTrader 5 time frame (for example 5m, 15m, 1h, 4h).`);
    return timeframe;
};

/* Checks the typed settings. A value that is missing is taken from `base`. Throws an Error with a readable message. */
const cleanStrategy = (typed = {}, base = defaultStrategy()) => {
    const tradeTimeframe = readTimeframe('Trade time frame', typed.tradeTimeframe, base.tradeTimeframe).id;

    const indicators = {};
    INDICATORS.forEach((indicator) => {
        const given = typed.indicators?.[indicator.id] || {};
        const saved = base.indicators[indicator.id];
        const timeframe = readTimeframe(`${indicator.title} time frame`, given.timeframe, saved.timeframe);

        const values = {
            enabled: given.enabled === undefined ? saved.enabled : (given.enabled === true || given.enabled === 'true'),
            timeframe: timeframe.id
        };
        Object.entries(indicator.params).forEach(([name, rule]) => {
            values[name] = readNumber({ ...rule, label: `${indicator.title} ${rule.label.toLowerCase()}`, value: given[name], fallback: saved[name] });
        });

        if (indicator.check) indicator.check(values);
        if (indicator.intradayOnly && timeframe.seconds >= 86400) {
            if (values.enabled) throw new Error(`${indicator.title} needs a time frame smaller than 1 day.`);
            values.timeframe = DEFAULT_TIMEFRAME;
        };
        indicators[indicator.id] = values;
    });

    return { tradeTimeframe, indicators };
};

const readStrategy = async (scope) => {
    try {
        return cleanStrategy(JSON.parse(await fs.readFile(FILES[scope], 'utf8')));
    } catch (error) {
        /* No file yet : the defaults. A damaged file must never silently change what is traded. */
        if (error.code === 'ENOENT') return defaultStrategy();
        throw new Error(`The ${scope} strategy file cannot be read : ${error.message}`);
    };
};

/* Writes to a temporary file first, so a reader never sees half a file. */
const writeStrategy = async (scope, strategy) => {
    await fs.writeFile(`${FILES[scope]}.tmp`, JSON.stringify(strategy, null, 2), 'utf8');
    await fs.rename(`${FILES[scope]}.tmp`, FILES[scope]);
    return strategy;
};

const saveStrategy = async (scope, typed) => writeStrategy(scope, cleanStrategy(typed, await readStrategy(scope)));

module.exports = { defaultStrategy, cleanStrategy, readStrategy, writeStrategy, saveStrategy };
