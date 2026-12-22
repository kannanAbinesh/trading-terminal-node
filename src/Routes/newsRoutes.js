/* Plugins. */
const express = require('express');

/* Controllers. */
const { getWeeklyNEWS } = require('../Controllers/getWeeklyNEWS');

/* Variables. */
let newsRoutes = express.Router();

/* News routes. */
newsRoutes.get('/weeklyNEWS', getWeeklyNEWS);

module.exports = newsRoutes;