/* Plugins. */
const express = require('express');

/* Controllers. */
const { generateSignal } = require('../Controllers/generateSignal');
const { newsStatus } = require('../Controllers/newsStatus');
const { getBotControl } = require('../Controllers/getBotControl');
const { collectWeeklyNEWS } = require('../Controllers/collectWeeklyNEWS');
const { receiveLiveCandles } = require('../Controllers/receiveLiveCandles');
const { receiveLiveTrades } = require('../Controllers/receiveLiveTrades');

/* Variables. */
let botRoutes = express.Router();

/* Called by the MT5 EA (no login cookie : these paths are in the open list of verifyToken). */
botRoutes.post('/generateSignal', generateSignal);
botRoutes.get('/newsStatus', newsStatus);
botRoutes.get('/botControl', getBotControl);
botRoutes.post('/collectWeeklyNEWS', collectWeeklyNEWS);
botRoutes.post('/liveCandles', receiveLiveCandles);
botRoutes.post('/liveTrades', receiveLiveTrades);

module.exports = botRoutes;
