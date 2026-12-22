/* The site settings : one JSON file (src/Utils/JSON/siteSettings.json) that holds everything the developer controls.

     applicationName     the name shown in the side menu, the login page and the browser tab
     logo                the file name of the logo (saved in uploads/siteSettings)
     tradingEnabled      Trading ON / OFF. While OFF, no NEW trade is opened (an open trade follows the trend rule).
     newsMinutesBefore   no trade from this many minutes before a news event ...
     newsMinutesAfter    ... until this many minutes after it
     closeRequestId      changes every time "Close trade" is pressed (the EA closes its trade when it sees a new number)
     closedDirection     1 = a BUY was closed by hand, -1 = a SELL, 0 = nothing to wait for

   The live signal, the news rule, the EA (GET botControl) and the pages all read the values from here. */
const fs = require('fs').promises;

const { SITE_SETTINGS_FILE } = require('./paths');
const { readNumber } = require('./numberField');

const DEFAULT_SETTINGS = {
    applicationName: 'Trading Terminal',
    logo: '',
    tradingEnabled: true,
    newsMinutesBefore: 15,
    newsMinutesAfter: 15,
    closeRequestId: 0,
    closedDirection: 0,
    changedAt: new Date(0).toISOString()
};

let cachedSettings = null;    /* The settings in memory, so the file is read only when it changed. */
let cachedModifiedAt = 0;
let writeQueue = Promise.resolve();   /* Saves wait for each other, so two quick changes never overwrite each other. */

/* The saved settings (missing values use the defaults). */
const readSiteSettings = async () => {
    try {
        const { mtimeMs } = await fs.stat(SITE_SETTINGS_FILE);
        if (cachedSettings && cachedModifiedAt === mtimeMs) return { ...cachedSettings };

        const saved = JSON.parse(await fs.readFile(SITE_SETTINGS_FILE, 'utf8'));
        cachedSettings = { ...DEFAULT_SETTINGS, ...saved };
        cachedModifiedAt = mtimeMs;
    } catch (error) {
        if (!cachedSettings) cachedSettings = { ...DEFAULT_SETTINGS };
    };

    return { ...cachedSettings };
};

const writeSiteSettings = async (settings) => {
    settings.changedAt = new Date().toISOString();
    await fs.writeFile(SITE_SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8');

    cachedSettings = { ...settings };
    cachedModifiedAt = (await fs.stat(SITE_SETTINGS_FILE)).mtimeMs;
    return { ...settings };
};

/* Reads the settings, lets `change` edit them, saves them. One save at a time. */
const changeSiteSettings = (change) => {
    const result = writeQueue.then(async () => {
        const settings = await readSiteSettings();
        await change(settings);
        return writeSiteSettings(settings);
    });
    writeQueue = result.catch(() => { });
    return result;
};

/* Checks the values typed in the Site Settings page. A value that is not sent keeps its saved value.
   Throws an Error with a readable message when a value is not valid. */
const readTypedSettings = (typed = {}, saved) => {
    const applicationName = typed.applicationName === undefined ? saved.applicationName : String(typed.applicationName).trim();
    if (!applicationName || applicationName.length > 60) throw new Error('Application name is required (maximum 60 characters).');

    const tradingEnabled = typed.tradingEnabled === undefined ? saved.tradingEnabled : (typed.tradingEnabled === true || typed.tradingEnabled === 'true');

    return {
        applicationName,
        tradingEnabled,
        newsMinutesBefore: readNumber({ label: 'News minutes before', value: typed.newsMinutesBefore, min: 0, max: 240, integer: true, fallback: saved.newsMinutesBefore }),
        newsMinutesAfter: readNumber({ label: 'News minutes after', value: typed.newsMinutesAfter, min: 0, max: 240, integer: true, fallback: saved.newsMinutesAfter })
    };
};

/* Saves the values typed in the Site Settings page. */
const saveTypedSettings = (typed) => changeSiteSettings(async (settings) => {
    Object.assign(settings, readTypedSettings(typed, settings));
});

/* Trading ON / OFF. */
const setTradingEnabled = (enabled) => changeSiteSettings(async (settings) => {
    settings.tradingEnabled = Boolean(enabled);
});

/* "Close trade" was pressed : remember the direction so the same trend is not entered again. */
const requestClose = (direction) => changeSiteSettings(async (settings) => {
    settings.closeRequestId = Date.now();
    settings.closedDirection = direction;
});

const clearClosedDirection = () => changeSiteSettings(async (settings) => {
    settings.closedDirection = 0;
});

/* The logo file name (an empty text removes the logo). */
const setLogo = (fileName) => changeSiteSettings(async (settings) => {
    settings.logo = fileName;
});

/* What the browser needs to show the application name and logo. */
const toPublicSettings = (settings) => ({
    ...settings,
    logoUrl: settings.logo ? `/uploads/siteSettings/${settings.logo}` : ''
});

module.exports = {
    readSiteSettings, saveTypedSettings, setTradingEnabled, requestClose, clearClosedDirection, setLogo, toPublicSettings
};
