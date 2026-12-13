// Handler of the `test_connection` manifest action (button of the
// Configuration screen): log in to the NuHeat cloud and read each thermostat.

export async function testConnection(service) {
  if (!service.config.email || !service.config.password) {
    return {
      en: 'Enter your NuHeat e-mail and password first.',
      fr: "Saisissez d'abord l'e-mail et le mot de passe NuHeat.",
      de: 'Geben Sie zuerst E-Mail und Passwort von NuHeat ein.',
      es: 'Introduzca primero el correo y la contraseña de NuHeat.',
    };
  }
  const total = service.serials.length;
  if (total === 0) {
    return {
      en: 'Enter at least one thermostat serial number.',
      fr: 'Saisissez au moins un numéro de série de thermostat.',
      de: 'Geben Sie mindestens eine Thermostat-Seriennummer ein.',
      es: 'Introduzca al menos un número de serie de termostato.',
    };
  }
  try {
    await service.client.authenticate();
  } catch {
    return {
      en: 'Login refused or NuHeat unreachable: check your e-mail and password.',
      fr: 'Connexion refusée ou NuHeat injoignable : vérifiez e-mail et mot de passe.',
      de: 'Anmeldung abgelehnt oder NuHeat nicht erreichbar: E-Mail und Passwort prüfen.',
      es: 'Acceso rechazado o NuHeat inaccesible: compruebe correo y contraseña.',
    };
  }
  const found = await service.refreshAll();
  return {
    en: `Connected: ${found} of ${total} thermostat(s) answered.`,
    fr: `Connecté : ${found} thermostat(s) sur ${total} ont répondu.`,
    de: `Verbunden: ${found} von ${total} Thermostat(en) haben geantwortet.`,
    es: `Conectado: ${found} de ${total} termostato(s) respondieron.`,
  };
}
