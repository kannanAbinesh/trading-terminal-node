/* Helpers. */
const { sendHtml } = require('../helpers/sendHtml');

module.exports = {
    getLoginPage: async (req, res) => sendHtml(res, 'login.html')
};
