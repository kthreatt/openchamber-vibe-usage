const { test } = require('node:test');
const assert = require('node:assert');
const { toUsage } = require('../service/main.cjs');

test('maps the allowance', () => {
  const data = toUsage({ status: 'ready', plan: { kind: 'chat' }, budget: { usagePercentage: 112.5, resetAt: '2027-01-01T00:00:00Z', paygEnabled: true, windows: [{ name: 'week', usagePercentage: 40, resetsAt: null }] } });
  assert.equal(data.usage.windows.weekly.usedPercent, 40);
  assert.equal(data.planLabel, 'Pay-as-you-go on');
  assert.equal(data.usage.windows.monthly.usedPercent, 100);
  assert.equal(data.usage.windows.monthly.resetAt, Date.UTC(2027, 0, 1));
});

test('states why there is no figure', () => {
  assert.match(toUsage({ status: 'missing_key' }).error, /vibe --setup/);
  assert.match(toUsage({ status: 'unauthorized' }).error, /rejected/);
  assert.match(toUsage({ status: 'ready', plan: { kind: 'api' } }).error, /no allowance/);
  assert.match(toUsage({ status: 'ready', plan: { kind: 'chat' }, budget: null }).error, /no usage/);
});
