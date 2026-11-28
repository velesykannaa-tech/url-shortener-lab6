const express = require('express');
const healthRouter = require('./routes/health');

const app = express();

app.disable('x-powered-by');
app.use(healthRouter);

module.exports = app;
