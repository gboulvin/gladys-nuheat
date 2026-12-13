// -----------------------------------------------------------------------------
// Client of the NuHeat cloud (mynuheat.com), the only way to reach a NuHeat
// Signature thermostat: there is no local API. It is the same API the Home
// Assistant integration uses (python-nuheat):
//   - POST /api/authenticate/user  (form: Email, Password, application=0)
//     answers a `SessionId`, then sent as the `sessionid` query parameter;
//   - GET  /api/thermostat?serialnumber=...   reads a thermostat;
//   - POST /api/thermostat?serialnumber=...   writes ScheduleMode, SetPointTemp
//     and HoldSetPointDateTime.
// `fetch` is injected so the tests never touch the network.
// -----------------------------------------------------------------------------

export const API_URL = 'https://www.mynuheat.com/api';
const REQUEST_TIMEOUT_MS = 15_000;

// ScheduleMode values of the NuHeat API.
export const SCHEDULE_MODE = { RUN: 1, TEMPORARY_HOLD: 2, HOLD: 3 };

// Convert the thermostat's internal unit (a scaled Fahrenheit) to Celsius,
// to one decimal.
export function nuheatToCelsius(nuheat) {
  const fahrenheit = (nuheat - 33) / 56 + 33;
  return Math.round(((fahrenheit - 32) / 1.8) * 10) / 10;
}

// The thermostat works in whole degrees Fahrenheit.
export function celsiusToNuheat(celsius) {
  const fahrenheit = Math.round(celsius * 1.8 + 32);
  return Math.round((fahrenheit - 33) * 56 + 33);
}

export class NuHeatError extends Error {}
export class NuHeatAuthError extends NuHeatError {}

export class NuHeatClient {
  constructor({ email, password, fetchImpl = globalThis.fetch }) {
    this.email = email;
    this.password = password;
    this.fetch = fetchImpl;
    this.sessionId = null;
  }

  async #send(url, options) {
    try {
      return await this.fetch(url, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (err) {
      throw new NuHeatError(`NuHeat cloud unreachable: ${err.message}`);
    }
  }

  async authenticate() {
    if (!this.email || !this.password) {
      throw new NuHeatAuthError('Missing NuHeat e-mail or password');
    }
    const response = await this.#send(`${API_URL}/authenticate/user`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
        Origin: API_URL,
      },
      body: new URLSearchParams({
        Email: this.email,
        Password: this.password,
        application: '0',
      }),
    });
    const data = response.ok ? await response.json().catch(() => ({})) : {};
    if (!data.SessionId) {
      throw new NuHeatAuthError('NuHeat authentication failed');
    }
    this.sessionId = data.SessionId;
  }

  // Authenticated request; a 401 means the session expired: log in again once.
  async #request(serial, method, form, retry = true) {
    if (!this.sessionId) {
      await this.authenticate();
    }
    const query = new URLSearchParams({ sessionid: this.sessionId, serialnumber: serial });
    const response = await this.#send(`${API_URL}/thermostat?${query}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      },
      body: form ? new URLSearchParams(form) : undefined,
    });
    if (response.status === 401 && retry) {
      this.sessionId = null;
      return this.#request(serial, method, form, false);
    }
    if (!response.ok) {
      throw new NuHeatError(`NuHeat answered HTTP ${response.status}`);
    }
    return response.json().catch(() => ({}));
  }

  /** Read a thermostat: temperatures in Celsius, mode as the API's number. */
  async getThermostat(serial) {
    const data = await this.#request(serial, 'GET');
    if (data.SerialNumber === undefined && data.Temperature === undefined) {
      throw new NuHeatError(`Thermostat ${serial} not found`);
    }
    return {
      serial,
      room: data.Room ? String(data.Room) : null,
      online: data.Online !== false,
      heating: Boolean(data.Heating),
      temperature: nuheatToCelsius(data.Temperature),
      target: nuheatToCelsius(data.SetPointTemp),
      min: nuheatToCelsius(data.MinTemp),
      max: nuheatToCelsius(data.MaxTemp),
      scheduleMode: Number(data.ScheduleMode) || SCHEDULE_MODE.RUN,
    };
  }

  /**
   * Write a thermostat. `holdUntil` (a Date) is only sent for a temporary
   * hold, as the API expects it: an RFC 1123 date in GMT.
   */
  async setThermostat(serial, { scheduleMode, target, holdUntil }) {
    const form = { ScheduleMode: String(scheduleMode) };
    if (target !== undefined) {
      form.SetPointTemp = String(celsiusToNuheat(target));
    }
    if (scheduleMode === SCHEDULE_MODE.TEMPORARY_HOLD && holdUntil) {
      form.HoldSetPointDateTime = holdUntil.toUTCString();
    }
    await this.#request(serial, 'POST', form);
  }
}
