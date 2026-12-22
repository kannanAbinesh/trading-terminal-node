/* Every folder and file the server reads or writes.
   The browser files (pages, styles, scripts, JSON) live in src/Utils. Everything that grows while the bot runs
   (datasets, back tests, live data, news, the logo) lives in the /uploads folder. */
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
    SITE_SETTINGS_FILE: path.join(JSON_FOLDER, 'siteSettings.json'),
    STRATEGY_VALUES_FILE: path.join(JSON_FOLDER, 'strategyValues.json'),

    /* The folders in /uploads. */
    SITE_SETTINGS_IMAGES: path.join(UPLOADS, 'siteSettings'),
    DATASETS: path.join(UPLOADS, 'datasets'),
    BACK_TEST_RUNS: path.join(UPLOADS, 'backTesting'),
    LIVE_CANDLES: path.join(UPLOADS, 'liveData', 'candles'),
    LIVE_TICKS: path.join(UPLOADS, 'liveData', 'ticks'),
    LIVE_ACCOUNT_FILE: path.join(UPLOADS, 'liveData', 'account.json'),
    LIVE_TRADES_FILE: path.join(UPLOADS, 'liveTrades', 'live_trades.csv'),
    WEEKLY_NEWS: path.join(UPLOADS, 'weeklyNEWS')
};
