/* Helpers. */
const { sendHtml } = require('../helpers/sendHtml');
const { startSession } = require('../helpers/session');

module.exports = {
    /* GET / : the frame (side menu + top bar) that shows the pages.
       The login cookie is renewed on every visit, so a user who keeps using the application is never logged out (only the logout button ends it). */
    getWrapper: async (req, res) => {
        if (req.user) startSession(res, req.user);
        return sendHtml(res, 'wrapper.html');
    }
};
