/* Helpers. */
const INDICATORS = require('../indicators');
const { ALL_TIMEFRAMES } = require('../strategy/timeframes');
const { readStrategy } = require('../strategy/config');
const { datasetSources } = require('../helpers/backTestSeries');

module.exports = {
    /* GET /api/v1/trading/strategyOptions?scope=live|backTest : everything the strategy form needs
       (the indicators and their fields, the time frames and the saved settings of that scope). */
    strategyOptions: async (req, res) => {
        try {

            const scope = req.query.scope === 'backTest' ? 'backTest' : 'live';
            let timeframes = ALL_TIMEFRAMES;

            /* A back test can only use the time frames that can be made from the CSV files. */
            if (scope === 'backTest') {
                const sourceOf = await datasetSources();
                timeframes = ALL_TIMEFRAMES.filter((timeframe) => sourceOf(timeframe));
            };

            return res.status(200).json({
                status: 200,
                indicators: INDICATORS.map(({ id, title, type, help, params, intradayOnly }) => ({ id, title, type, help, params, intradayOnly: Boolean(intradayOnly) })),
                timeframes: timeframes.map(({ id, label, seconds }) => ({ id, label, seconds })),
                strategy: await readStrategy(scope)
            });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in reading the strategy : ${error.message}` }) };
    }
};
