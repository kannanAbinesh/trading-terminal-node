/* Helpers. */
const { saveNewsMinutes } = require('../helpers/botState');

module.exports = {
    /* POST /api/v1/trading/botSettings (developer only) : the news minutes before / after. */
    saveBotSettings: async (req, res) => {
        try {

            const { newsMinutesBefore, newsMinutesAfter } = await saveNewsMinutes(req.body);
            return res.status(200).json({ status: 200, message: 'News minutes saved.', newsMinutesBefore, newsMinutesAfter });

        } catch (error) { return res.status(400).json({ status: 400, message: error.message }) };
    }
};
