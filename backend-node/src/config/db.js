const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not set in environment variables');
  }

  try {
    await mongoose.connect(uri);
    console.log('[mongo] connected:', mongoose.connection.name);
  } catch (err) {
    console.error('[mongo] connection failed:', err.message);
    process.exit(1);
  }
}

module.exports = connectDB;
