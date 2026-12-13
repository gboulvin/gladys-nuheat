import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NuHeatAuthError,
  NuHeatClient,
  SCHEDULE_MODE,
  celsiusToNuheat,
  nuheatToCelsius,
} from '../src/nuheat.js';
import { fakeCloud, SERIAL } from './helpers.js';

const clientOf = (cloud) =>
  new NuHeatClient({ email: 'a@b.c', password: 'pw', fetchImpl: cloud.fetch });

test('temperature conversion round-trips on whole degrees Fahrenheit', () => {
  assert.equal(celsiusToNuheat(20), (68 - 33) * 56 + 33);
  assert.equal(nuheatToCelsius(celsiusToNuheat(20)), 20);
  assert.equal(nuheatToCelsius(celsiusToNuheat(22)), 22.2);
});

test('getThermostat logs in once and reads Celsius values', async () => {
  const cloud = fakeCloud();
  const client = clientOf(cloud);
  const reading = await client.getThermostat(SERIAL);
  await client.getThermostat(SERIAL);
  assert.equal(cloud.calls.filter((c) => c.path === '/api/authenticate/user').length, 1);
  assert.equal(reading.temperature, 20);
  assert.equal(reading.room, 'Bathroom');
  assert.equal(reading.online, true);
  assert.equal(reading.scheduleMode, SCHEDULE_MODE.RUN);
});

test('a refused login is an auth error', async () => {
  const client = clientOf(fakeCloud({ authFails: true }));
  await assert.rejects(client.getThermostat(SERIAL), NuHeatAuthError);
});

test('an expired session logs in again, once', async () => {
  const cloud = fakeCloud({ expireSession: true });
  const client = clientOf(cloud);
  await client.getThermostat(SERIAL);
  assert.equal(cloud.calls.filter((c) => c.path === '/api/authenticate/user').length, 2);
});

test('an unknown serial is reported', async () => {
  await assert.rejects(clientOf(fakeCloud()).getThermostat('000'), /not found/);
});

test('a temporary hold sends the setpoint and the hold end date', async () => {
  const cloud = fakeCloud();
  const holdUntil = new Date('2026-01-01T10:00:00Z');
  await clientOf(cloud).setThermostat(SERIAL, {
    scheduleMode: SCHEDULE_MODE.TEMPORARY_HOLD,
    target: 21,
    holdUntil,
  });
  assert.equal(cloud.lastWrite.ScheduleMode, '2');
  assert.equal(cloud.lastWrite.SetPointTemp, String(celsiusToNuheat(21)));
  assert.equal(cloud.lastWrite.HoldSetPointDateTime, holdUntil.toUTCString());
});
