/* Plugins. */
const express = require('express');

/* Controllers. */
const { backTestDatasets } = require('../Controllers/backTestDatasets');
const { runBackTest } = require('../Controllers/runBackTest');
const { backTestHistory } = require('../Controllers/backTestHistory');
const { backTestResult } = require('../Controllers/backTestResult');

/* Variables. */
let backTestRoutes = express.Router();

/* Back test routes. */
backTestRoutes.get('/backTestDatasets', backTestDatasets);
backTestRoutes.post('/runBackTest', runBackTest);
backTestRoutes.get('/backTestHistory', backTestHistory);
backTestRoutes.get('/backTestResult', backTestResult);

module.exports = backTestRoutes;
