/* Checks the "New back test" form and turns it into the settings the engine needs.
   Throws an Error with a readable message when something is not valid (the page shows it in a toast).
   The strategy values are the back test's own (never the live ones). */
const INDICATORS = require('../indicators');
const { readNumber } = require('./numberField');
const { readStrategy, cleanStrategy } = require('../strategy/config');

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

/* The name becomes the folder name of the saved test. */
const readName = (body) => {
    const name = String(body.name || '').trim();
    if (!/^[A-Za-z0-9 _-]{1,60}$/.test(name)) throw new Error('Name is required (letters, numbers, space, - and _ only, max 60 characters)');
    return name;
};

const readDates = (body) => {
    const from = body.from ? String(body.from) : '';
    const to = body.to ? String(body.to) : '';

    if ((from && !DATE_FORMAT.test(from)) || (to && !DATE_FORMAT.test(to))) throw new Error('Dates must be in YYYY-MM-DD format');
    if (from && to && from > to) throw new Error('From date must be before the To date');
    return { from, to };
};

/* Account and cost settings. Empty = the default shown in the form. */
const readTradeSettings = (trade = {}) => ({
    initialBalance: readNumber({ label: 'Initial balance', value: trade.initialBalance, min: 100, max: 1e9, fallback: 10000 }),
    lots: readNumber({ label: 'Lot size', value: trade.lots, min: 0.01, max: 1000, fallback: 0.02 }),
    contractSize: readNumber({ label: 'Contract size', value: trade.contractSize, min: 1, max: 1e6, fallback: 100 }),
    spread: readNumber({ label: 'Spread', value: trade.spread, min: 0, max: 100, fallback: 0.3 }),
    commission: readNumber({ label: 'Commission per lot', value: trade.commission, min: 0, max: 1000, fallback: 0 }),
    stopLoss: readNumber({ label: 'Stop loss', value: trade.stopLoss, min: 0, max: 1e5, fallback: 0 }),
    takeProfit: readNumber({ label: 'Take profit', value: trade.takeProfit, min: 0, max: 1e5, fallback: 0 })
});

const readBackTestRequest = async (body = {}) => {
    const name = readName(body);
    const { from, to } = readDates(body);
    const strategy = cleanStrategy(body.strategy, await readStrategy('backTest'));

    const hasDirection = INDICATORS.some((indicator) => indicator.type === 'direction' && strategy.indicators[indicator.id].enabled);
    if (!hasDirection) throw new Error('Enable at least one indicator that gives a direction (ADX is only a filter).');

    return { name, from, to, strategy, trade: readTradeSettings(body.trade) };
};

module.exports = { readBackTestRequest };
