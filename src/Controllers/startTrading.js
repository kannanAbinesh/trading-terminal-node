/* Helpers. */
const { setTradingEnabled } = require('../helpers/siteSettings');

module.exports = {
    /* POST /api/v1/trading/startTrading (developer only) : trading is ON, new trades are allowed again. */
    startTrading: async (req, res) => {
        try {

            const { tradingEnabled, closeRequestId, closedDirection, changedAt } = await setTradingEnabled(true);
            return res.status(200).json({ status: 200, message: 'Trading is ON. New trades are allowed.', tradingEnabled, closeRequestId, closedDirection, changedAt });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in starting the trading : ${error.message}` }) };
    }
};
