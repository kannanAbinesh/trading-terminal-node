/* Plugins. */
const express = require('express');

/* Controllers. */
const { getLoggedInUser } = require('../Controllers/getLoggedInUser');
const { login } = require('../Controllers/login');
const { logout } = require('../Controllers/logout');

/* Variables. */
let authRoutes = express.Router();

/* Auth routes. */
authRoutes.post('/login', login);
authRoutes.get('/logout', logout);
authRoutes.get('/me', getLoggedInUser);

module.exports = authRoutes;
