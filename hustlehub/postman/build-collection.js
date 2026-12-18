// postman test helpers check response status and values
// with chai-style assertions (postman, n.d.b)
// newman runs the collection in the terminal; 
// --insecure allows the local self-signed certificate,
// and --env-var supplies the admin login values when the tests run (postman, n.d.a)

const fs = require('fs');
const path = require('path');

// Must match middleware/rateLimiter.js. If a limit changes there, change it here too.
const LIMITS = { register: 5, login: 5, booking: 20 };

// Counted requests already made by the earlier folders (see the comment beside each folder).
const USED = { register: 5, loginFailures: 2, booking: 3 };

const T = (label, body) => `pm.test(${JSON.stringify(label)}, () => { ${body} });`;
const saveToken = (name) =>
  T('Token returned and stored', `const t = pm.response.json().token; pm.expect(t).to.be.a('string'); pm.collectionVariables.set('${name}', t);`);
const msgIncludes = (text) =>
  T(`Message mentions "${text}"`, `const b = pm.response.json(); const all = [].concat(b.message || [], b.errors || []).join(' '); pm.expect(all).to.include(${JSON.stringify(text)});`);
const listHas = (key, varName, yes) =>
  T(`${key} ${yes ? 'contains' : 'does not contain'} the expected id`,
    `const ids = pm.response.json().${key}.map((x) => x._id); pm.expect(ids).${yes ? 'to' : 'to.not'}.include(pm.collectionVariables.get('${varName}'));`);

function r(name, method, urlPath, { token, rawAuth, body, expect, checks = [], pre = [] }) {
  const header = [];
  if (body !== undefined) header.push({ key: 'Content-Type', value: 'application/json' });
  if (token) header.push({ key: 'Authorization', value: `Bearer {{${token}}}` });
  if (rawAuth) header.push({ key: 'Authorization', value: rawAuth });

  const tests = [T(`Status is ${expect}`, `pm.response.to.have.status(${expect});`)];
  if (expect >= 400) tests.push(T('Error body uses { success: false }', 'pm.expect(pm.response.json().success).to.eql(false);'));
  tests.push(...checks);

  const event = [];
  if (pre.length) event.push({ listen: 'prerequest', script: { type: 'text/javascript', exec: pre } });
  event.push({ listen: 'test', script: { type: 'text/javascript', exec: tests } });

  const item = { name, event, request: { method, header, url: `{{baseUrl}}${urlPath}` } };
  if (body !== undefined) {
    item.request.body = {
      mode: 'raw',
      raw: typeof body === 'string' ? body : JSON.stringify(body),
      options: { raw: { language: 'json' } },
    };
  }
  return item;
}

const folder = (name, item) => ({ name, item });
const gig = (title, price) => ({ title, description: 'Created by the automated API tests', price, category: 'Testing' });
const user = (who) => `${who}_{{runId}}@example.com`;
const LOGIN = '/api/auth/login';
const REGISTER = '/api/auth/register';
const NIL_ID = '000000000000000000000000';

const items = [
  folder('1. Health', [
    r('Health check', 'GET', '/api/health', {
      expect: 200,
      // fresh, unique test users on every run, so reruns never hit "email already exists"
      pre: ["pm.collectionVariables.set('runId', String(Date.now()));"],
    }),
  ]),

  // 5 counted registration requests: three successes, one duplicate, one weak password
  folder('2. Registration', [
    r('Register freelancer 1', 'POST', REGISTER, { body: { email: user('free1'), password: 'Password123', role: 'freelancer' }, expect: 201 }),
    r('Register freelancer 2', 'POST', REGISTER, { body: { email: user('free2'), password: 'Password123', role: 'freelancer' }, expect: 201 }),
    r('Register client', 'POST', REGISTER, { body: { email: user('client'), password: 'Password123', role: 'client' }, expect: 201 }),
    r('Duplicate email is refused', 'POST', REGISTER, { body: { email: user('free1'), password: 'Password123', role: 'freelancer' }, expect: 409, checks: [msgIncludes('already exists')] }),
    r('Weak password is refused', 'POST', REGISTER, { body: { email: user('weak'), password: 'abc', role: 'client' }, expect: 400, checks: [msgIncludes('at least 8 characters')] }),
  ]),

  // 2 counted failed logins at the end: wrong password and the injection-style payload
  folder('3. Login and session', [
    r('Login freelancer 1', 'POST', LOGIN, { body: { email: user('free1'), password: 'Password123' }, expect: 200, checks: [saveToken('f1')] }),
    r('Login freelancer 2', 'POST', LOGIN, { body: { email: user('free2'), password: 'Password123' }, expect: 200, checks: [saveToken('f2')] }),
    r('Login client', 'POST', LOGIN, { body: { email: user('client'), password: 'Password123' }, expect: 200, checks: [saveToken('c1')] }),
    r('Login admin (credentials supplied to Newman with --env-var)', 'POST', LOGIN, { body: { email: '{{adminEmail}}', password: '{{adminPassword}}' }, expect: 200, checks: [saveToken('a')] }),
    r('Current user (client)', 'GET', '/api/auth/me', {
      token: 'c1',
      expect: 200,
      checks: [T('Role is client and no hash is exposed', "const u = pm.response.json().user; pm.expect(u.role).to.eql('client'); pm.expect(u).to.not.have.property('passwordHash');")],
    }),
    r('Current user without a token', 'GET', '/api/auth/me', { expect: 401 }),
    r('Current user with a tampered token', 'GET', '/api/auth/me', { rawAuth: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.tampered.signature', expect: 401 }),
    r('Wrong password', 'POST', LOGIN, { body: { email: user('free1'), password: 'WrongPass1' }, expect: 401 }),
    r('Injection-style payload is rejected', 'POST', LOGIN, { body: '{"email":{"$gt":""},"password":{"$gt":""}}', expect: 400 }),
  ]),

  folder('4. Gigs', [
    r('List gigs without a token', 'GET', '/api/gigs', { expect: 401 }),
    r('Client cannot create a gig', 'POST', '/api/gigs', { token: 'c1', body: gig('Not allowed', 10), expect: 403 }),
    r('Freelancer 1 creates a gig', 'POST', '/api/gigs', {
      token: 'f1',
      body: gig('Logo design', 250),
      expect: 201,
      checks: [T('Gig stored with a numeric price', "const g = pm.response.json().gig; pm.expect(g.price).to.be.a('number'); pm.collectionVariables.set('gigId', g._id);")],
    }),
    r('Script tag in the title is rejected', 'POST', '/api/gigs', { token: 'f1', body: gig('<script>alert(1)</script>', 10), expect: 400 }),
    r('Price sent as a string is rejected', 'POST', '/api/gigs', { token: 'f1', body: gig('Valid title', '250'), expect: 400 }),
    r('Client lists gigs', 'GET', '/api/gigs', { token: 'c1', expect: 200, checks: [listHas('gigs', 'gigId', true)] }),
    r('Get one gig', 'GET', '/api/gigs/{{gigId}}', { token: 'c1', expect: 200 }),
    r('Malformed gig id', 'GET', '/api/gigs/123', { token: 'c1', expect: 400 }),
    r('Unknown gig id', 'GET', `/api/gigs/${NIL_ID}`, { token: 'c1', expect: 404 }),
    r('Freelancer 2 cannot update the gig', 'PUT', '/api/gigs/{{gigId}}', { token: 'f2', body: gig('Stolen', 1), expect: 403 }),
    r('Freelancer 2 cannot delete the gig', 'DELETE', '/api/gigs/{{gigId}}', { token: 'f2', expect: 403 }),
    r('Owner updates their own gig', 'PUT', '/api/gigs/{{gigId}}', {
      token: 'f1',
      body: gig('Logo design v2', 300),
      expect: 200,
      checks: [T('Price is now 300', 'pm.expect(pm.response.json().gig.price).to.eql(300);')],
    }),
    r('Freelancer 1 sees the gig under My gigs', 'GET', '/api/gigs/mine', { token: 'f1', expect: 200, checks: [listHas('gigs', 'gigId', true)] }),
    r('Freelancer 2 does not see it under My gigs', 'GET', '/api/gigs/mine', { token: 'f2', expect: 200, checks: [listHas('gigs', 'gigId', false)] }),
  ]),

  // 3 counted booking requests: the success, the malformed id and the unknown gig
  // (the freelancer's 403 is refused by requireRole before the limiter, so it is not counted)
  folder('5. Bookings and transactions', [
    r('Freelancer cannot book', 'POST', '/api/bookings', { token: 'f1', body: { gigId: '{{gigId}}' }, expect: 403 }),
    r('Client books the gig', 'POST', '/api/bookings', {
      token: 'c1',
      body: { gigId: '{{gigId}}' },
      expect: 201,
      checks: [T('Booking confirmed and transaction recorded at the stored price',
        "const d = pm.response.json(); pm.expect(d.booking.status).to.eql('confirmed'); pm.expect(d.transaction.amount).to.eql(300); pm.expect(d.transaction.freelancer).to.eql(d.booking.freelancer); pm.collectionVariables.set('bookingId', d.booking._id);")],
    }),
    r('Malformed gigId is rejected', 'POST', '/api/bookings', { token: 'c1', body: { gigId: 'abc' }, expect: 400 }),
    r('Unknown gig returns 404', 'POST', '/api/bookings', { token: 'c1', body: { gigId: NIL_ID }, expect: 404 }),
    r('Client sees the booking', 'GET', '/api/bookings', { token: 'c1', expect: 200, checks: [listHas('bookings', 'bookingId', true)] }),
    r('Freelancer 1 sees the booking received', 'GET', '/api/bookings', { token: 'f1', expect: 200, checks: [listHas('bookings', 'bookingId', true)] }),
    r('Freelancer 2 does not see it', 'GET', '/api/bookings', { token: 'f2', expect: 200, checks: [listHas('bookings', 'bookingId', false)] }),
    r('Client sees one transaction of 300', 'GET', '/api/transactions', {
      token: 'c1',
      expect: 200,
      checks: [T('One transaction of 300', 'const t = pm.response.json().transactions; pm.expect(t).to.have.length(1); pm.expect(t[0].amount).to.eql(300);')],
    }),
    r('Freelancer 1 income is 300 from 1 booking', 'GET', '/api/transactions/income', {
      token: 'f1',
      expect: 200,
      checks: [T('Total and count are correct', 'const d = pm.response.json(); pm.expect(d.totalEarned).to.eql(300); pm.expect(d.bookingCount).to.eql(1);')],
    }),
    r('Freelancer 2 income is zero', 'GET', '/api/transactions/income', {
      token: 'f2',
      expect: 200,
      checks: [T('Nothing earned', 'pm.expect(pm.response.json().totalEarned).to.eql(0);')],
    }),
    r('Client cannot read income', 'GET', '/api/transactions/income', { token: 'c1', expect: 403 }),
  ]),

  folder('6. Admin and RBAC', [
    r('Client cannot list users', 'GET', '/api/admin/users', { token: 'c1', expect: 403 }),
    r('Freelancer cannot list users', 'GET', '/api/admin/users', { token: 'f1', expect: 403 }),
    r('Admin lists users', 'GET', '/api/admin/users', {
      token: 'a',
      expect: 200,
      checks: [T('Users returned without password hashes', "const users = pm.response.json().users; pm.expect(users).to.be.an('array'); users.forEach((u) => pm.expect(u).to.not.have.property('passwordHash'));")],
    }),
    r('Freelancer 1 creates a second gig', 'POST', '/api/gigs', {
      token: 'f1',
      body: gig('To be moderated', 20),
      expect: 201,
      checks: [T('Gig id stored', "pm.collectionVariables.set('modGigId', pm.response.json().gig._id);")],
    }),
    r('Admin deletes that gig (moderation)', 'DELETE', '/api/gigs/{{modGigId}}', { token: 'a', expect: 200 }),
    r('Deleted gig is gone', 'GET', '/api/gigs/{{modGigId}}', { token: 'c1', expect: 404 }),
  ]),

  // Must run last: it exhausts the limiters, and the login limiter then blocks further logins from this IP.
  folder('7. Rate limiting (runs last)', [
    ...Array.from({ length: LIMITS.booking - USED.booking }, (_, i) =>
      r(`Booking ${USED.booking + i + 1} of ${LIMITS.booking} is allowed (duplicate is refused)`, 'POST', '/api/bookings', { token: 'c1', body: { gigId: '{{gigId}}' }, expect: 409 })),
    r('Booking over the limit returns 429', 'POST', '/api/bookings', { token: 'c1', body: { gigId: '{{gigId}}' }, expect: 429, checks: [msgIncludes('Too many')] }),

    ...Array.from({ length: LIMITS.register - USED.register }, (_, i) =>
      r(`Registration ${USED.register + i + 1} of ${LIMITS.register} is processed`, 'POST', REGISTER, { body: { email: user(`extra${i}`), password: 'abc' }, expect: 400 })),
    r('Registration over the limit returns 429', 'POST', REGISTER, { body: { email: user('late'), password: 'abc' }, expect: 429, checks: [msgIncludes('Too many')] }),

    ...Array.from({ length: LIMITS.login - USED.loginFailures }, (_, i) =>
      r(`Wrong password, failed attempt ${USED.loginFailures + i + 1} of ${LIMITS.login}`, 'POST', LOGIN, { body: { email: user('free1'), password: 'WrongPass1' }, expect: 401 })),
    r('Login over the limit returns 429', 'POST', LOGIN, { body: { email: user('free1'), password: 'WrongPass1' }, expect: 429, checks: [msgIncludes('Too many')] }),
  ]),
];

// Runs after every request in the collection
const leakCheck = T('Response never leaks hashes or stack traces',
  `const text = pm.response.text(); pm.expect(text).to.not.include('passwordHash'); pm.expect(text).to.not.include('node_modules'); pm.expect(text).to.not.match(/\\sat\\s.+:\\d+:\\d+/);`);

const collection = {
  info: {
    name: 'HustleHub+ API tests',
    description: 'Restart the API before each run: rate-limit counters live in memory and the tests exhausts them.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  variable: [
    { key: 'baseUrl', value: 'https://localhost:3000' },
    { key: 'adminEmail', value: '' },
    { key: 'adminPassword', value: '' },
  ],
  event: [{ listen: 'test', script: { type: 'text/javascript', exec: [leakCheck] } }],
  item: items,
};

fs.writeFileSync(path.join(__dirname, 'hustlehub.postman_collection.json'), JSON.stringify(collection, null, 2));
console.log('Wrote hustlehub.postman_collection.json');

/*
 * References
 * Postman, Inc., n.d.a. Newman options. [online] Available at:
 * https://learning.postman.com/docs/reference/newman-cli/newman-options
 * [Accessed 12 October 2026]
 *
 * Postman, Inc., n.d.b. Postman test script examples. [online] Available at:
 * https://learning.postman.com/docs/tests-and-scripts/write-scripts/test-examples
 * [Accessed 12 October 2026]
 */