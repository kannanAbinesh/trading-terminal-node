/* For the developer-only actions (Site Settings, Close trade, Trading ON / OFF) : only the developer login may use them.
   The server checks it, so a normal user cannot do it even by calling the API by hand. */
module.exports = {
    requireDeveloper: (req, res, next) => {
        if (req.user && req.user.role === 'developer') return next();
        return res.status(403).json({ status: 403, message: 'Only the developer login can do this.' });
    }
};
