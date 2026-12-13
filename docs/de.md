# NuHeat

NuHeat-Signature-Fußbodenheizungsthermostate: Sollwert, Modus, Temperatur. Die Thermostate werden über die **NuHeat-Cloud** (MyNuHeat-Konto) erreicht: es gibt keinen lokalen Zugriff.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **NuHeat** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und füllen Sie aus:

- **MyNuHeat-E-Mail** und **Passwort**: Ihr MyNuHeat-Konto (https://www.mynuheat.com);
- **Seriennummern der Thermostate**: eine oder mehrere, durch Kommas oder Leerzeichen getrennt (auf dem Thermostat aufgedruckt, in der MyNuHeat-App sichtbar);
- **Vorübergehendes Halten**: Stunden, die ein in Gladys gesetzter Sollwert gilt, bevor der Zeitplan weiterläuft (standardmäßig 3);
- **Aktualisierungsintervall**: wie oft die Cloud gelesen wird (standardmäßig 300 s, mindestens 60 s).

Speichern Sie und nutzen Sie dann **Verbindung testen**. Das Passwort wird nie protokolliert.

## Verwendung

Suchen Sie im Tab **Erkennung** und fügen Sie die Thermostate hinzu. Jedes hat vier Merkmale: **Temperatur**, **Solltemperatur** (steuerbar), **Modus** (0 = Zeitplan folgen, 1 = vorübergehend halten, 2 = dauerhaft halten, steuerbar) und **Heizzustand**. Ein gesetzter Sollwert wird vorübergehend gehalten (dauerhaft, wenn das Thermostat bereits dauerhaft hält); Modus 0 setzt den Zeitplan fort.

## Szenen und Dashboards

**Auslöser**: _Thermostat offline_, _Heizung gestartet oder gestoppt_ (filterbar nach Thermostat und Änderung).
**Aktionen**: _Solltemperatur einstellen_, _Zeitplan fortsetzen_, _Thermostate aktualisieren_.
**Widget** _Thermostate_: Temperatur, Sollwert, Heizzustand und Modus jedes Thermostats, mit Schaltfläche zum Fortsetzen des Zeitplans.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-nuheat/issues).
