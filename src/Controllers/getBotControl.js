/* Helpers. */
const { readBotState } = require('../helpers/botState');
const { readStrategy } = require('../strategy/config');
const { neededTimeframes } = require('../strategy/engine');
const { findTimeframe } = require('../strategy/timeframes');

module.exports = {
    /* GET /api/v1/trading/botControl : the EA reads it every few seconds (no login), the Live Trade page reads it too.
       tradeTimeframe / signalTimeframes tell the EA which candles to send. */
    getBotControl: async (req, res) => {
        try {

            const state = await readBotState();
            const strategy = await readStrategy('live');

            return res.status(200).json({
                status: 200,
                tradingEnabled: state.tradingEnabled,
                closeRequestId: state.closeRequestId,
                closedDirection: state.closedDirection,
                newsMinutesBefore: state.newsMinutesBefore,
                newsMinutesAfter: state.newsMinutesAfter,
                tradeTimeframe: findTimeframe(strategy.tradeTimeframe).mt5,
                signalTimeframes: neededTimeframes(strategy).map((id) => findTimeframe(id).mt5).join(','),
                changedAt: state.changedAt
            });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in reading the bot control : ${error.message}` }) };
    }
};
