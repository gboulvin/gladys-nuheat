import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { THERMOSTATS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { SERIAL, setup } from './helpers.js';

const widget = WIDGETS[THERMOSTATS_WIDGET];
const getContent = (service, gladys) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', service });

test('the content is rendered exactly as sent', async () => {
  const { gladys, service } = setup();
  await service.read(SERIAL);
  assert.deepEqual(validateWidgetContent(await getContent(service, gladys)), []);
});

test('the content is valid before any reading, and with no thermostat', async () => {
  const { gladys, service } = setup();
  assert.deepEqual(validateWidgetContent(await getContent(service, gladys)), []);
  service.setConfig({ ...service.config, serial_numbers: '' });
  assert.deepEqual(validateWidgetContent(await getContent(service, gladys)), []);
});

test('live tiles reference published features', async () => {
  const { gladys, service } = setup();
  await gladys.publishDiscoveredDevices(service.buildDiscoveredDevices());
  const featureIds = new Set(
    gladys.fake.discoveredDevices.flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent(service, gladys)).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature));
  }
});

test('the resume button works and answers a short toast', async () => {
  const { gladys, service, cloud } = setup();
  const button = (await getContent(service, gladys)).components.find((c) => c.type === 'button');
  const message = await widget.action(gladys, {
    actionKey: button.action.key,
    params: button.action.params,
    service,
  });
  assert.ok(message.en.length <= 200);
  assert.equal(cloud.lastWrite.ScheduleMode, '1');
});

test('an unknown widget action fails', async () => {
  const { gladys, service } = setup();
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, service }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const { gladys } = setup();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
