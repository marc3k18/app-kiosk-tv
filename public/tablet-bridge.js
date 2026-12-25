// Bridge between this project's configuration and the three files shared with the author's wall tablet project
// (ha.js, scene.js and vivant.js). Those files are kept identical to the tablet's, so they still read the tablet's
// global names (window.TABLETTE, window.TABLETTE_JETON) and its French entity keys. This file builds them from
// window.KIOSK_CONFIG and window.KIOSK_TOKEN. Load it after config.js and token.js, and before ha.js.
(function () {
  'use strict';
  var C = window.KIOSK_CONFIG || {}, E = C.entities || {};
  window.TABLETTE = {
    ha: C.homeAssistant,
    arrosage: C.sprinklers || [],
    numero: C.houseNumber || '',
    entites: {
      soleil: E.sun, meteo: E.weather, date: E.date, saison: E.season, lune: E.moonPhase, aqhi: E.airQuality,
      noel: E.christmasMode, luneHauteur: E.moonAltitude, neigeSol: E.snowOnGround,
      avisMeteo: E.alertWeather, avisTemp: E.alertTemperature, avisVent: E.alertWind, avisNiveau: E.alertLevel,
      dehors: E.outdoorTemperature, humiditeDehors: E.outdoorHumidity, rafales: E.windGust, directionVent: E.windDirection,
      refroidissement: E.windChill, humidex: E.humidex, probaPluie: E.precipitationProbability,
      intensitePluie: E.precipitationIntensity, risqueOrage: E.thunderstormProbability, uv: E.uvIndex, visibilite: E.visibility,
      solMouille: E.wetGround, ilPleut: E.rainingNow, cielSombre: E.skyDarkness, forcePrecip: E.precipitationStrength,
      verglas: E.freezingRain, rosee: E.dewAndMist, tempete: E.stormSnow, bientot: E.comingWeather
    }
  };
  // The Home Assistant access token, from token.js (served outside of Git). KIOSKTV_JETON is the older name.
  var token = window.KIOSK_TOKEN || window.KIOSKTV_JETON;
  if (token) { window.TABLETTE_JETON = token; }
})();
