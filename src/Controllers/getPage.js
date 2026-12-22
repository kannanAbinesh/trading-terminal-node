/* Helpers. */
const { sendHtml } = require('../helpers/sendHtml');

/* Variables. */
const PAGE_NAMES = ['dashboard', 'live-trade', 'live-trade-history', 'strategy-values', 'back-testing', 'news', 'site-settings'];
const DEVELOPER_PAGES = ['site-settings'];   /* Pages that only the developer login can open. */

module.exports = {
    /* GET /pages/:name */
    getPage: async (req, res) => {
        const { name } = req.params;
        const isKnownPage = PAGE_NAMES.includes(name);
        const isAllowed = !DEVELOPER_PAGES.includes(name) || req.user?.role === 'developer';

        return sendHtml(res, isKnownPage && isAllowed ? `${name}.html` : 'page-not-found.html');
    }
};
