/* Sends one HTML page of src/Utils/html. */
const path = require('path');

const { PAGES } = require('./paths');

const sendHtml = (res, fileName) => res.sendFile(path.join(PAGES, fileName), (error) => {
    if (error && !res.headersSent) res.status(404).json({ status: 404, message: 'Page not found.' });
});

module.exports = { sendHtml };
