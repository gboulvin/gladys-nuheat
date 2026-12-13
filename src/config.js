// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module provides the defaults and normalizes the received
// object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  email: '',
  password: '',
  serial_numbers: '',
  // Hours a target set from Gladys holds before the schedule resumes.
  hold_hours: 3,
  // Seconds between two reads of the cloud. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see the poller).
  poll_frequency: 300,
};

// A household has a handful of thermostats: the cap keeps a typo from firing
// dozens of cloud requests at every poll.
export const MAX_THERMOSTATS = 12;

/**
 * Serial numbers typed by the user (separated by commas, spaces or lines),
 * without duplicates.
 */
export function parseSerials(raw) {
  const serials = String(raw ?? '')
    .split(/[\s,;]+/)
    .filter(Boolean);
  return [...new Set(serials)].slice(0, MAX_THERMOSTATS);
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const hold = Number(raw.hold_hours ?? DEFAULT_CONFIG.hold_hours);
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    serial_numbers: String(raw.serial_numbers ?? ''),
    hold_hours: Number.isFinite(hold) && hold > 0 ? hold : DEFAULT_CONFIG.hold_hours,
    poll_frequency: Number.isFinite(poll) && poll >= 60 ? poll : DEFAULT_CONFIG.poll_frequency,
  };
}
