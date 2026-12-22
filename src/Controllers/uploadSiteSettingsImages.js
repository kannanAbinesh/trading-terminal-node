/* Plugins. */
const fs = require('fs');
const path = require('path');

/* Helpers. */
const { SITE_SETTINGS_IMAGES } = require('../helpers/paths');
const { readSiteSettings, setLogo, toPublicSettings } = require('../helpers/siteSettings');

module.exports = {
    /* POST /api/v1/siteSettings/uploadSiteSettingsImages (developer only, multipart form with the image in "file") : saves the logo. */
    uploadSiteSettingsImages: async (req, res) => {
        try {

            if (!req.file) return res.status(400).json({ status: 400, message: 'Please choose an image for the logo.' });

            /* The old logo is not needed any more. */
            const { logo: oldLogo } = await readSiteSettings();
            if (oldLogo) fs.rmSync(path.join(SITE_SETTINGS_IMAGES, path.basename(oldLogo)), { force: true });

            const settings = await setLogo(req.file.filename);
            return res.status(200).json({ status: 200, message: 'Logo saved.', siteSettings: toPublicSettings(settings) });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in saving the logo : ${error.message}` }) };
    }
};
