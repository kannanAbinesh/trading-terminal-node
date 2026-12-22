module.exports = {
    /* GET /api/v1/auth/me : the logged in user (shown in the top bar and used to build the side menu). */
    getLoggedInUser: async (req, res) => res.status(200).json({ status: 200, user: req.user })
};
