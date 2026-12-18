# HustleHub
 
## 1. System Overview
 
HustleHub is a freelance marketplace that connects clients who need
services with freelancers who offer them. The system includes a React
frontend, an Express/Node.js API, and MongoDB for storing data.

Users can register and log in, create and browse gigs, make bookings,
and view simulated transactions. The platform has three user roles:
client, freelancer, and administrator.

## 2. Intended Users
 
The platform is designed for three user roles:
 
- **Client**: browses and books services offered by freelancers.
- **Freelancer**: advertises services and manages bookings/income.
- **Admin**: manages the platform and its users. Admin accounts are **not** self-assignable through public registration.

## 3. Application Features

### Client features

- Register as a client and log in securely.
- Browse all available freelancer gigs.
- Book a gig belonging to another user.
- View personal confirmed bookings and transactions.

### Freelancer features

- Register as a freelancer and log in securely.
- Create, edit, list, and delete owned gigs.
- View bookings received for owned gigs.
- View transaction history and total income.

### Administrator features

- Sign in using an administrator account created by the seed script.
- View all registered users and their roles.
- View all bookings and transactions.
- Delete gigs when platform administration requires it.

Bookings are confirmed immediately and create a simulated transaction using the
price stored on the gig. No external payment provider is connected.

## 4. System Architecture
 
<img width="1440" height="900" alt="Screenshot 2026-09-07 at 18 55 26" src="https://github.com/user-attachments/assets/0382f53d-5774-4858-bc13-b733247f896b" />
 
 
**Request flow for a typical protected request:**
 
```
Client → HTTPS (TLS) → Helmet → CORS → JSON body parser (size-capped)
       → Morgan (logging) → Route matching
       → [Protected routes only] JWT verification middleware
       → Controller logic → Response
       → Centralised error handler (on any failure, at any stage)
```

## 5. Project Structure
 
This project is organised as a monorepo:
 
```
hustlehub/
├── api/                # backend 
│   ├── certs/          # self-signed SSL certificate (not committed)
│   ├── config/         
│   ├── controllers/    # Business logic 
│   ├── middleware/     # authMiddleware.js (JWT verification), errorHandler.js
│   ├── models/         # schemas
│   ├── routes/         # Authentication and marketplace endpoints
│   ├── server.js       # Application entry point
│   ├── .env.example    # 
│   └── package.json
├── client/             # React frontend and component tests
├── postman/            # Exported Postman collection and environment
└── docs/               # Newman test evidence
```

## 6. Security Measures
 
### 6.1 Password Security
 
Passwords are hashed using **bcrypt** with 12 salt rounds before being stored. Plain-text passwords are never persisted or logged at any point.
 
Bcrypt was chosen over faster general-purpose hash functions (e.g. SHA-256) because it is slow; it is a deliberately computationally expensive, adaptive hashing algorithm designed to resist brute-force and rainbow-table attacks, and each hash includes a unique per-password salt automatically, preventing identical passwords from producing identical hashes (OWASP Foundation, n.d.-a). A salt round value of 12 balances resistance to brute-forcing against acceptable login latency for this application's scale.
 
### 6.2 Authentication and Authorization 
 
On successful login, the API issues a **JSON Web Token** (Jones, Bradley and Sakimura, 2015) signed with a secret key stored in an environment variable (`JWT_SECRET`), never hardcoded or committed to version control. The token payload contains the user's `id`, `email`, and expires after a set duration (`JWT_EXPIRES_IN`).
 
An access-control decision was made not to allow the admin role to be self-assigned during public registration. Registration only accepts `client` or `freelancer`; allowing this role selection at signup would constitute a privilege escalation vulnerability, since any anonymous user could grant themselves administrative access. Administrator accounts are intended to be created separately (seeded directly, or promoted by an existing administrator), consistent with the principle of least privilege (OWASP Foundation, n.d.-b).
 
(`authMiddleware.js`) verifies the JWT's signature and expiry on every protected request before any controller logic executes. `GET /api/auth/me` returns the authenticated user's own profile using only the identity encoded in their token; never a client-supplied ID, which prevents a vulnerability known as Insecure Direct Object Reference (IDOR), where sequential or guessable identifiers in a URL allow one user to access another user's data (OWASP Foundation, 2021a). For the same reason, user IDs are generated using `crypto.randomUUID()` rather than sequential integers.
 
### 6.3 Transport Security (HTTPS)
 
The API is served exclusively over HTTPS using a locally generated, self-signed TLS certificate. Plain HTTP is not available on any route.
 
HTTPS is essential because login and registration requests transmit credentials; without transport encryption, both would be sent as plain text and readable by anyone able to intercept network traffic such as on a shared or public network. Browsers display a "connection is not private" warning when accessing this API locally because the certificate is self-signed rather than issued by a certificate authority the operating system already trusts. A production deployment would instead use a certificate issued by a trusted CA.
 
### 6.4 Input Validation and Sanitisation
 
All request bodies are validated using `express-validator` before reaching any controller logic. Registration and login both reject requests with missing fields, malformed email addresses, or passwords failing minimum complexity requirements (minimum 8 characters, containing at least one number and one uppercase letter).
 
Additionally, validation also defends against NoSQL-injection-style payloads such as submitting `{"$gt": ""}` instead of a string for `email`, since `isEmail()` requires a string value and rejects objects outright, and thus the malicious payload is never evaluated by any downstream logic.
 
Login failure messages are intentioanlly generic and identical whether the email does not exist or the password is incorrect (`"Invalid email or password."`). Returning different messages for each case would allow an attacker to enumerate which email addresses are registered on the platform (OWASP Foundation, n.d.-c).
 
### 6.5 Authorization, data integrity, and error handling
 
A single centralised error-handling middleware (`errorHandler.js`) catches every error in the application. It returns a consistent response shape (`{ success: false, message: "..." }`) and status code, and never exposes stack traces, file paths, internal configuration values, or raw exception messages to the client on unexpected (5XX) errors, these are logged server-side only.
 
Requests to undefined routes return a consistent JSON 404 response rather than Express's default HTML error page.
 
### 6.6 Additional Hardening
 
- **Request body size limiting** (`express.json({ limit: '10kb' })`): mitigates a basic denial-of-service vector where an attacker sends an excessively large payload to consume server memory.
- **Helmet**: sets a range of security-related HTTP headers, enabling basic XSS protections as a baseline defense measure.
- **CORS allow-list:** only configured frontend origins are accepted.
- **Rate limiting:** global, authentication, booking, and write-operation
  limiters reduce brute-force and request-spam risks.
- **Ownership checks:** freelancers can modify only their own gigs, while
  client, freelancer, and transaction queries are scoped to the verified user.
- **In-memory token storage:** the frontend does not persist JWTs in
  `localStorage`; refreshing the browser ends the session.
- **Database protection:** Mongoose `sanitizeFilter` is enabled and the
  booking model prevents duplicate bookings for the same client and gig.

## 7. API Endpoints
 
| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| GET | `/api/health` | No | Basic health check |
| POST | `/api/auth/register` | No | Registers a new user |
| POST | `/api/auth/login` | No | Authenticate and receive a JWT |
| GET | `/api/auth/me` | Yes (Bearer JWT) | Returns the authenticated user's profile |

### Expanded marketplace endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/gigs` | Authenticated | Lists all gigs |
| GET | `/api/gigs/mine` | Freelancer | Lists the freelancer's own gigs |
| GET | `/api/gigs/:id` | Authenticated | Returns one gig |
| POST | `/api/gigs` | Freelancer | Creates a gig |
| PUT | `/api/gigs/:id` | Gig owner | Updates an owned gig |
| DELETE | `/api/gigs/:id` | Gig owner or admin | Deletes a gig |
| POST | `/api/bookings` | Client | Books a gig and creates a transaction |
| GET | `/api/bookings` | Client, freelancer, or admin | Lists role-scoped bookings |
| GET | `/api/transactions` | Client, freelancer, or admin | Lists role-scoped transactions |
| GET | `/api/transactions/income` | Freelancer | Returns income, booking count, and tax estimate |
| GET | `/api/admin/users` | Admin | Lists registered users |

Protected requests use `Authorization: Bearer ACCESS_TOKEN`. Public
registration accepts only `client` and `freelancer`; administrators are
created with `pnpm seed:admin`.

## 8. Tax and Income Dashboard

The Income view gives freelancers a breakdown of their total earnings,
estimated tax, and income after tax. The estimate uses the SARS 2027
individual tax brackets and primary rebate (South African Revenue
Service, 2026).

The calculation is handled in `utils/taxCalculator.js`. This function
does not depend on a particular framework, which makes it easier to test
separately against the published tax brackets. The calculation only uses
the primary rebate for people under 65. The application does not
currently collect a user's date of birth, so it cannot calculate the
additional rebates that may apply to older users. This is a limitation
of the current implementation.

## 9. Logging

HustleHub records important application and security events as
structured JSON. These include successful and failed logins, account
lockouts, registrations, bookings, transactions, gig changes,
access-control denials, rate-limit events, and server errors.

The logs are written to the console and can also be sent to Better Stack
Telemetry through `utils/logger.js`. This supports OWASP's guidance that
events such as successful and failed logins should be recorded with
enough information to help identify suspicious activity (OWASP
Foundation, 2021e).

Logs are only forwarded to Better Stack when `LOG_COLLECTOR_URL` and
`LOG_COLLECTOR_TOKEN` are configured. The application still writes logs
to standard output when these values are not set, so it does not depend
on the external logging service being available. If forwarding fails,
the failure is logged locally rather than being silently ignored.

## 10. CI/CD Pipeline

GitHub Actions runs when code is pushed or a pull request is opened. The
workflow has three jobs:
- `frontend`: installs dependencies, runs linting and tests, and
  builds the frontend.
- `backend`: installs dependencies, runs linting, and checks
  dependencies for known vulnerabilities.
- `docker-stack`: builds and runs the full Docker Compose stack, then
  creates an admin account inside the running container.

ESLint runs with `--max-warnings=0` in the CI workflow. This means the
build fails if there are any lint warnings, rather than only failing for
syntax errors. The workflow also runs pnpm audit `--audit-level=high` as
an additional automated dependency security check.

## 11. Containerisation (Docker)

The API and frontend are both containerised and run through Docker
Compose using `hustlehub/docker-compose.yml`. The stack contains
MongoDB, the API, and the client. MongoDB is only available on the
internal Docker network and does not publish a port to the host. The API
is accessed through the client's nginx service rather than being exposed
directly. The client is served on port 8080.

The services use health checks and
depends_on: condition: service_healthy to control their startup order.
This means the API waits for MongoDB to be ready instead of relying on a
fixed delay.

To run the full stack:

\`\`\`bash
cd hustlehub
cp .env.example .env   # fill in JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
docker compose up --build -d
docker compose exec -T api node scripts/seedAdmin.js
\`\`\`

After the containers start, the client is available at
`http://localhost:8080`. Inside the Docker network, the API connects to
MongoDB using `mongodb://mongo:27017/hustlehub`. This is different from
the MongoDB Atlas connection string used when running `pnpm dev` locally
because Docker Compose starts its own MongoDB container instead of
connecting to Atlas.

## 12. Additional Security Features

Two additional security features were included beyond the minimum
requirements.

**Per-account login lockout** (`utils/loginAttemptTracker.js`): after five
failed login attempts on one account, that account is locked for 15 minutes
regardless of source IP. 

This provides another layer of protection alongside IP-based rate
limiting. An attacker might avoid an IP limit by changing or rotating IP
addresses, but the account-based lockout still applies to the targeted
account.

**NoSQL operator injection sanitisation** (`middleware/sanitiseInput.js`):
strips MongoDB operator keys (`$gt`, `$ne`, `$where`, etc.) and dotted keys
from `req.body` and `req.params` before they can reach a Mongoose query
(OWASP Foundation, n.d.-d). 

The `express-validator` `isEmail()` check already blocks a basic version
of this attack on the login endpoint. However, the sanitisation
middleware provides another layer of protection for other fields and
endpoints. `req.query` is deliberately not changed because this API does
not build database queries from query-string input.

## 13. Security Review

This section summarises how the application addresses several common
security risks.

### Injection (OWASP A03:2021)

- `middleware/sanitiseInput.js` strips MongoDB operator keys and dotted keys
  from `req.body` and `req.params` before they can reach a query or write
  (OWASP Foundation, 2021b; OWASP Foundation, n.d.-d).
- `express-validator` validates all mutating routes before a controller
  runs.
- Covered by an automated test: the Postman collection asserts that a
  `<script>` tag submitted as a gig title is rejected with a 400, not
  stored.

### Cross-Site Scripting (OWASP A03:2021)

- React escapes all rendered text by default; the client contains no use of
  `dangerouslySetInnerHTML` anywhere.
- Helmet's Content-Security-Policy restricts which sources scripts and
  styles can load from, limiting the impact of anything that did get
  through.
- Server-side validation means stored XSS cannot rely on the client alone
  having rejected malicious input.

### Authentication Weaknesses (OWASP A07:2021)

- Passwords are hashed with bcrypt; plaintext is never stored or logged
  (OWASP Foundation, n.d.-a).
- JWTs are signed, carry the user's id and role, expire, and are verified on
  every protected route (Jones, Bradley and Sakimura, 2015).
- Login and "no such user" failures return an identical message, preventing
  user enumeration (OWASP Foundation, n.d.-c).
- IP-based rate limiting throttles brute-force attempts from a single
  source; per-account lockout (section 15) protects the same account against
  a distributed attacker rotating IPs (OWASP Foundation, 2021d).

### Broken Access Control (OWASP A01:2021)

- `requireRole` middleware enforces role-based access on every protected
  route and logs every denial (OWASP Foundation, 2021a).
- Ownership checks compare the resource's owner against the identity decoded
  from the verified JWT, never anything the client supplies.
- Admin accounts can only be created by `scripts/seedAdmin.js`, run directly
  on the server; no API route can ever mint an admin, consistent with least
  privilege (OWASP Foundation, n.d.-b).
- `select('-passwordHash')` on every user query guarantees the password hash
  can never be serialised out, even to an authorised admin.

### Security Misconfiguration (OWASP A05:2021)

- Helmet sets standard security headers on every response (OWASP
  Foundation, 2021c).
- The centralised error handler strips stack traces, file paths, and
  configuration values from every error response.
- `.env` and the TLS certificates are gitignored and were never committed,
  checked directly against the repository's commit history.

### Security Logging and Monitoring Failures (OWASP A09:2021)

- Structured JSON logging across every
  authentication, access-control, and error event, locally and to a cloud
  platform (OWASP Foundation, 2021e).

## 14. Setup and Installation
 
```bash
# From the repository root, navigate to the backend
cd api
 
# Install dependencies
pnpm i
 
# Copy environment template and fill in real values
cp .env.example .env
 
# Generate a local self-signed SSL certificate
openssl req -x509 -newkey rsa:2048 -keyout certs/server.key -out certs/server.cert -days 365 -nodes -subj "/CN=localhost"
 
# Generate a JWT secret and paste it into .env
openssl rand -hex 32
 
# Run the development server
pnpm dev
```
 
Configure `api/.env` 

### Create an administrator

Add `ADMIN_EMAIL` and `ADMIN_PASSWORD` to `api/.env`, then run this command
from `api/`:

```bash
pnpm seed:admin
```

The seed script hashes the password and creates an administrator directly in
MongoDB. Public registration cannot create an admin account.
 
### Run the frontend

In a second terminal from the repository root:

```bash
cd client
pnpm i
pnpm dev
```

```bash
pnpm build
pnpm preview
```

## 15. Testing
 
### Frontend tests

The client uses Vitest, jsdom, and React Testing Library to test authentication,
role-based navigation, API handling, and gig interactions:

```bash
cd client
pnpm test
pnpm lint
```

### API integration tests

Start MongoDB and the API, seed an admin account, and run the exported Newman
collection:

```bash
cd api
ADMIN_EMAIL=admin@example.com \
ADMIN_PASSWORD='strong-password1' \
pnpm test:api
```

API testing covers successful and invalid authentication, JWT failures, role
restrictions, ownership checks, gig lifecycle operations, duplicate bookings,
transaction creation, NoSQL-injection-style payloads, oversized requests, and
consistent 404/error responses.

### Manual end-to-end test

1. Start MongoDB and the API, then verify `GET /api/health`.
2. Register a freelancer and create a gig.
3. Register a client and confirm the gig is visible.
4. Book the gig and verify the booking and transaction.
5. Log in as the freelancer and verify the received booking and income.
6. Seed and log in as admin; verify users and administrative gig deletion.
7. Attempt a restricted action with the wrong role and verify `403`.
8. Refresh the browser and verify that the in-memory session is cleared.

## References

Better Stack, n.d. Ingesting logs. [online] 
Available at: <https://betterstack.com/docs/logs/http-rest-api> 
[Accessed 8 November 2026]

express-validator contributors, n.d. express-validator Documentation. [online] 
Available at: <https://express-validator.github.io/docs/> [
Accessed 7 September 2026]

Jones, M., Bradley, J. and Sakimura, N., 2015. JSON Web Token (JWT). RFC 7519. [online]
Internet Engineering Task Force. Available at: <https://www.rfc-editor.org/rfc/rfc7519>
[Accessed 7 September 2026]

OpenJS Foundation, n.d. HTTPS. Node.js Documentation. [online] 
Available at: <https://nodejs.org/api/https.html> 
[Accessed 7 September 2026]

OWASP Foundation, 2021a. A01:2021 - Broken access control. [online] 
Available at: <https://owasp.org/Top10/2021/A01_2021-Broken_Access_Control/index.html> 
[Accessed 8 November 2026]

OWASP Foundation, 2021b. A03:2021 - Injection. [online] 
Available at: <https://owasp.org/Top10/2021/A03_2021-Injection/index.html> 
[Accessed 8 November 2026]

OWASP Foundation, 2021c. A05:2021 - Security misconfiguration. [online] 
Available at: <https://owasp.org/Top10/2021/A05_2021-Security_Misconfiguration/index.html> 
[Accessed 8 November 2026]

OWASP Foundation, 2021d. A07:2021 - Identification and authentication failures. [online]
Available at: <https://owasp.org/Top10/2021/A07_2021-Identification_and_Authentication_Failures/index.html>
[Accessed 8 November 2026]

OWASP Foundation, 2021e. A09:2021 - Security logging and monitoring failures. [online]
Available at: <https://owasp.org/Top10/2021/A09_2021-Security_Logging_and_Monitoring_Failures/index.html>
[Accessed 8 November 2026]

OWASP Foundation, n.d.-a. Password Storage Cheat Sheet. OWASP Cheat Sheet Series. [online]
Available at: <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>
[Accessed 7 September 2026]

OWASP Foundation, n.d.-b. Authorization Cheat Sheet. OWASP Cheat Sheet Series. [online]
Available at: <https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html>
[Accessed 8 November 2026]

OWASP Foundation, n.d.-c. Authentication Cheat Sheet. OWASP Cheat Sheet Series. [online]
Available at: <https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html>
[Accessed 7 September 2026]

OWASP Foundation, n.d.-d. Testing for NoSQL injection. OWASP Web Security Testing Guide. [online]
Available at: <https://owasp.org/www-project-web-security-testing-guide/stable/4-Web_Application_Security_Testing/07-Input_Validation_Testing/05.6-Testing_for_NoSQL_Injection.html>
[Accessed 8 November 2026]

South African Revenue Service (SARS), 2026. Rates of tax for individuals. [online] 
Available at: <https://www.sars.gov.za/tax-rates/income-tax/rates-of-tax-for-individuals/> 
[Accessed 8 November 2026]