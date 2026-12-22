/* Helpers. */
const { endSession } = require('../helpers/session');

module.exports = {
    /* GET /api/v1/auth/logout : ends the session (removes the cookies) and opens the login page. */
    logout: async (req, res) => {
        endSession(res);
        return res.redirect('/login');
    }
};
