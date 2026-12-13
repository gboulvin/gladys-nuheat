import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { SERIAL, setup } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const outputsOf = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

function assertDeclared(key, outputs) {
  for (const name of Object.keys(outputs)) {
    assert.ok(outputsOf(key).includes(name), `output "${name}" is not declared`);
  }
}

test('set_target_temperature applies the target and returns it', async () => {
  const { gladys, service, cloud } = setup();
  const device = gladys.externalIds('thermostat', SERIAL).device;
  const outputs = await SCENE_ACTIONS.set_target_temperature(gladys, {
    fields: { device, temperature: 23 },
    service,
  });
  assert.deepEqual(outputs, { target: 23 });
  assertDeclared('set_target_temperature', outputs);
  assert.equal(cloud.lastWrite.ScheduleMode, '2');
});

test('resume_schedule puts the thermostat back on its schedule', async () => {
  const { gladys, service, cloud } = setup();
  const device = gladys.externalIds('thermostat', SERIAL).device;
  const outputs = await SCENE_ACTIONS.resume_schedule(gladys, { fields: { device }, service });
  assertDeclared('resume_schedule', outputs);
  assert.equal(cloud.lastWrite.ScheduleMode, '1');
});

test('refresh reads every thermostat', async () => {
  const { gladys, service } = setup();
  const outputs = await SCENE_ACTIONS.refresh(gladys, { fields: {}, service });
  assert.deepEqual(outputs, { refreshed: 1 });
  assertDeclared('refresh', outputs);
});

test('an unknown thermostat fails the action', async () => {
  const { gladys, service } = setup();
  await assert.rejects(
    SCENE_ACTIONS.resume_schedule(gladys, { fields: { device: 'nope' }, service }),
    /Unknown thermostat/,
  );
});
