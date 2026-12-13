// -----------------------------------------------------------------------------
// Dashboard widget: the state of the thermostats, with a shortcut to resume
// the schedule. The content is declarative (`value`, `status`, `button`...):
// the core renders it with its own theme and translations.
//   - get(gladys, { service, ... })           registered with onWidgetGet;
//   - action(gladys, { actionKey, params, service }) registered with
//     onWidgetAction (a tapped `button` carrying an `action`).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, MODE, modeOf } from './devices/thermostat.js';

const logger = createLogger({ name: 'widgets' });

export const THERMOSTATS_WIDGET = 'thermostats';
const ACTIONS = { RESUME_SCHEDULE: 'resume_schedule' };

const MODE_LABEL = {
  [MODE.SCHEDULE]: { en: 'Schedule', fr: 'Programme', de: 'Zeitplan', es: 'Programa' },
  [MODE.TEMPORARY_HOLD]: {
    en: 'Temporary hold',
    fr: 'Maintien temporaire',
    de: 'Vorübergehend halten',
    es: 'Retención temporal',
  },
  [MODE.PERMANENT_HOLD]: {
    en: 'Permanent hold',
    fr: 'Maintien permanent',
    de: 'Dauerhaft halten',
    es: 'Retención permanente',
  },
};
const OFFLINE = { en: 'Offline', fr: 'Hors ligne', de: 'Offline', es: 'Sin conexión' };
const HEATING = { en: 'Heating', fr: 'Chauffe', de: 'Heizt', es: 'Calentando' };
const IDLE = { en: 'Idle', fr: 'Au repos', de: 'Ruht', es: 'En reposo' };

function statusOf(reading) {
  if (!reading) {
    return { value: '-', color: WIDGET_COLORS.NEUTRAL };
  }
  if (!reading.online) {
    return { value: OFFLINE, color: WIDGET_COLORS.DANGER };
  }
  return reading.heating
    ? { value: HEATING, color: WIDGET_COLORS.WARNING }
    : { value: IDLE, color: WIDGET_COLORS.SUCCESS };
}

export const WIDGETS = {
  [THERMOSTATS_WIDGET]: {
    async get(gladys, { service }) {
      logger.debug(`onWidgetGet <- ${THERMOSTATS_WIDGET}`);
      const components = [];
      for (const serial of service.serials) {
        const ids = gladys.externalIds('thermostat', serial);
        const reading = service.readings.get(serial);
        // Labels are capped by the core: keep the name short.
        const name = (reading?.room ?? serial).slice(0, 10);
        components.push(
          // Live tiles: they follow the published states, no refetch needed.
          {
            type: 'value',
            label: {
              en: `${name}: temperature`,
              fr: `${name} : température`,
              de: `${name}: Temperatur`,
              es: `${name}: temperatura`,
            },
            icon: 'thermometer',
            device_feature: ids.feature(FEATURE.TEMPERATURE),
          },
          {
            type: 'value',
            label: {
              en: `${name}: target`,
              fr: `${name} : consigne`,
              de: `${name}: Sollwert`,
              es: `${name}: consigna`,
            },
            icon: 'target',
            device_feature: ids.feature(FEATURE.TARGET),
          },
          {
            type: 'status',
            items: [
              {
                label: {
                  en: `${name}: state`,
                  fr: `${name} : état`,
                  de: `${name}: Zustand`,
                  es: `${name}: estado`,
                },
                icon: 'flame',
                ...statusOf(reading),
              },
              {
                label: {
                  en: `${name}: mode`,
                  fr: `${name} : mode`,
                  de: `${name}: Modus`,
                  es: `${name}: modo`,
                },
                icon: 'calendar',
                value: MODE_LABEL[reading ? modeOf(reading) : MODE.SCHEDULE],
                color: WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          // `params` are declared here and sent back as-is.
          {
            type: 'button',
            label: {
              en: `Schedule: ${name}`,
              fr: `Programme : ${name}`,
              de: `Zeitplan: ${name}`,
              es: `Programa: ${name}`,
            },
            icon: 'calendar',
            style: 'secondary',
            action: {
              key: ACTIONS.RESUME_SCHEDULE,
              params: { device: service.externalId(serial) },
            },
          },
        );
      }
      if (components.length === 0) {
        components.push({
          type: 'text',
          variant: 'body',
          text: {
            en: 'Add your thermostat serial numbers in the configuration.',
            fr: 'Ajoutez les numéros de série de vos thermostats dans la configuration.',
            de: 'Tragen Sie die Seriennummern Ihrer Thermostate in der Konfiguration ein.',
            es: 'Añada los números de serie de sus termostatos en la configuración.',
          },
        });
      }
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, params, service }) {
      logger.info(`onWidgetAction <- ${THERMOSTATS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.RESUME_SCHEDULE) {
        const serial = service.serialOfDevice({ external_id: params.device });
        if (!serial) {
          throw new Error('Unknown thermostat');
        }
        await service.resumeSchedule(serial);
        return {
          en: 'The schedule resumes.',
          fr: 'Le programme reprend.',
          de: 'Der Zeitplan wird fortgesetzt.',
          es: 'El programa se reanuda.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
