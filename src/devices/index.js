// -----------------------------------------------------------------------------
// The thermostats of the integration: the NuHeat cloud account does not list
// them for us, so the user types their serial numbers in the configuration
// (like in Home Assistant). This registry turns that list into Gladys devices
// and runs everything that talks to the cloud: reads, commands, scene events.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { parseSerials } from '../config.js';
import { NuHeatClient, SCHEDULE_MODE } from '../nuheat.js';
import {
  FEATURE,
  MODE,
  MODE_TO_SCHEDULE_MODE,
  buildDevice,
  deviceExternalId,
  modeOf,
  readingToStates,
} from './thermostat.js';

const logger = createLogger({ name: 'thermostats' });

// Scene triggers fired here: each one must be declared in the manifest.
export const THERMOSTAT_OFFLINE_TRIGGER = 'thermostat_offline';
export const HEATING_CHANGED_TRIGGER = 'heating_changed';
export const SCENE_TRIGGER_KEYS = [THERMOSTAT_OFFLINE_TRIGGER, HEATING_CHANGED_TRIGGER];

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;
const HEARTBEAT_MS = 30 * 60 * 1000;

export class NuHeatService {
  /**
   * @param {object} gladys the SDK instance
   * @param {{ fetchImpl?: typeof fetch, now?: () => number }} [options]
   */
  constructor(gladys, { fetchImpl, now = Date.now } = {}) {
    this.gladys = gladys;
    this.fetchImpl = fetchImpl;
    this.now = now;
    this.config = null;
    this.client = null;
    this.readings = new Map(); // serial -> last reading
    this.lastPolls = new Map(); // serial -> timestamp of the last read
    this.onChange = () => {};
  }

  /** Apply a (new) configuration; a login change drops the session. */
  setConfig(config) {
    const loginChanged =
      !this.config ||
      this.config.email !== config.email ||
      this.config.password !== config.password;
    this.config = config;
    if (loginChanged || !this.client) {
      this.client = new NuHeatClient({
        email: config.email,
        password: config.password,
        fetchImpl: this.fetchImpl,
      });
      this.readings.clear();
      this.lastPolls.clear();
    }
  }

  get serials() {
    return parseSerials(this.config?.serial_numbers);
  }

  externalId(serial) {
    return deviceExternalId(this.gladys, serial);
  }

  serialOfDevice(device) {
    return this.serials.find((serial) => this.externalId(serial) === device.external_id);
  }

  /** Discovery payload, enriched with what the cloud told about each one. */
  buildDiscoveredDevices() {
    return this.serials.map((serial) =>
      buildDevice(this.gladys, serial, this.readings.get(serial)),
    );
  }

  /** Read every thermostat (best effort) so discovery can name them. */
  async loadReadings() {
    for (const serial of this.serials) {
      try {
        await this.read(serial);
      } catch (err) {
        logger.warn(`Thermostat ${serial} not read: ${err.message}`);
      }
    }
  }

  /** Read one thermostat, publish its states, fire the scene triggers. */
  async read(serial) {
    const reading = await this.client.getThermostat(serial);
    const previous = this.readings.get(serial);
    this.readings.set(serial, reading);
    this.lastPolls.set(serial, this.now());
    await this.gladys.publishChangedStates(readingToStates(this.gladys, reading), {
      heartbeat: HEARTBEAT_MS,
    });
    await this.fireEvents(previous, reading);
    this.onChange();
    return reading;
  }

  // Events fire on a CHANGE only: the first reading after a start is a
  // baseline, not an event.
  async fireEvents(previous, reading) {
    if (!previous) {
      return;
    }
    const device = this.externalId(reading.serial);
    try {
      if (previous.online && !reading.online) {
        await this.gladys.publishSceneEvent(THERMOSTAT_OFFLINE_TRIGGER, {
          device,
          name: reading.room ?? reading.serial,
        });
      }
      if (previous.heating !== reading.heating) {
        await this.gladys.publishSceneEvent(HEATING_CHANGED_TRIGGER, {
          device,
          state: reading.heating ? 'started' : 'stopped',
          temperature: reading.temperature,
          target: reading.target,
        });
      }
    } catch (err) {
      logger.error('Scene event publication failed', err);
    }
  }

  /**
   * `onPoll` handler: read the thermostat at the interval the user chose
   * (`poll_frequency`). Resolves `false` when the poll was skipped.
   */
  async poll(device) {
    const serial = this.serialOfDevice(device);
    if (!serial) {
      return false;
    }
    const last = this.lastPolls.get(serial);
    if (
      last !== undefined &&
      this.now() - last < this.config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await this.read(serial);
    return true;
  }

  /** Read every thermostat now (manual refresh); resolves how many answered. */
  async refreshAll() {
    let refreshed = 0;
    for (const serial of this.serials) {
      try {
        await this.read(serial);
        refreshed += 1;
      } catch (err) {
        logger.warn(`Thermostat ${serial} not refreshed: ${err.message}`);
      }
    }
    return refreshed;
  }

  // The cloud is the source of truth: read before writing, so a hold keeps
  // the current target and a new target keeps a permanent hold permanent.
  async current(serial) {
    return this.readings.get(serial) ?? this.read(serial);
  }

  holdUntil() {
    return new Date(this.now() + this.config.hold_hours * 3_600_000);
  }

  /** Set the target temperature (°C). Keeps a permanent hold, else holds temporarily. */
  async setTarget(serial, celsius) {
    const reading = await this.current(serial);
    const target = Math.min(reading.max, Math.max(reading.min, celsius));
    const scheduleMode =
      reading.scheduleMode === SCHEDULE_MODE.HOLD
        ? SCHEDULE_MODE.HOLD
        : SCHEDULE_MODE.TEMPORARY_HOLD;
    await this.client.setThermostat(serial, {
      scheduleMode,
      target,
      holdUntil: this.holdUntil(),
    });
    await this.read(serial);
    return target;
  }

  /** Set the mode (a MODE value): schedule, temporary hold or permanent hold. */
  async setMode(serial, mode) {
    const scheduleMode = MODE_TO_SCHEDULE_MODE[mode];
    if (scheduleMode === undefined) {
      throw new Error(`Unknown mode ${mode}`);
    }
    const reading = await this.current(serial);
    await this.client.setThermostat(serial, {
      scheduleMode,
      // A hold needs a setpoint: keep the current one.
      target: mode === MODE.SCHEDULE ? undefined : reading.target,
      holdUntil: this.holdUntil(),
    });
    return this.read(serial);
  }

  resumeSchedule(serial) {
    return this.setMode(serial, MODE.SCHEDULE);
  }

  /** `onSetValue` handler. */
  async setValue(device, feature, value) {
    const serial = this.serialOfDevice(device);
    if (!serial) {
      throw new Error(`Unknown thermostat ${device.external_id}`);
    }
    const ids = this.gladys.externalIds('thermostat', serial);
    if (feature.external_id === ids.feature(FEATURE.TARGET)) {
      await this.setTarget(serial, Number(value));
    } else if (feature.external_id === ids.feature(FEATURE.MODE)) {
      await this.setMode(serial, Number(value));
    } else {
      throw new Error(`Feature ${feature.external_id} is read-only`);
    }
  }

  modeOf(serial) {
    const reading = this.readings.get(serial);
    return reading ? modeOf(reading) : undefined;
  }
}
