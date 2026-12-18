const test = require('node:test');
const assert = require('node:assert/strict');
const estimateTax = require('./taxEstimate');

test('returns zero for no income', () => assert.equal(estimateTax(0), 0));
test('applies progressive rates', () => assert.equal(estimateTax(300000), 59032));
test('never returns negative tax', () => assert.equal(estimateTax(-10), 0));
