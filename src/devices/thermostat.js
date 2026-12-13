// -----------------------------------------------------------------------------
// Device type: NuHeat Signature thermostat (one Gladys device per thermostat).
//
// The external id is built from the thermostat SERIAL NUMBER, the unique id the
// NuHeat cloud gives it (never the room name, which the user can rename).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { SCHEDULE_MODE } from '../nuheat.js';

export const DEVICE_TYPE = 'thermostat';

export const FEATURE = {
  TEMPERATURE: 'temperature',
  TARGET: 'target-temperature',
  MODE: 'mode',
  HEATING: 'heating',
};

// Value of the Gladys `mode` feature <-> ScheduleMode of the NuHeat API.
export const MODE = { SCHEDULE: 0, TEMPORARY_HOLD: 1, PERMANENT_HOLD: 2 };
export const MODE_TO_SCHEDULE_MODE = {
  [MODE.SCHEDULE]: SCHEDULE_MODE.RUN,
  [MODE.TEMPORARY_HOLD]: SCHEDULE_MODE.TEMPORARY_HOLD,
  [MODE.PERMANENT_HOLD]: SCHEDULE_MODE.HOLD,
};
const SCHEDULE_MODE_TO_MODE = Object.fromEntries(
  Object.entries(MODE_TO_SCHEDULE_MODE).map(([mode, schedule]) => [schedule, Number(mode)]),
);

// Limits used before the thermostat told its own (NuHeat Signature range).
const FALLBACK_MIN = 5;
const FALLBACK_MAX = 37;

export function deviceExternalId(gladys, serial) {
  return gladys.externalIds(DEVICE_TYPE, serial).device;
}

/**
 * Discovery payload. `info` is the last reading of the thermostat, when the
 * cloud answered: it provides the room name and the real temperature range.
 */
export function buildDevice(gladys, serial, info) {
  const ids = gladys.externalIds(DEVICE_TYPE, serial);
  const min = info?.min ?? FALLBACK_MIN;
  const max = info?.max ?? FALLBACK_MAX;
  return {
    name: info?.room ? `NuHeat ${info.room}` : `NuHeat ${serial}`,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Temperature',
        external_id: ids.feature(FEATURE.TEMPERATURE),
        category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.CELSIUS,
        min: -20,
        max: 60,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Target temperature',
        external_id: ids.feature(FEATURE.TARGET),
        category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
        type: DEVICE_FEATURE_TYPES.THERMOSTAT.TARGET_TEMPERATURE,
        unit: DEVICE_FEATURE_UNITS.CELSIUS,
        min,
        max,
        read_only: false,
        has_feedback: true,
        keep_history: true,
      },
      {
        // 0 = follow the schedule, 1 = temporary hold, 2 = permanent hold.
        name: 'Mode',
        external_id: ids.feature(FEATURE.MODE),
        category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
        type: DEVICE_FEATURE_TYPES.THERMOSTAT.MODE,
        min: MODE.SCHEDULE,
        max: MODE.PERMANENT_HOLD,
        read_only: false,
        has_feedback: true,
        keep_history: false,
      },
      {
        name: 'Heating',
        external_id: ids.feature(FEATURE.HEATING),
        category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
        type: DEVICE_FEATURE_TYPES.THERMOSTAT.OPERATING_STATE,
        min: 0,
        max: 1,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
    ],
  };
}

/** The states to publish for a reading of the thermostat. */
export function readingToStates(gladys, reading) {
  const ids = gladys.externalIds(DEVICE_TYPE, reading.serial);
  return [
    { device_feature_external_id: ids.feature(FEATURE.TEMPERATURE), state: reading.temperature },
    { device_feature_external_id: ids.feature(FEATURE.TARGET), state: reading.target },
    {
      device_feature_external_id: ids.feature(FEATURE.MODE),
      state: SCHEDULE_MODE_TO_MODE[reading.scheduleMode] ?? MODE.SCHEDULE,
    },
    { device_feature_external_id: ids.feature(FEATURE.HEATING), state: reading.heating ? 1 : 0 },
  ];
}

export function modeOf(reading) {
  return SCHEDULE_MODE_TO_MODE[reading.scheduleMode] ?? MODE.SCHEDULE;
}
