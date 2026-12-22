/* Helpers. */
const { listDatasetTimeframes } = require('../helpers/timeframes');

module.exports = {
    /* GET /api/v1/trading/backTestDatasets : the CSV files (uploads/datasets) the user can test on.
       Each one is named by its time frame (XAU_15m_data.csv = "15 minutes"). */
    backTestDatasets: async (req, res) => {
        try {

            const datasets = (await listDatasetTimeframes()).map((timeframe) => ({
                file: timeframe.file,
                size_mb: timeframe.sizeMb,
                timeframe: Number.isFinite(timeframe.seconds)
                    ? { id: timeframe.id, label: timeframe.label, seconds: timeframe.seconds, unit: timeframe.unit }
                    : null
            }));

            return res.status(200).json({ status: 200, datasets });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in reading the datasets : ${error.message}` }) };
    }
};
