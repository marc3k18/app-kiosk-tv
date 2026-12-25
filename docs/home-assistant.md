# Home Assistant setup

The dashboard only shows what Home Assistant gives it. Nothing is guessed on the TV: no clock, no date, no season, no sun position. This page lists what to prepare in Home Assistant. Every entity is configured in `public/config.js` (see `public/config.example.js`), and anything you leave out is simply not shown.

## A dedicated user and token

The TV has no keyboard, so it cannot log in. Give it its own long-lived access token:

1. In Home Assistant, Settings, People, Users, add a user for the TV. Make it a **non-administrator** and allow it to **log in from the local network only**.
2. Log in once as that user (in a private browser window), open its profile, Security, and create a **long-lived access token**.
3. Put the token in `token.js` (see [deployment.md](deployment.md)). Never commit it.

If the token is ever exposed, delete it from that user's profile and create a new one.

## Built-in integrations

| Integration | Entities used |
|---|---|
| [Time & Date](https://www.home-assistant.io/integrations/time_date/) | `sensor.time`, `sensor.date` |
| [Season](https://www.home-assistant.io/integrations/season/) | `sensor.season` |
| [Sun](https://www.home-assistant.io/integrations/sun/) | `sun.sun` (elevation, azimuth, next rising and setting) |
| [Moon](https://www.home-assistant.io/integrations/moon/) | `sensor.moon_phase` |
| Any weather integration | a `weather.*` entity with hourly and daily forecasts, plus optional sensors (temperature, feels-like, humidity, wind, gusts, precipitation, UV, visibility, air quality) |
| [Local Calendar](https://www.home-assistant.io/integrations/local_calendar/), Google Calendar, CalDAV... | `calendar.*` entities for the agenda |

## Template sensors for the scene

The scene needs two values that Home Assistant does not provide out of the box. Create them as template sensors (Settings, Devices & services, Helpers, Create helper, Template, Template a sensor).

### Moon altitude (degrees above the horizon)

Unit `°`. Uses your home location from Home Assistant.

```jinja
{%- set R = pi / 180 -%}
{%- set lat = state_attr('zone.home', 'latitude') | float(0) -%}
{%- set lon = state_attr('zone.home', 'longitude') | float(0) -%}
{%- set d = as_timestamp(now()) / 86400 - 10957.5 -%}
{%- set L = R * (218.316 + 13.176396 * d) -%}
{%- set M = R * (134.963 + 13.064993 * d) -%}
{%- set F = R * (93.272 + 13.229350 * d) -%}
{%- set l = L + R * 6.289 * sin(M) -%}
{%- set b = R * 5.128 * sin(F) -%}
{%- set e = R * 23.4397 -%}
{%- set ra = atan2(sin(l) * cos(e) - tan(b) * sin(e), cos(l)) -%}
{%- set dec = asin(sin(b) * cos(e) + cos(b) * sin(e) * sin(l)) -%}
{%- set H = R * (280.16 + 360.9856235 * d) + R * lon - ra -%}
{%- set phi = R * lat -%}
{%- set h = asin(sin(phi) * sin(dec) + cos(phi) * cos(dec) * cos(H)) / R -%}
{{ (h - 0.95 * cos(h * R)) | round(1) }}
```

### Snow on the ground (0 to 10)

Rises while it snows at 2 °C or less, melts under rain and when it is mild. Without data, it keeps its previous value. Replace the three entity ids with yours.

```jinja
{%- set before = this.state | float(-1) if this is defined and this.state is defined else -1 -%}
{%- set ok = has_value('weather.home') and has_value('sensor.home_temperature') and has_value('sensor.home_precipitation_intensity') -%}
{%- set cond = states('weather.home') -%}
{%- set temp = states('sensor.home_temperature') | float(0) -%}
{%- set mmh = states('sensor.home_precipitation_intensity') | float(0) -%}
{%- if before < 0 -%}
{%- set n = 5 if states('sensor.season') == 'winter' else 0 -%}
{%- elif not ok -%}
{%- set n = before -%}
{%- else -%}
{%- set h = [[(now() - this.last_updated).total_seconds() / 3600, 0] | max, 0.025] | min -%}
{%- set n = before -%}
{%- if 'snowy' in cond and temp <= 2 -%}{%- set n = n + h * (0.5 + mmh * 0.4) -%}
{%- elif ('rainy' in cond or 'pouring' in cond) and temp > 0 -%}{%- set n = n - h * 0.5 -%}{%- endif -%}
{%- if temp > 1 -%}{%- set n = n - h * temp * 0.04 -%}{%- endif -%}
{%- endif -%}
{{ ([[n, 0] | max, 10] | min) | round(3) }}
```

## Finer weather effects

Optional. The scene computes none of these: Home Assistant prepares each value, the page only draws it. An entity you leave out turns its effect off.

| Key in `entities` | State expected | Effect |
|---|---|---|
| `wetGround` | 0 to 3: dry, wet, puddles, large puddles | Number and size of the puddles |
| `rainingNow` | `on` when it really rains at home, else `off` | Light rain, even before the weather service sees it |
| `skyDarkness` | 0 to 1, from an outdoor light sensor compared with a clear day at the same sun elevation | Darker sky and clouds |
| `precipitationStrength` | `rien`, `faible`, `moyenne`, `normale` or `forte` (none to heavy), followed by ` averses` for showers | More or fewer drops and flakes, in bursts for showers |
| `freezingRain` | 0 to 1, grows while it rains at zero or below, melts above zero | Glaze on the car, the driveway, the lawn and the firs |
| `dewAndMist` | Words among `rosee` (dew), `gelee` (hoar frost), `brume` (mist), or `rien` | Glints in the grass, white fir branches, low mist |
| `stormSnow` | Centimetres fallen in the current storm | Snowbanks that rise, thicker snow on the car |
| `comingWeather` | `type\|hours\|drop\|sentence`: `type` is `neige`, `pluie`, `fin-neige`, `fin-pluie` or `rien`; `hours` until it happens; `drop` is the pressure fall forecast over three hours, in hPa | Cloud bank on the horizon, heavy sky when the barometer falls, and the sentence as the first chip under the clock |

The weather vane, the firs that bend in the gusts, the shadows and the thaw use entities the scene already has (wind direction and gusts, sun, temperature, snow on the ground).

## Weather alert banner

Up to three text sensors (`alertWeather`, `alertTemperature`, `alertWind`) are joined on one scrolling line across the top. A fourth sensor, `alertLevel`, picks the colour; its state is one of `rouge` (red), `orange`, `jaune` (yellow), `gris` (grey), `bulletin` (blue) or `aucun` (none). Build them as template sensors from your weather alert integration (for example [Environment Canada](https://www.home-assistant.io/integrations/environment_canada/) or [Meteoalarm](https://www.home-assistant.io/integrations/meteoalarm/)). A sensor that is `off`, `unknown` or `unavailable` is ignored.

## Alert cards

Each card in `alertCards` reads one or more sensors whose state is a list of problems, one per line, or empty when all is well. A template sensor is the easiest way to build one, for example a list of open doors:

```jinja
{{ states.binary_sensor | selectattr('attributes.device_class', 'eq', 'door') | selectattr('state', 'eq', 'on')
   | map(attribute='name') | join('\n') }}
```

Mind that a sensor state is limited to 255 characters.

## Glucose tile

Made for a continuous glucose monitor integration such as [Dexcom](https://www.home-assistant.io/integrations/dexcom/) or a LibreLinkUp custom integration:

- `value`: the glucose value (mmol/L or mg/dL, shown as is).
- `trend`: a trend sensor (`rising quickly`, `rising`, `rising slightly`, `steady`, `falling slightly`, `falling`, `falling quickly`, with spaces or underscores).
- `readingTime`: the time of the last reading. A reading older than 15 minutes is shown as stale (dashed frame, no colour, no arrow, and its age).
- `level`: a template sensor with `very_low`, `low`, `in_range`, `high` or `very_high` (French states `tres_bas`, `bas`, `cible`, `haut`, `tres_haut` also work). It picks the tile colour.
- `thresholds`: optional `input_number` helpers, if your `level` template uses them.

## Chips and lights

- **Chips** are counters (for example the number of open windows). A chip is hidden while its state is `0`.
- **Lights** are drawn in the windows of the house, in a fixed order (see `config.example.js`). Light groups can be given for two lamps that share one percentage label.
