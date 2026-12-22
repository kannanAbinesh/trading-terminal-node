/* Helpers. */
const live = require('../helpers/liveStore');
const { listDatasetTimeframes, parseTimeframe, canUseTimeframe } = require('../helpers/timeframes');

module.exports = {
    /* GET /api/v1/trading/timeframes : the time frames an indicator can run on, named like the CSV files in uploads/datasets
       (XAU_15m_data.csv = "15 minutes"). The pages fill their time frame lists from here, so every page shows the same names.
       `liveTimeframe` is the time frame MT5 is sending now (null when MT5 is not connected); `usableLive` tells if an indicator can run on it. */
    getTimeframes: async (req, res) => {
        try {

            const store = live.getActiveStore();
            const liveTimeframe = store ? parseTimeframe(store.timeframe) : null;

            const timeframes = (await listDatasetTimeframes()).filter((timeframe) => Number.isFinite(timeframe.seconds)).map((timeframe) => ({
                id: timeframe.id,
                label: timeframe.label,
                seconds: timeframe.seconds,
                unit: timeframe.unit,
                file: timeframe.file,
                usableLive: liveTimeframe ? canUseTimeframe(timeframe, liveTimeframe) : true
            }));

            return res.status(200).json({ status: 200, timeframes, liveTimeframe });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in reading the time frames : ${error.message}` }) };
    }
};
