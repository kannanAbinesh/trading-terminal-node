/* Plugins. */
const express = require('express');

/* Controllers. */
const { strategyOptions } = require('../Controllers/strategyOptions');
const { saveLiveStrategy } = require('../Controllers/saveLiveStrategy');
const { liveIndicators } = require('../Controllers/liveIndicators');

/* Variables. */
let strategyRoutes = express.Router();

/* Strategy routes (called by the browser, login needed). */
strategyRoutes.get('/strategyOptions', strategyOptions);
strategyRoutes.post('/liveStrategy', saveLiveStrategy);
strategyRoutes.post('/liveIndicators', liveIndicators);

module.exports = strategyRoutes;
