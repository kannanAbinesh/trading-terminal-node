/* Helpers. */
const live = require('../helpers/liveStore');
const { saveStrategyValues: saveValues } = require('../helpers/strategyValues');
const { adaptToBase } = require('../helpers/strategy');
const { parseTimeframe } = require('../helpers/timeframes');

module.exports = {
    /* POST /api/v1/trading/strategyValues : saves the values edited in the Strategy Values page.
       Body : { superTrend: { period, multiplier, timeframe }, halfTrend: { amplitude, timeframe }, adx: { period, threshold, timeframe } }
       A time frame that cannot be used on the candles MT5 sends now (for example 5 minutes on 15 minute candles) is saved,
       but the live signal runs that indicator on the candles' own time frame, and the answer says so in `warnings`. */
    saveStrategyValues: async (req, res) => {
        try {

            const values = await saveValues(req.body);

            const store = live.getActiveStore();
            const liveTimeframe = store ? parseTimeframe(store.timeframe) : null;
            const warnings = liveTimeframe ? adaptToBase(values, liveTimeframe).warnings : [];

            return res.status(200).json({ status: 200, message: 'Strategy values saved. The live signal uses them from the next candle.', values, warnings });

        } catch (error) { return res.status(400).json({ status: 400, message: error.message }) };
    }
};
