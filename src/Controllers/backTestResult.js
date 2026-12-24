/* Helpers. */
const { isValidFolderName, isFinished, readRun } = require('../helpers/backTestRuns');

module.exports = {
    /* GET /api/v1/trading/backTestResult?name=<folder> : one saved back test with its trades and graphs. */
    backTestResult: async (req, res) => {
        try {

            const folder = req.query.name;
            if (!isValidFolderName(folder)) return res.status(400).json({ status: 400, message: 'Invalid back test name' });
            if (!(await isFinished(folder))) return res.status(404).json({ status: 404, message: 'Back test not found' });

            return res.status(200).json(await readRun(folder));

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in reading the back test : ${error.message}` }) };
    }
};
