/* Helpers. */
const { environment } = require('../../config');

/* Catches the errors that no controller caught (for example a wrong file type in an upload) and answers in the same JSON format. */
const errorHandler = (error, req, res, next) => {
    const status = error.status || 400;
    const message = environment === 'PRODUCTION' && status >= 500 ? 'Please try again later.' : error.message || 'Something went wrong.';
    return res.status(status).json({ status, message });
};

module.exports = { errorHandler };
