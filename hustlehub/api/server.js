require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const cors = require('cors');
const fs = require('fs');
const https = require('https');
const path = require('path');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const errorHandler = require('./middleware/errorHandler');
const { globalLimiter } = require('./middleware/rateLimiter');
const gigRoutes = require('./routes/gigRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { logEvent } = require('./utils/logger');
const sanitiseInput = require('./middleware/sanitiseInput');


const app = express();

if (!process.env.MONGO_URI || process.env.MONGO_URI.includes('connection_string_here')) {
  throw new Error('MONGO_URI must be configured before starting the API');
}
if (!process.env.JWT_SECRET 
  || process.env.JWT_SECRET.length < 32 ) {
  throw new Error('JWT_SECRET must be at least 32 characters long');
}

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
}));

app.use(morgan('combined', {
  stream: {
    write(message) {
      logEvent('info', 'http.request', { message: message.trim() });
    },
  },
}));
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({
    limit: '10kb' // caps body size
}));

app.use(sanitiseInput);

app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', message: 'Server is healthy' });
});

// base limiter must be registered before the routes it protects
app.use('/api', globalLimiter);

app.use('/api/auth', authRoutes);

app.use('/api/gigs', gigRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/admin', adminRoutes);

//catches any request that does not match a defined route
// should be plced after all other routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
})

app.use(errorHandler);

const PORT = Number(process.env.PORT || 3000);
const keyPath = process.env.SSL_KEY_PATH && path.resolve(__dirname, process.env.SSL_KEY_PATH);
const certPath = process.env.SSL_CERT_PATH && path.resolve(__dirname, process.env.SSL_CERT_PATH);

function loadTlsOptions() {
  if (!keyPath || !certPath) return null;

  /* eslint-disable security/detect-non-literal-fs-filename --
     paths come from deployment env vars (SSL_KEY_PATH / SSL_CERT_PATH), never from user input */
  if (!fs.existsSync(keyPath) || !fs.existsSync(certPath)) return null;
  return { key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) };
  /* eslint-enable security/detect-non-literal-fs-filename */
}

const tlsOptions = loadTlsOptions();

if (process.env.NODE_ENV === 'production' && !tlsOptions) {
  throw new Error('Production requires valid SSL_KEY_PATH and SSL_CERT_PATH files');
}

const server = tlsOptions
  ? https.createServer(tlsOptions, app)
  : require('http').createServer(app);

async function startServer() {
  await connectDB();
  server.listen(PORT, () => {
    logEvent('info', 'server.started', {
      protocol: server instanceof https.Server ? 'HTTPS' : 'HTTP',
      port: PORT,
    });
  });
}

startServer().catch((err) => {
  logEvent('error', 'server.startup_failed', { message: err.message });
  process.exitCode = 1;
});


module.exports = app;