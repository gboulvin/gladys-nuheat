import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { parseSerials } from '../src/config.js';
import { HEATING_CHANGED_TRIGGER, THERMOSTAT_OFFLINE_TRIGGER } from '../src/devices/index.js';
import { FEATURE, MODE } from '../src/devices/thermostat.js';
import { celsiusToNuheat } from '../src/nuheat.js';
import { SERIAL, fakeCloud, setup } from './helpers.js';

const stateOf = (gladys, serial, feature) =>
  gladys.fake.states
    .filter(
      (s) =>
        s.device_feature_external_id === gladys.externalIds('thermostat', serial).feature(feature),
    )
    .at(-1)?.state;

test('parseSerials splits, trims and deduplicates', () => {
  assert.deepEqual(parseSerials(' 1, 2;3\n2 '), ['1', '2', '3']);
  assert.deepEqual(parseSerials(undefined), []);
});

test('Gladys accepts the discovery payload, named after the room', async () => {
  const { gladys, service } = setup();
  await service.loadReadings();
  await gladys.publishDiscoveredDevices(service.buildDiscoveredDevices());
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(device.name, 'NuHeat Bathroom');
  assert.equal(device.external_id, gladys.externalIds('thermostat', SERIAL).device);
  for (const feature of device.features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.name}.${key}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('discovery still works when the cloud is down', async () => {
  const { gladys, service } = setup(fakeCloud({ authFails: true }));
  await service.loadReadings();
  await gladys.publishDiscoveredDevices(service.buildDiscoveredDevices());
  assert.equal(gladys.fake.discoveredDevices[0].name, `NuHeat ${SERIAL}`);
});

test('a poll publishes the four states', async () => {
  const { gladys, service } = setup();
  const device = service.buildDiscoveredDevices()[0];
  assert.equal(await service.poll(device), true);
  assert.equal(stateOf(gladys, SERIAL, FEATURE.TEMPERATURE), 20);
  assert.equal(stateOf(gladys, SERIAL, FEATURE.MODE), MODE.SCHEDULE);
  assert.equal(stateOf(gladys, SERIAL, FEATURE.HEATING), 0);
});

test('polls follow the configured interval', async () => {
  let now = 1_000_000;
  const { gladys, service } = setup();
  service.now = () => now;
  const device = service.buildDiscoveredDevices()[0];
  assert.equal(await service.poll(device), true);
  now += 60_000;
  assert.equal(await service.poll(device), false, 'too early for a 300 s interval');
  now += 240_000;
  assert.equal(await service.poll(device), true);
  assert.ok(gladys);
});

test('the first reading fires nothing, a heating change fires heating_changed', async () => {
  const { gladys, service, cloud } = setup();
  await service.read(SERIAL);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  cloud.thermostats[SERIAL].Heating = true;
  await service.read(SERIAL);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, HEATING_CHANGED_TRIGGER);
  assert.equal(event.data.state, 'started');
  assert.equal(event.data.device, gladys.externalIds('thermostat', SERIAL).device);
});

test('going offline fires thermostat_offline once', async () => {
  const { gladys, service, cloud } = setup();
  await service.read(SERIAL);
  cloud.thermostats[SERIAL].Online = false;
  await service.read(SERIAL);
  await service.read(SERIAL);
  const events = gladys.fake.sceneEvents.filter((e) => e.key === THERMOSTAT_OFFLINE_TRIGGER);
  assert.equal(events.length, 1);
});

test('setting the target holds temporarily and clamps to the thermostat range', async () => {
  const { gladys, service, cloud } = setup();
  const device = service.buildDiscoveredDevices()[0];
  const feature = device.features.find((f) => f.external_id.endsWith(FEATURE.TARGET));
  await service.setValue(device, feature, 21);
  assert.equal(cloud.lastWrite.ScheduleMode, '2');
  assert.equal(cloud.lastWrite.SetPointTemp, String(celsiusToNuheat(21)));
  assert.ok(cloud.lastWrite.HoldSetPointDateTime);
  assert.equal(stateOf(gladys, SERIAL, FEATURE.MODE), MODE.TEMPORARY_HOLD);
  assert.equal(await service.setTarget(SERIAL, 99), 35);
});

test('a target set during a permanent hold stays permanent', async () => {
  const cloud = fakeCloud();
  cloud.thermostats[SERIAL].ScheduleMode = 3;
  const { service } = setup(cloud);
  await service.setTarget(SERIAL, 24);
  assert.equal(cloud.lastWrite.ScheduleMode, '3');
});

test('setting the mode keeps the target, and the schedule needs none', async () => {
  const { service, cloud } = setup();
  const device = service.buildDiscoveredDevices()[0];
  const mode = device.features.find((f) => f.external_id.endsWith(FEATURE.MODE));
  await service.setValue(device, mode, MODE.PERMANENT_HOLD);
  assert.equal(cloud.lastWrite.ScheduleMode, '3');
  assert.equal(cloud.lastWrite.SetPointTemp, String(celsiusToNuheat(22)));
  await service.setValue(device, mode, MODE.SCHEDULE);
  assert.equal(cloud.lastWrite.ScheduleMode, '1');
  assert.equal(cloud.lastWrite.SetPointTemp, undefined);
});

test('a read-only feature or an unknown device is refused', async () => {
  const { gladys, service } = setup();
  const device = service.buildDiscoveredDevices()[0];
  const temperature = device.features.find((f) => f.external_id.endsWith(FEATURE.TEMPERATURE));
  await assert.rejects(service.setValue(device, temperature, 1), /read-only/);
  await assert.rejects(service.setValue({ external_id: 'x' }, temperature, 1), /Unknown/);
  assert.ok(gladys);
});

test('different accounts keep separate sessions', () => {
  const { service } = setup();
  const first = service.client;
  service.setConfig({ ...service.config });
  assert.equal(service.client, first);
  service.setConfig({ ...service.config, password: 'other' });
  assert.notEqual(service.client, first);
  assert.ok(createFakeGladys());
});
