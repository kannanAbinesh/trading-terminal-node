/* Plugins. */
const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');

/* Helpers. */
const { port, environment, jwt_token } = require('./config');
const { verifyToken } = require('./src/MiddleWares/verifyToken');
const { errorHandler } = require('./src/MiddleWares/errorHandler');
const { UTILS, UPLOADS, SITE_SETTINGS_IMAGES } = require('./src/helpers/paths');
const authRoutes = require('./src/Routes/authRoutes');
const pageRoutes = require('./src/Routes/pageRoutes');
const siteSettingsRoutes = require('./src/Routes/siteSettingsRoutes');
const botRoutes = require('./src/Routes/botRoutes');
const liveTradeRoutes = require('./src/Routes/liveTradeRoutes');
const strategyValuesRoutes = require('./src/Routes/strategyValuesRoutes');
const backTestRoutes = require('./src/Routes/backTestRoutes');
const newsRoutes = require('./src/Routes/newsRoutes');

/* Variables. */
const app = express();
const swaggerDocument = YAML.load(path.join(__dirname, 'docs', 'api-docs.yaml'));
const PUBLIC_JSON_FILES = ['sideMenu.json', 'countriesDetails.json'];   /* The only JSON files of src/Utils/JSON the browser may read (the others hold passwords and settings). */

/* Middlewares. */
app.use(cors({ origin: '*', methods: ['POST', 'PUT', 'DELETE', 'GET'] }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(express.json({ limit: '50mb' }));
app.use(cookieParser(jwt_token));

/* Files of the pages (styles, scripts, chart library, side menu). The login page needs them before the user is logged in. */
app.use('/utils/style', express.static(path.join(UTILS, 'style')));
app.use('/utils/js', express.static(path.join(UTILS, 'js')));
app.use('/utils/thirdParty', express.static(path.join(UTILS, 'thirdParty')));
app.get('/utils/JSON/:fileName', (req, res) => {
    if (!PUBLIC_JSON_FILES.includes(req.params.fileName)) return res.status(404).json({ status: 404, message: 'File not found.' });
    return res.sendFile(path.join(UTILS, 'JSON', req.params.fileName));
});

/* The logo (shown on the login page too), then the other uploads (datasets, back tests, live CSV files : login needed). */
app.use('/uploads/siteSettings', express.static(SITE_SETTINGS_IMAGES));
app.use('/uploads', verifyToken, express.static(UPLOADS));
if (environment === 'DEVELOPMENT') app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));   /* API docs : http://localhost:3000/api-docs */

/* Routes middlewares. */
app.use('/api/v1/auth/', verifyToken, authRoutes);
app.use('/api/v1/siteSettings/', verifyToken, siteSettingsRoutes);
app.use('/api/v1/trading/', verifyToken, botRoutes);
app.use('/api/v1/trading/', verifyToken, liveTradeRoutes);
app.use('/api/v1/trading/', verifyToken, strategyValuesRoutes);
app.use('/api/v1/trading/', verifyToken, backTestRoutes);
app.use('/api/v1/trading/', verifyToken, newsRoutes);
app.use('', verifyToken, pageRoutes);
app.use(errorHandler);

/* Start the server. */
app.listen(port, () => {
    console.log(`*** The server is running on port ${port}. ***`);
    if (environment === 'DEVELOPMENT') console.log(`*** API docs : http://localhost:${port}/api-docs ***`);
});
