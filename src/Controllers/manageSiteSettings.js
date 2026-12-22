/* Helpers. */
const { saveTypedSettings, toPublicSettings } = require('../helpers/siteSettings');

module.exports = {
    /* POST /api/v1/siteSettings/manageSiteSettings (developer only)
       Body : { siteSettingsData: { applicationName, tradingEnabled, newsMinutesBefore, newsMinutesAfter } }
       The live trading uses the new values from the next candle (the news minutes and Trading ON / OFF are read by the signal API and the EA). */
    manageSiteSettings: async (req, res) => {
        try {

            const { siteSettingsData } = req.body || {};
            if (!siteSettingsData || typeof siteSettingsData !== 'object') return res.status(400).json({ status: 400, message: 'Invalid request' });

            let settings;
            try { settings = await saveTypedSettings(siteSettingsData); } catch (error) { return res.status(400).json({ status: 400, message: error.message }); }

            return res.status(200).json({ status: 200, message: 'Site settings saved. The live trading uses them now.', siteSettings: toPublicSettings(settings) });

        } catch (error) { return res.status(400).json({ status: 400, message: `Something went wrong in managing the site settings : ${error.message}` }) };
    }
};
