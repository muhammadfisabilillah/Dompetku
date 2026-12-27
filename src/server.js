require('./env');
const app = require('./app');

// Azure App Service memberi PORT/WEBSITES_PORT sendiri; lokal default 8000.
const PORT = process.env.PORT || process.env.WEBSITES_PORT || 8000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server listening on 0.0.0.0:${PORT}`);
});