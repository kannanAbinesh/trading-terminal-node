/* Helpers. */
const { getSessionUser } = require('../helpers/session');

/* Open to everybody : the login, the branding (name and logo) and the paths MT5 calls (the EA has no login). */
const OPEN_PATHS = [
    '/login',
    '/api/v1/auth/login',
    '/api/v1/siteSettings/getSiteSettings',
    '/api/v1/trading/collectWeeklyNEWS',
    '/api/v1/trading/generateSignal',
    '/api/v1/trading/newsStatus',
    '/api/v1/trading/botControl',
    '/api/v1/trading/liveCandles',
    '/api/v1/trading/liveTrades'
];

module.exports = {
    verifyToken: (req, res, next) => {
        const fullPath = (req.originalUrl || '').split('?')[0].replace(/\/+$/, '');
        if (OPEN_PATHS.includes(fullPath)) return next();

        const user = getSessionUser(req);
        if (user) { req.user = user; return next(); };

        /* An API call gets a JSON 401 (the page shows it in a toast); a page goes to the login. */
        if (fullPath.startsWith('/api/')) return res.status(401).json({ status: 401, message: 'Please log in again.' });
        return res.redirect('/login');
    }
};
