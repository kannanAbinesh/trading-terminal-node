/* Helpers. */
const { readSiteSettings, toPublicSettings } = require('../helpers/siteSettings');

module.exports = {
    /* GET /api/v1/siteSettings/getSiteSettings : application name, logo, trading ON / OFF and the news minutes.
       Open to everybody (the login page shows the name and the logo). */
    getSiteSettings: async (req, res) => {
        try {

            return res.status(200).json({ status: 200, siteSettings: toPublicSettings(await readSiteSettings()) });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in reading the site settings : ${error.message}` }) };
    }
};
