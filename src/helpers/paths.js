/* Every folder and file the server reads or writes.
   The browser files (pages, styles, scripts, JSON) live in src/Utils. Everything that grows while the bot runs
   (datasets, back tests, live data, news) lives in the /uploads folder. */
const path = require('path');

const UPLOADS = path.join(__dirname, '..', '..', 'uploads');
const UTILS = path.join(__dirname, '..', 'Utils');
const JSON_FOLDER = path.join(UTILS, 'JSON');

module.exports = {
    UPLOADS,
    UTILS,
    PAGES: path.join(UTILS, 'html'),
    JSON_FOLDER,

    /* The JSON files in src/Utils/JSON. */
    USER_DETAILS_FILE: path.join(JSON_FOLDER, 'userDetails.json'),
    LIVE_STRATEGY_FILE: path.join(JSON_FOLDER, 'liveStrategy.json'),
    BACK_TEST_STRATEGY_FILE: path.join(JSON_FOLDER, 'backTestStrategy.json'),
    BOT_STATE_FILE: path.join(JSON_FOLDER, 'botState.json'),

    /* The folders in /uploads. */
    DATASETS: path.join(UPLOADS, 'datasets'),
    BACK_TEST_RUNS: path.join(UPLOADS, 'backTesting'),
    LIVE_CANDLES: path.join(UPLOADS, 'liveData', 'candles'),
    LIVE_TICKS: path.join(UPLOADS, 'liveData', 'ticks'),
    LIVE_ACCOUNT_FILE: path.join(UPLOADS, 'liveData', 'account.json'),
    LIVE_TRADES_FILE: path.join(UPLOADS, 'liveTrades', 'live_trades.csv'),
    WEEKLY_NEWS: path.join(UPLOADS, 'weeklyNEWS')
};
