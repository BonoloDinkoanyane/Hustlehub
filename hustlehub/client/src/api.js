// stores the JWT in memory only; it is cleared on page refresh
// OWASP advises against localStorage for session tokens due to XSS risks
let token = null;
let onUnauthorized = null;

// stores or clears the JWT after login/logout
export function setToken(value) {
  token = value;
}

// registers a callback to handle expired or invalid sessions
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// custom error class that includes the HTTP status codes
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// reusable API function
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};

  // specifies JSON content type when sending a request body.
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  // attaches the JWT to authenticated requests
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;

  try {
    // sends the request through the Vite proxy to the express backend
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // handles network errors or an unreachable server
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  let data = null;

  try {
    // parses the JSON response from the backend
    data = await res.json();
  } catch {
    // ignores empty or non-JSON responses
  }

  if (!res.ok) {
    // triggers the session handler if an authenticated request returns 401
    // failed login attempts are ignored when no token is stored
    if (res.status === 401 && token && onUnauthorized) onUnauthorized();

    // extracts validation errors, or uses the backend's error message
    const message = data?.errors?.join('. ') || data?.message || 'Something went wrong. Please try again.';

    // throws an error containing the message and HTTP status.
    throw new ApiError(message, res.status);
  }

  return data;
}

/*
 * References
 * OWASP Cheat Sheet Series Team, n.d. HTML5 security cheat sheet. [online] Available at:
 * https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html
 * [Accessed 11 October 2026]
 */