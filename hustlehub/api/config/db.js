const mongoose = require('mongoose');

// sanitizeFilter wraps objects found in query filters in $eq, which blocks query
// selector injection, Mongoose (n.d.b)
// its set when this file loads, so it applies to every query
mongoose.set('sanitizeFilter', true);

async function connectDB() {
  try {
    // serverSelectionTimeoutMS defaults to 30 seconds; 5 seconds gives faster
    // feedback when the database is unreachable Mongoose (n.d.a)
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
}

module.exports = connectDB;

/*
 * References
 * Mongoose, n.d.a. Connections. [online] Available at:
 * https://mongoosejs.com/docs/connections 
 * [Accessed 9 October 2026]
 *
 * Mongoose, n.d.b. Migrating from 5.x to 6.x. [online] Available at:
 * https://mongoosejs.com/docs/migrating_to_6.html#sanitizefilter-and-trusted 
 * [Accessed 9 October 2026]
 */