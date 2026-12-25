// Example configuration for app-kiosk-tv.
//
// Copy this file to `public/config.js` (or serve your own copy at `/config.js`, see docs/deployment.md)
// and replace every entity id with one from your Home Assistant. `config.js` is ignored by Git:
// keep your entity ids, calendars and addresses out of the repository.
//
// Any entity you leave out (or set to an empty string) is simply not shown. Nothing is guessed:
// the clock, the date, the season and the sky all come from Home Assistant.
//
// Text shown on screen is written in French by default (labels below, and fixed strings in dashboard.js).
window.KIOSK_CONFIG = {
  // Home Assistant WebSocket API. The access token is NOT here: see docs/deployment.md (token.js).
  homeAssistant: 'ws://homeassistant.local:8123/api/websocket',
  // go2rtc WebSocket API (standalone, or the one bundled with Frigate). The stream name is appended.
  go2rtc: 'ws://frigate.local:1984/api/ws?src=',
  // Safety margin on every side, as a fraction of the screen, for TVs that crop the edges (overscan).
  overscanMargin: 0.015,
  // Optional house number drawn on the gable of the house.
  houseNumber: '',

  entities: {
    // Date and Time integration, and the Season integration.
    time: 'sensor.time',
    date: 'sensor.date',
    season: 'sensor.season',
    sun: 'sun.sun',
    moonPhase: 'sensor.moon_phase',
    // Template sensors you create in Home Assistant (see docs/home-assistant.md).
    moonAltitude: 'sensor.moon_altitude',
    snowOnGround: 'sensor.snow_on_ground',

    // Finer weather effects (see docs/home-assistant.md). Each one you leave out turns its effect off.
    wetGround: 'sensor.wet_ground',
    rainingNow: 'sensor.raining_now',
    skyDarkness: 'sensor.sky_darkness',
    precipitationStrength: 'sensor.precipitation_strength',
    freezingRain: 'sensor.freezing_rain',
    dewAndMist: 'sensor.dew_and_mist',
    stormSnow: 'sensor.storm_snow',
    comingWeather: 'input_text.coming_weather',

    // Weather.
    weather: 'weather.home',
    outdoorTemperature: 'sensor.home_temperature',
    feelsLike: 'sensor.home_apparent_temperature',
    outdoorHumidity: 'sensor.home_humidity',
    windGust: 'sensor.home_wind_gust_speed',
    windDirection: 'sensor.home_wind_direction',
    windChill: 'sensor.home_wind_chill_temperature',
    humidex: 'sensor.home_heat_index_temperature',
    precipitationProbability: 'sensor.home_precipitation_probability',
    precipitationIntensity: 'sensor.home_precipitation_intensity',
    thunderstormProbability: 'sensor.home_thunderstorm_probability',
    uvIndex: 'sensor.home_uv_index',
    visibility: 'sensor.home_visibility',
    airQuality: 'sensor.home_aqhi',
    // A free text forecast shown under the weather panel.
    weatherText: 'input_text.weather_text',

    // Weather alert banner: up to three text sensors, and a level sensor
    // (rouge, orange, jaune, gris, bulletin or aucun) that picks the banner colour.
    alertWeather: 'sensor.weather_alert',
    alertTemperature: 'sensor.weather_alert_temperature',
    alertWind: 'sensor.weather_alert_wind',
    alertLevel: 'sensor.weather_alert_level',

    // Text under the clock.
    welcomeMessage: 'sensor.welcome_message',
    // Christmas decorations on the house when this is on.
    christmasMode: 'input_boolean.christmas_mode',
    // While this is on, calendars marked `work: true` are hidden.
    dayOff: 'input_boolean.day_off'
  },

  // Small chips under the welcome message, shown only when their value is not 0.
  // style: '' (default), 'pink', 'yellow' or 'red'.
  chips: [
    { label: 'Portes ouvertes', entity: 'sensor.open_doors_count', style: 'pink' },
    { label: 'Piles faibles', entity: 'sensor.low_battery_count', style: 'yellow' },
    { label: 'Hors ligne', entity: 'sensor.offline_entities_count', style: 'red' }
  ],

  // Calendars shown in the agenda, in this order, with their colour.
  // work: true hides the calendar while entities.dayOff is on. hide: a regular expression of event titles never shown.
  calendars: [
    { entity: 'calendar.family', color: '#ff5a4e' },
    { entity: 'calendar.work', color: '#ff9a3c', work: true, hide: /private/i },
    { entity: 'calendar.garbage', color: '#b07a4a' }
  ],

  // Optional: names to show instead of the calendar's own (without the detail in brackets), for calendars that only exist in English.
  eventNames: { 'Christmas Day': 'Noël', 'Boxing Day': 'Lendemain de Noël' },

  // Live cameras (go2rtc stream names). label is optional: without it, no name is written over the picture. personSensor draws an orange frame while someone is seen.
  cameras: [
    { label: 'Entrée', stream: 'driveway', personSensor: 'binary_sensor.driveway_person_occupancy' },
    { label: 'Sonnette', stream: 'doorbell', personSensor: 'binary_sensor.doorbell_person_occupancy' }
  ],

  // Alert cards: each entity holds one line per problem (newline separated) and is empty when all is well.
  // kind: 'critical' (red), 'maintenance' (amber) or 'notice' (blue).
  alertCards: [
    { title: 'Maison', kind: 'critical', entities: ['sensor.alerts_house'] },
    { title: 'Entretien', kind: 'maintenance', entities: ['sensor.alerts_maintenance'] },
    { title: 'Collectes', kind: 'notice', entities: ['sensor.alerts_garbage_pickup'] }
  ],

  // Shown under the alerts while it plays, if there is room left.
  mediaPlayer: { label: 'Cuisine', entity: 'media_player.kitchen' },

  // Tiles along the bottom, in this order (4 per row; with 9 tiles, 4 then 5).
  //   glucose:     a CGM reading with a 12 hour chart. Thresholds are input_number helpers.
  //   climate:     temperature and humidity on one line with a 12 hour chart, and an optional fan switch.
  //   power:       live power draw with a 12 hour chart (needs long-term statistics: a state_class on the sensor).
  //   network:     download and upload with a 12 hour chart (same requirement as power).
  //   temperature: a temperature with a 12 hour chart. fan: as for climate. plug: a switch drawn as a green (on) or red (off) dot.
  tiles: [
    { type: 'glucose', label: 'Glycémie', value: 'sensor.cgm_glucose_value', trend: 'sensor.cgm_glucose_trend',
      readingTime: 'sensor.cgm_glucose_reading_time', level: 'sensor.cgm_glucose_level',
      thresholds: { veryLow: 'input_number.glucose_very_low', low: 'input_number.glucose_low', high: 'input_number.glucose_high', veryHigh: 'input_number.glucose_very_high' } },
    { type: 'climate', label: 'Sous-sol', temperature: 'sensor.basement_temperature', humidity: 'sensor.basement_humidity', fan: 'switch.basement_fan' },
    { type: 'power', label: 'Électricité', entity: 'sensor.home_power' },
    { type: 'network', label: 'Internet', download: 'sensor.router_download', upload: 'sensor.router_upload' },
    { type: 'temperature', label: 'Réfrigérateur', entity: 'sensor.fridge_temperature', plug: 'switch.fridge_plug' },
    { type: 'temperature', label: 'Congélateur', entity: 'sensor.freezer_temperature', decimals: 0, plug: 'switch.freezer_plug' }
  ],

  // Lights drawn in the windows of the house, in the order scene.js expects:
  // master bedroom, bathroom, office, hallway, kitchen, living room, entrance, driveway left, driveway right, gable window.
  // group: an optional light group whose brightness is shown for consecutive lights sharing it.
  lights: [
    { label: 'Chambre', entity: 'light.master_bedroom' },
    { label: 'Bain', entity: 'light.bathroom' },
    { label: 'Bureau', entity: 'light.office' },
    { label: 'Corridor', entity: 'light.hallway' },
    { label: 'Cuisine', entity: 'light.kitchen' },
    { label: 'Salon', entity: 'light.living_room' },
    { label: 'Entrée', entity: 'light.entrance' },
    { label: 'Stationnement', entity: 'light.driveway_left', group: 'light.driveway' },
    { label: 'Stationnement', entity: 'light.driveway_right', group: 'light.driveway' },
    { label: 'Pignon', entity: 'light.gable' }
  ],

  // Lawn sprinkler switches: a sprinkler is drawn on the lawn while one is on.
  sprinklers: []
};
