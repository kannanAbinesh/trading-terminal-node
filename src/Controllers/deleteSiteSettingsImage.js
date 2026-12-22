/* Plugins. */
const fs = require('fs');
const path = require('path');

/* Helpers. */
const { SITE_SETTINGS_IMAGES } = require('../helpers/paths');
const { readSiteSettings, setLogo, toPublicSettings } = require('../helpers/siteSettings');

module.exports = {
    /* DELETE /api/v1/siteSettings/deleteSiteSettingsImage (developer only) : removes the logo. */
    deleteSiteSettingsImage: async (req, res) => {
        try {

            const { logo } = await readSiteSettings();
            if (!logo) return res.status(400).json({ status: 400, message: 'There is no logo to remove.' });

            fs.rmSync(path.join(SITE_SETTINGS_IMAGES, path.basename(logo)), { force: true });

            const settings = await setLogo('');
            return res.status(200).json({ status: 200, message: 'Logo removed.', siteSettings: toPublicSettings(settings) });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in removing the logo : ${error.message}` }) };
    }
};
