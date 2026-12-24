/* Plugins. */
const express = require('express');

/* Controllers. */
const { liveStream } = require('../Controllers/liveStream');
const { saveBotSettings } = require('../Controllers/saveBotSettings');
const { liveTradeHistory } = require('../Controllers/liveTradeHistory');
const { dashboardStats } = require('../Controllers/dashboardStats');
const { startTrading } = require('../Controllers/startTrading');
const { stopTrading } = require('../Controllers/stopTrading');
const { closeTrade } = require('../Controllers/closeTrade');

/* Helpers. */
const { requireDeveloper } = require('../MiddleWares/requireDeveloper');

/* Variables. */
let liveTradeRoutes = express.Router();

/* Live trade routes (called by the browser, login needed). */
liveTradeRoutes.get('/liveStream', liveStream);
liveTradeRoutes.get('/liveTradeHistory', liveTradeHistory);
liveTradeRoutes.get('/dashboardStats', dashboardStats);
liveTradeRoutes.post('/botSettings', requireDeveloper, saveBotSettings);
liveTradeRoutes.post('/startTrading', requireDeveloper, startTrading);
liveTradeRoutes.post('/stopTrading', requireDeveloper, stopTrading);
liveTradeRoutes.post('/closeTrade', requireDeveloper, closeTrade);

module.exports = liveTradeRoutes;
