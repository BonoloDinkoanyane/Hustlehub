// removes MongoDB operator keys ($gt, $ne, $where, etc.) and dotted keys from
// req.body and req.params before they reach Mongoose queries or document writes
// req.query is excluded because this API doesn't build queries from
// query-string input

function sanitiseValue(value) {
  // sanitises each item when the input is an array
  if (Array.isArray(value)) {
    return value.map(sanitiseValue);
  }

  if (value && typeof value === 'object') {
    // drops operator keys ($gt, $ne...), dotted keys and __proto__
    const entries = Object.entries(value)
      .filter(([key]) => !key.startsWith('$') && !key.includes('.') && key !== '__proto__')
      .map(([key, val]) => [key, sanitiseValue(val)]);

    return Object.fromEntries(entries);
  }

  // returns primitive values unchanged
  return value;
}

function sanitiseInput(req, res, next) {
  // sanitises request body data before it reaches route handlers
  if (req.body) req.body = sanitiseValue(req.body);

  // sanitises route parameters using the same rules
  if (req.params) req.params = sanitiseValue(req.params);

  // continues onto the next middleware
  next();
}

module.exports = sanitiseInput;

/*
 * References
 * OWASP Foundation, n.d. Testing for NoSQL injection. [online] Available at:
 * <https://owasp.org/www-project-web-security-testing-guide/stable/4-Web_Application_Security_Testing/07-Input_Validation_Testing/05.6-Testing_for_NoSQL_Injection.html>
 * [Accessed 8 November 2026]
 */