// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Declared in the
// manifest `scene_actions`, handled here by the same `key`; index.js registers
// each with `gladys.onSceneAction`. Fields arrive resolved (the `devices`
// select gives a device external_id); throwing fails this action only.
// Scene TRIGGERS are fired by the service (src/devices/index.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

function serialOrThrow(service, externalId) {
  const serial = service.serialOfDevice({ external_id: externalId });
  if (!serial) {
    throw new Error(`Unknown thermostat ${externalId}`);
  }
  return serial;
}

export const SCENE_ACTIONS = {
  async set_target_temperature(gladys, { fields, service }) {
    logger.info(`Scene action set_target_temperature <- ${fields.device}`);
    const serial = serialOrThrow(service, fields.device);
    const target = await service.setTarget(serial, Number(fields.temperature));
    return { target };
  },

  async resume_schedule(gladys, { fields, service }) {
    logger.info(`Scene action resume_schedule <- ${fields.device}`);
    const serial = serialOrThrow(service, fields.device);
    const reading = await service.resumeSchedule(serial);
    return { target: reading.target };
  },

  async refresh(gladys, { service }) {
    logger.info('Scene action refresh');
    return { refreshed: await service.refreshAll() };
  },
};
