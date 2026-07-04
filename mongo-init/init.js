// Runs once on first container start (mounted into /docker-entrypoint-initdb.d/).
// Creates the application database so MONGO_URI in .env resolves cleanly.
db = db.getSiblingDB('HeniAI');
db.createCollection('users');
