# NuHeat

NuHeat Signature underfloor heating thermostats: setpoint, mode, temperature. The thermostats are reached through the **NuHeat cloud** (MyNuHeat account): there is no local access.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **NuHeat** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **MyNuHeat e-mail** and **password**: your MyNuHeat account (https://www.mynuheat.com);
- **Thermostat serial numbers**: one or several, separated by commas or spaces (printed on the thermostat, shown in the MyNuHeat app);
- **Temporary hold**: hours a target set from Gladys holds before the schedule resumes (3 by default);
- **Refresh interval**: how often the cloud is read (300 s by default, 60 s minimum).

Save, then use **Test the connection**. The password is never logged.

## Usage

In the **Discovery** tab, scan and add the thermostats. Each one has four features: the **temperature**, the **target temperature** (controllable), the **mode** (0 = follow the schedule, 1 = temporary hold, 2 = permanent hold, controllable) and the **heating** state. Setting a target holds it temporarily (or permanently if the thermostat is already on a permanent hold); setting the mode to 0 resumes the schedule.

## Scenes and dashboards

**Triggers**: _Thermostat offline_, _Heating started or stopped_ (filter by thermostat and change).
**Actions**: _Set the target temperature_, _Resume the schedule_, _Refresh the thermostats_.
**Widget** _Thermostats_: temperature, target, heating state and mode of each thermostat, with a button to resume the schedule.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-nuheat/issues).
