/* Helpers. */
const { readSiteSettings } = require('../helpers/siteSettings');

module.exports = {
    /* GET /api/v1/trading/botControl : the manual controls (the EA reads it every few seconds, the Live Trade page reads it too).
       They are saved in the Site Settings file. */
    getBotControl: async (req, res) => {
        try {

            const { tradingEnabled, closeRequestId, closedDirection, changedAt } = await readSiteSettings();
            return res.status(200).json({ status: 200, tradingEnabled, closeRequestId, closedDirection, changedAt });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in reading the bot control : ${error.message}` }) };
    }
};
