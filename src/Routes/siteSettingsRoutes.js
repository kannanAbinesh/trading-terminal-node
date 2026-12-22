/* Plugins. */
const express = require('express');

/* Controllers. */
const { getSiteSettings } = require('../Controllers/getSiteSettings');
const { manageSiteSettings } = require('../Controllers/manageSiteSettings');
const { uploadSiteSettingsImages } = require('../Controllers/uploadSiteSettingsImages');
const { deleteSiteSettingsImage } = require('../Controllers/deleteSiteSettingsImage');

/* Helpers. */
const upload = require('../helpers/singleFileUpload');
const { requireDeveloper } = require('../MiddleWares/requireDeveloper');

/* Variables. */
let siteSettingsRoutes = express.Router();

/* Site settings routes (everybody can read them, only the developer can change them). */
siteSettingsRoutes.get('/getSiteSettings', getSiteSettings);
siteSettingsRoutes.post('/manageSiteSettings', requireDeveloper, manageSiteSettings);
siteSettingsRoutes.post('/uploadSiteSettingsImages', requireDeveloper, upload.single('file'), uploadSiteSettingsImages);
siteSettingsRoutes.delete('/deleteSiteSettingsImage', requireDeveloper, deleteSiteSettingsImage);

module.exports = siteSettingsRoutes;
