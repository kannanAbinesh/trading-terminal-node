/* Plugins. */
const express = require('express');

/* Controllers. */
const { getStrategyValues } = require('../Controllers/getStrategyValues');
const { saveStrategyValues } = require('../Controllers/saveStrategyValues');
const { getTimeframes } = require('../Controllers/getTimeframes');

/* Variables. */
let strategyValuesRoutes = express.Router();

/* Strategy values routes. */
strategyValuesRoutes.get('/strategyValues', getStrategyValues);
strategyValuesRoutes.post('/strategyValues', saveStrategyValues);
strategyValuesRoutes.get('/timeframes', getTimeframes);

module.exports = strategyValuesRoutes;
