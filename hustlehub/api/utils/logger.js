// one JSON line per event to stdout, plus an optional fire-and-forget
// forward to an external collector when LOG_COLLECTOR_URL is set.

function writeToCollector(entry) {
  // skips external logging if no collector URL is configured
  const collectorUrl = process.env.LOG_COLLECTOR_URL;
  if (!collectorUrl) return;

  // sends the log entry to the external collector
  fetch(collectorUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // adds authentication if a collector token is configured
      ...(process.env.LOG_COLLECTOR_TOKEN
        ? { Authorization: `Bearer ${process.env.LOG_COLLECTOR_TOKEN}` }
        : {}),
    },
    body: JSON.stringify(entry),
  }).catch((error) => {
    // logs collector failures locally without interrupting the application
    console.error(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'error',
      event: 'logging.collector_failed',
      message: error.message,
    }));
  });
}

function logEvent(level, event, meta = {}) {
  // builds a structured log entry with a timestamp and service name
  const entry = {
    timestamp: new Date().toISOString(),
    service: 'hustlehub-api',
    level,
    event,
    message: meta.message || event,
    ...meta,
  };

  // outputs the log locally using the appropriate console method
  console[level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log'](JSON.stringify(entry));

  // forwards the same log entry to the external collector
  writeToCollector(entry);
}

module.exports = {
  logEvent,
  // methods for logging different severity levels
  info: (event, meta) => logEvent('info', event, meta),
  warn: (event, meta) => logEvent('warn', event, meta),
  error: (event, meta) => logEvent('error', event, meta),
};

/*
 * References
 * OWASP Foundation, 2021. A09:2021 - Security logging and monitoring failures. [online]
 * Available at: <https://owasp.org/Top10/2021/A09_2021-Security_Logging_and_Monitoring_Failures/index.html>
 * [Accessed 8 November 2026]
 * 
 * Betterstack, n.d. JavaScript quick start guide. [online]
 * Available at: <https://betterstack.com/docs/logs/javascript/install/?source=2828026>
 * [Accessed 8 November 2026]
 */