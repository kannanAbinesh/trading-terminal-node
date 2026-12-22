/* Plugins. */
const express = require('express');

/* Controllers. */
const { getLoginPage } = require('../Controllers/getLoginPage');
const { getWrapper } = require('../Controllers/getWrapper');
const { getPage } = require('../Controllers/getPage');

/* Variables. */
let pageRoutes = express.Router();

/* Page routes. */
pageRoutes.get('/login', getLoginPage);
pageRoutes.get('/', getWrapper);
pageRoutes.get('/pages/:name', getPage);

module.exports = pageRoutes;
