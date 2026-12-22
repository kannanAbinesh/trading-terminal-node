/* Helpers. */
const { setTradingEnabled } = require('../helpers/siteSettings');

module.exports = {
    /* POST /api/v1/trading/stopTrading (developer only) : trading is OFF. No NEW trade is opened; an open trade follows the trend rule (use Close trade to exit it). */
    stopTrading: async (req, res) => {
        try {

            const { tradingEnabled, closeRequestId, closedDirection, changedAt } = await setTradingEnabled(false);
            return res.status(200).json({ status: 200, message: 'Trading is OFF. No new trade will be opened.', tradingEnabled, closeRequestId, closedDirection, changedAt });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in stopping the trading : ${error.message}` }) };
    }
};
