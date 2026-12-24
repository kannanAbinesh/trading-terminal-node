/* Helpers. */
const { saveStrategy } = require('../strategy/config');

module.exports = {
    /* POST /api/v1/trading/liveStrategy { tradeTimeframe, indicators } : what live trading uses from the next candle on.
       The back test settings are not touched. */
    saveLiveStrategy: async (req, res) => {
        try {

            const strategy = await saveStrategy('live', req.body);
            return res.status(200).json({ status: 200, message: 'Saved. Live trading uses it from the next candle close.', strategy });

        } catch (error) { return res.status(400).json({ status: 400, message: error.message }) };
    }
};
