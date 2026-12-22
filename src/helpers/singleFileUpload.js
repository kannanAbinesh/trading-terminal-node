/* Receives one image (the logo of the Site Settings page) and saves it in uploads/siteSettings. */
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');

const { SITE_SETTINGS_IMAGES } = require('./paths');

const ALLOWED_TYPES = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp'
};

/* Multer storage configuration : a random file name, so an old logo is never served from the browser cache. */
const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        fs.mkdirSync(SITE_SETTINGS_IMAGES, { recursive: true });
        callback(null, SITE_SETTINGS_IMAGES);
    },
    filename: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        callback(null, crypto.randomBytes(16).toString('hex') + extension);
    }
});

/* Multer configuration. */
const upload = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const isAllowed = ALLOWED_TYPES[extension] === file.mimetype;

        if (isAllowed) return callback(null, true);
        return callback(new Error(`The logo must be an image (${Object.keys(ALLOWED_TYPES).join(', ')}).`));
    }
});

module.exports = upload;
