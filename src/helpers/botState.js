/* The manual controls of the live bot, saved in src/Utils/JSON/botState.json.

     tradingEnabled      Trading ON / OFF. While OFF, no NEW trade is opened.
     newsMinutesBefore   no trade from this many minutes before a news event ...
     newsMinutesAfter    ... until this many minutes after it
     closeRequestId      changes every time "Close trade" is pressed (the EA closes its trade when it sees a new number)
     closedDirection     1 = a BUY was closed by hand, -1 = a SELL, 0 = nothing to wait for */
const fs = require('fs').promises;

const { BOT_STATE_FILE } = require('./paths');
const { readNumber } = require('./numberField');

const DEFAULT_STATE = { tradingEnabled: true, newsMinutesBefore: 15, newsMinutesAfter: 15, closeRequestId: 0, closedDirection: 0, changedAt: new Date(0).toISOString() };

let writeQueue = Promise.resolve();   /* Saves wait for each other, so two quick changes never overwrite each other. */

const readBotState = async () => {
    try {
        return { ...DEFAULT_STATE, ...JSON.parse(await fs.readFile(BOT_STATE_FILE, 'utf8')) };
    } catch (error) {
        if (error.code === 'ENOENT') return { ...DEFAULT_STATE };
        throw error;
    };
};

const changeBotState = (change) => {
    const result = writeQueue.then(async () => {
        const state = await readBotState();
        change(state);
        state.changedAt = new Date().toISOString();
        await fs.writeFile(`${BOT_STATE_FILE}.tmp`, JSON.stringify(state, null, 2), 'utf8');
        await fs.rename(`${BOT_STATE_FILE}.tmp`, BOT_STATE_FILE);
        return state;
    });
    writeQueue = result.catch(() => { });
    return result;
};

const setTradingEnabled = (enabled) => changeBotState((state) => { state.tradingEnabled = Boolean(enabled); });

/* "Close trade" was pressed : remember the direction so the same trend is not entered again. */
const requestClose = (direction) => changeBotState((state) => { state.closeRequestId = Date.now(); state.closedDirection = direction; });

const clearClosedDirection = () => changeBotState((state) => { state.closedDirection = 0; });

const saveNewsMinutes = (typed = {}) => changeBotState((state) => {
    state.newsMinutesBefore = readNumber({ label: 'News minutes before', value: typed.newsMinutesBefore, min: 0, max: 240, integer: true, fallback: state.newsMinutesBefore });
    state.newsMinutesAfter = readNumber({ label: 'News minutes after', value: typed.newsMinutesAfter, min: 0, max: 240, integer: true, fallback: state.newsMinutesAfter });
});

module.exports = { readBotState, setTradingEnabled, requestClose, clearClosedDirection, saveNewsMinutes };
