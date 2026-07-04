require('dotenv').config();

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health check — useful for confirming the container is alive before debugging auth
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'backend-node' });
});

app.use('/api/auth', authRoutes);
app.use('/api/crm', require('./routes/crm'));
app.use('/api/calendar', require('./routes/calendar'));
app.use('/api/finance', require('./routes/finance'));
app.use('/api/learning', require('./routes/learning'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/knowledge', require('./routes/knowledge'));

// Placeholder mounts for future modules — wire these up as you build them.
// Each should follow the same pattern as routes/auth.js: router file + requireAuth where needed.

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`[server] backend-node listening on port ${PORT}`);
  });
});
