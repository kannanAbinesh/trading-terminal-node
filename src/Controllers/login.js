/* Helpers. */
const { findUser, startSession } = require('../helpers/session');

module.exports = {
    /* POST /api/v1/auth/login { email, password } : checks the user on the server and starts the session (a cookie that lasts until logout). */
    login: async (req, res) => {
        try {

            const { email, password } = req.body || {};
            if (!email || !password) return res.status(400).json({ status: 400, message: 'Please enter your email and password.' });

            const user = await findUser(email, password);
            if (!user) return res.status(400).json({ status: 400, message: 'Please enter valid credentials.' });

            startSession(res, user);
            return res.status(200).json({ status: 200, user });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in login : ${error.message}` }) };
    }
};
