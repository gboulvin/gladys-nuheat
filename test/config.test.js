import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';
import { testConnection } from '../src/actions.js';
import { setup } from './helpers.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces strings and refuses nonsense numbers', () => {
  const config = normalizeConfig({ email: ' a@b.c ', poll_frequency: '600', hold_hours: 'x' });
  assert.equal(config.email, 'a@b.c');
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.hold_hours, DEFAULT_CONFIG.hold_hours);
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 300);
});

test('test_connection reports success, missing fields and a refused login', async () => {
  const ok = await testConnection(setup().service);
  assert.match(ok.en, /1 of 1/);
  const { service } = setup(undefined, { password: '' });
  assert.match((await testConnection(service)).en, /password/);
  const refused = setup(undefined, {});
  refused.cloud.authFails = true;
  assert.match((await testConnection(refused.service)).en, /Login refused/);
  const none = setup(undefined, { serial_numbers: '' });
  assert.match((await testConnection(none.service)).en, /serial/);
});
