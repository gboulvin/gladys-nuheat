// A fake NuHeat cloud: the tests never touch the network.
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { NuHeatService } from '../src/devices/index.js';
import { celsiusToNuheat } from '../src/nuheat.js';

export const SERIAL = '123456789';

export function fakeCloud(initial = {}) {
  const state = {
    thermostats: {
      [SERIAL]: {
        SerialNumber: SERIAL,
        Room: 'Bathroom',
        Online: true,
        Heating: false,
        Temperature: celsiusToNuheat(20),
        SetPointTemp: celsiusToNuheat(22),
        MinTemp: celsiusToNuheat(5),
        MaxTemp: celsiusToNuheat(35),
        ScheduleMode: 1,
      },
    },
    calls: [],
    authFails: false,
    expireSession: false,
    ...initial,
  };
  const json = (status, body) => ({ ok: status < 400, status, json: async () => body });
  state.fetch = async (url, options = {}) => {
    const parsed = new URL(url);
    state.calls.push({ path: parsed.pathname, method: options.method ?? 'GET', url, options });
    if (parsed.pathname === '/api/authenticate/user') {
      return state.authFails ? json(200, {}) : json(200, { SessionId: 'session-1' });
    }
    if (state.expireSession) {
      state.expireSession = false;
      return json(401, {});
    }
    const serial = parsed.searchParams.get('serialnumber');
    const thermostat = state.thermostats[serial];
    if (!thermostat) {
      return json(200, {});
    }
    if (options.method === 'POST') {
      const form = Object.fromEntries(options.body);
      thermostat.ScheduleMode = Number(form.ScheduleMode);
      if (form.SetPointTemp) {
        thermostat.SetPointTemp = Number(form.SetPointTemp);
      }
      state.lastWrite = form;
      return json(200, {});
    }
    return json(200, thermostat);
  };
  return state;
}

export function setup(cloud = fakeCloud(), configOverride = {}) {
  const gladys = createFakeGladys();
  const service = new NuHeatService(gladys, { fetchImpl: cloud.fetch });
  service.setConfig(
    normalizeConfig({
      email: 'me@example.com',
      password: 'secret',
      serial_numbers: SERIAL,
      ...configOverride,
    }),
  );
  return { gladys, service, cloud };
}
