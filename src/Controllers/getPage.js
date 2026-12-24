/* Helpers. */
const { sendHtml } = require('../helpers/sendHtml');

/* Variables. */
const PAGE_NAMES = ['dashboard', 'live-trade', 'live-trade-history', 'back-testing', 'news'];

module.exports = {
    /* GET /pages/:name */
    getPage: async (req, res) => {
        const { name } = req.params;
        return sendHtml(res, PAGE_NAMES.includes(name) ? `${name}.html` : 'page-not-found.html');
    }
};
