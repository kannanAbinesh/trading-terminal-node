/* Plugins. */
require('dotenv').config({ quiet: true });

module.exports = {
    port: process.env.PORT || 3000,
    environment: process.env.ENVIRONMENT || 'DEVELOPMENT',

    /* Signs the login cookie, so nobody can create a valid login by hand. Change it in the .env file. */
    jwt_token: process.env.JWT_TOKEN || 'change-this-secret-in-the-env-file',

    /* Only the news of these currencies stops the bot. USD = United States news. Add more (for example 'EUR') to stop for them too.
       (The minutes before / after the news are set in the Site Settings page.) */
    newsCurrencies: ['USD']
};
