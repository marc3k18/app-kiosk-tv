// Shared with the author's wall tablet project (same code, French names kept). Changes for the TV: the sun always comes from Home Assistant (see soleil) and stays above the house (see astreX); what lies in the grass is raised above the tiles (see HAUSSE).
// The living scene: the sky, the weather and the seasons follow what happens outside.
// - The sky changes colour with the sun's elevation. The sun moves, the moon shows its real phase.
// - Home Assistant's weather brings clouds, rain, snow, sleet, fog and lightning.
// - The ground, the roof and small details follow the month: snow, snowman, melting, tulips, mowed lawn,
//   fireflies, falling leaves, pumpkins, geese.
// - Christmas lights twinkle, and disappear when the Christmas switch is off.
// Everything that moves is made of small HTML elements animated by transform or opacity: the big SVG drawing is never redrawn.
// Home Assistant also gives: the real rain and light at home, the wet ground, what is coming in the next hours,
// the fine strength of rain and snow, freezing rain, dew, hoar frost and mist, and the snow of the current storm.
// The wind turns a weather vane and bends the firs, the sun casts shadows, the thaw drips from the roof.
// To try a combination, add to the address:  #decor=meteo:lightning-rainy,elev:-20,mois:7,jour:15,vent:30,noel:on
window.Vivant = (function () {
  'use strict';
  var C = window.TABLETTE, K = 1778 / 1280, DY = 1000 - 800 * K;
  var cle = '', couches = null, horloge = null, vu = {}, essai = lireEssai(), reel = null, minuterieApercu = null, plie = false;

  function lireEssai() {
    var m = /decor=([^&]+)/.exec(decodeURIComponent(window.location.hash || '')), o = {};
    if (m) { m[1].split(',').forEach(function (x) { var p = x.split(':'); o[p[0]] = p[1]; }); }
    return o;
  }
  function el(id) { return document.getElementById(id); }
  function borne(x, a, b) { return Math.max(a, Math.min(b, x)); }
  var hasard = window.Scene.hasard, entre = window.Scene.entre, choix = window.Scene.choix;
  function rvb(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function melange(a, b, t) {
    var x = rvb(a), y = rvb(b), i, o = '#', v;
    for (i = 0; i < 3; i++) { v = Math.round(x[i] + (y[i] - x[i]) * t).toString(16); o += v.length < 2 ? '0' + v : v; }
    return o;
  }
  function attr(id, nom, v) { var e = el(id); if (e && e.getAttribute(nom) !== String(v)) { e.setAttribute(nom, v); } }
  // On the tablet's screen saver, the glucose reading takes the top middle: the sun and the moon move to the left corner of the sky.
  var VEILLE = document.body.classList.contains('veille'), LX = VEILLE ? 96 : 742, LY = VEILLE ? 170 : 196;
  // TV: the sun stays above the house, never under the TV panels.
  // Same course as the tablet (east to west from Home Assistant's azimuth), but squeezed above the house.
  function astreX(e) { return VEILLE ? 96 : 170 + (borne(e.azim, 60, 300) - 60) / 240 * 660; }
  // On the TV, scene x + 482 = screen x: from 652 to 1312, above the house (the cameras start at 1414).
  function ecranX(x) { return x * K; }
  function ecranY(y) { return y * K + DY; }

  // What happens outside, with the test values from the address when there are some.
  function soleil() {
    var s = window.HA && HA.etat(C.entites.soleil), a = (s && s.attributes) || {}, d = new Date(), h = d.getHours() + d.getMinutes() / 60;
    if (essai.elev !== undefined) { return { elev: +essai.elev, azim: essai.azim !== undefined ? +essai.azim : 180 }; }
    // TV: never a sun guessed from the device's clock. Without an answer from Home Assistant, keep the last position received.
    if (typeof a.elevation === 'number') { soleil.dernier = { elev: a.elevation, azim: typeof a.azimuth === 'number' ? a.azimuth : 180 }; }
    return soleil.dernier || null;
  }
  // A text state of Home Assistant, with its test value in the URL (underscores stand for spaces).
  function texte(cle, nom, defaut) {
    var v = window.HA && C.entites[cle] ? HA.valeur(C.entites[cle]) : null;
    if (essai[nom] !== undefined) { return String(essai[nom]).replace(/_/g, ' '); }
    return v === null || v === undefined || v === 'unknown' || v === 'unavailable' ? defaut : String(v);
  }
  // What is coming in the next hours, written by a Home Assistant automation as "type|hours|pressure drop|sentence":
  // type is neige, pluie, fin-neige, fin-pluie or rien; the drop is in hPa over the next three hours.
  // Test: #decor=vient:neige,vienth:2,chute:6
  function vient() {
    var p = texte('bientot', 'bientot', 'rien|0|0|').split('|'), o = { type: p[0] || 'rien', h: +p[1] || 0, chute: +p[2] || 0, texte: p[3] || '' };
    if (essai.vient !== undefined) { o.type = essai.vient; o.h = essai.vienth !== undefined ? +essai.vienth : 2; o.texte = ''; }
    if (essai.chute !== undefined) { o.chute = +essai.chute; }
    return o;
  }
  function moment() { var so = soleil(), e = so ? so.elev : null; return e === null ? null : (e > 6 ? 'jour' : (e > -6 ? 'crepuscule' : 'nuit')); }
  function mesure(cle, nom, defaut) {
    var v = window.HA && C.entites[cle] ? HA.nombre(C.entites[cle]) : null;
    return essai[nom] !== undefined ? +essai[nom] : (v === null ? defaut : v);
  }
  // The weather alerts in force (from the alert sensors in Home Assistant), on a single line.
  function avis() {
    var t = [];
    if (essai.avis !== undefined) { return essai.avis.replace(/_/g, ' '); }
    ['avisMeteo', 'avisTemp', 'avisVent'].forEach(function (c) {
      var v = window.HA && C.entites[c] ? HA.valeur(C.entites[c]) : null;
      if (v && ['off', 'unknown', 'unavailable', 'Désactivé'].indexOf(v) < 0) { t.push(String(v).replace(/\s+/g, ' ')); }
    });
    return t.join('   /   ');
  }
  // Snow on the ground comes from Home Assistant. The device only keeps the time of the last snowfall (fresh tracks)
  // and of the last rain (puddles, rainbow).
  function suivre(e) {
    var m = {}, t = Date.now(), mouille;
    try { m = JSON.parse(window.localStorage.getItem('tablette.dehors') || '{}') || {}; } catch (x) { m = {}; }
    // During a preview of a coming day (apercu), nothing is remembered: the real weather keeps its own traces.
    if (reel === null && (t - (m.t || 0) >= 60000 || !m.t)) {
      m.t = t;
      if (/snowy/.test(e.meteo) && e.temp <= 2) { m.fraiche = t; }
      if (/rainy|pouring/.test(e.meteo)) { m.pluie = t; }
      delete m.neige;
      try { window.localStorage.setItem('tablette.dehors', JSON.stringify(m)); } catch (x) { /* ignore */ }
    }
    mouille = /rainy|pouring/.test(e.meteo);
    // In test mode, snow on the ground follows the calendar, unless the address gives it.
    e.neige = essai.neige !== undefined ? +essai.neige : (essai.mois !== undefined ? (e.saison === 'hiver' ? 5 : 0) : borne(lu('neigeSol'), 0, 10));
    e.blanc = e.neige > 0.6;
    e.fraiche = essai.fraiche !== undefined ? essai.fraiche === 'on' : (!!m.fraiche && t - m.fraiche < 6 * 3600000);
    e.mouille = essai.mouille !== undefined ? essai.mouille === 'on' : (mouille || e.sol >= 1 || e.pleut || (!!m.pluie && t - m.pluie < 45 * 60000));
    // Puddle size, 1 to 3: the wet ground level of Home Assistant (yard rain sensor and rain fallen at the nearby station).
    e.flaques = e.mouille ? borne(Math.round(e.sol) || 2, 1, 3) : 0;
    // Thaw: snow on the ground and above zero. Glaze: freezing rain left ice behind.
    e.degel = e.blanc && e.temp > 0.5 && !/snowy/.test(e.meteo);
    e.verglas = e.glace >= 0.08;
    e.arc = essai.arc !== undefined ? essai.arc === 'on' : (!mouille && !!m.pluie && t - m.pluie < 45 * 60000 && e.elev > 4 && e.elev < 42 && (COUVERT[e.meteo] || 0) < 0.5);
  }
  // Moon altitude and snow on the ground come from Home Assistant (template sensors, see docs/home-assistant.md).
  function lu(cle) { return window.HA && C.entites[cle] ? HA.nombre(C.entites[cle]) : null; }
  // The date and the season come from Home Assistant (sensor.date and sensor.season), not from the device's clock.
  var SAISONS = { winter: 'hiver', spring: 'printemps', summer: 'ete', autumn: 'automne' };
  function dateHA() {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(window.HA && C.entites.date ? (HA.valeur(C.entites.date) || '') : '');
    return m ? { mois: +m[2], jour: +m[3] } : null;
  }
  var PHASES = { new_moon: 0, waxing_crescent: 0.125, first_quarter: 0.25, waxing_gibbous: 0.375, full_moon: 0.5, waning_gibbous: 0.625, last_quarter: 0.75, waning_crescent: 0.875 };
  function dehors() {
    var d = new Date(), s = soleil(), w = window.HA && HA.etat(C.entites.meteo), a = (w && w.attributes) || {};
    var calcul = (((d.getTime() / 86400000 - 10962.76) % 29.530588) + 29.530588) % 29.530588 / 29.530588;
    var nom = window.HA && C.entites.lune ? HA.valeur(C.entites.lune) : null, q = window.HA && C.entites.aqhi ? HA.nombre(C.entites.aqhi) : null;
    // The moon phase comes from Home Assistant. Between two phases, the computation gives the exact shape, as long as it stays in the same phase.
    if (nom === 'full_moon') { calcul = 0.5; } else if (nom === 'new_moon') { calcul = 0; }
    else if (PHASES[nom] !== undefined && Math.abs(calcul - PHASES[nom]) > 0.09) { calcul = PHASES[nom]; }
    var dh = dateHA(), mois = essai.mois !== undefined ? +essai.mois : (dh ? dh.mois : null), jour = essai.jour !== undefined ? +essai.jour : (dh ? dh.jour : null);
    // In test mode (#decor=mois:7), the season follows the month given in the address; otherwise it is Home Assistant's.
    var saison = essai.mois !== undefined ? ((mois === 12 || mois <= 2 || (mois === 3 && jour < 20) || (mois === 11 && jour >= 25)) ? 'hiver'
      : ((mois < 6 || (mois === 6 && jour < 21)) ? 'printemps' : ((mois < 9 || (mois === 9 && jour < 22)) ? 'ete' : 'automne')))
      : (window.HA && C.entites.saison ? (SAISONS[HA.valeur(C.entites.saison)] || null) : null);
    return {
      elev: s.elev, azim: s.azim, mois: mois, jour: jour, saison: saison,
      meteo: essai.meteo !== undefined ? essai.meteo : ((w && w.state) || ''),
      vent: essai.vent !== undefined ? +essai.vent : (typeof a.wind_speed === 'number' ? a.wind_speed : 8),
      noel: essai.noel !== undefined ? essai.noel === 'on' : (!!window.HA && HA.valeur(C.entites.noel) === 'on'),
      lune: essai.lune !== undefined ? +essai.lune : calcul,
      // The moon is only in the sky when it has really risen. Test: #decor=luneh:20
      luneh: essai.luneh !== undefined ? +essai.luneh : lu('luneHauteur'),
      aqhi: essai.aqhi !== undefined ? +essai.aqhi : (q === null ? 1 : q),
      couverture: typeof a.cloud_coverage === 'number' ? a.cloud_coverage : null,
      // The other weather and air quality measurements. Each has its test value in the address.
      temp: mesure('dehors', 'temp', 10), humidex: mesure('humidex', 'humidex', 10), froid: mesure('refroidissement', 'froid', 0),
      rafale: mesure('rafales', 'rafale', 10), dir: mesure('directionVent', 'dir', 270), mmh: mesure('intensitePluie', 'mmh', 1),
      risque: mesure('risqueOrage', 'risque', 0), uv: mesure('uv', 'uv', 3), visi: mesure('visibilite', 'visi', 16), pm25: mesure('pm25', 'pm25', 5),
      humid: mesure('humiditeDehors', 'humid', 60), proba: mesure('probaPluie', 'proba', 0), avis: avis(),
      // The alert level, from Home Assistant. Test: #decor=niveau:rouge
      niveau: essai.niveau !== undefined ? essai.niveau : ((window.HA && C.entites.avisNiveau && HA.valeur(C.entites.avisNiveau)) || 'aucun'),
      arrose: essai.arrose !== undefined ? essai.arrose === 'on' : (C.arrosage || []).some(function (id) { return !!window.HA && HA.valeur(id) === 'on'; }),
      // Computed by Home Assistant (template sensors "TP - Décor - ..."), each with its test value in the URL.
      // sol: wet ground, 0 to 3. pleut: real rain at home. sombre: real darkness of the sky, 0 to 1. glace: freezing rain glaze, 0 to 1.
      // tempete: centimetres of snow fallen in the current storm. force: fine strength of rain or snow (faible, moyenne, normale, forte,
      // with "averses" for showers). rosee: words among rosee (dew), gelee (hoar frost), brume (mist). vient: what is coming.
      // Test: #decor=sol:3,pleut:on,sombre:0.8,glace:0.7,tempete:12,force:forte_averses,rosee:gelee_brume
      sol: mesure('solMouille', 'sol', 0), pleut: texte('ilPleut', 'pleut', 'off') === 'on', sombre: borne(mesure('cielSombre', 'sombre', 0), 0, 1),
      glace: borne(mesure('verglas', 'glace', 0), 0, 1), tempete: Math.max(0, mesure('tempete', 'tempete', 0)),
      force: texte('forcePrecip', 'force', 'normale'), rosee: texte('rosee', 'rosee', 'rien'), vient: vient()
    };
  }

  var CIEL = [
    [-12, ['#030615', '#0A1642', '#1E3B7E', '#3E63AE']],
    [-6, ['#0B1440', '#27357F', '#6A5AA6', '#E08A7A']],
    [0, ['#1E2A6A', '#5A4A9A', '#E0708A', '#FFB36B']],
    [6, ['#3E73C8', '#7FA6E0', '#F2C4A0', '#FFD9A0']],
    [15, ['#3F86D9', '#6AA9E8', '#A9D0F5', '#DCEBFA']]
  ];
  var GRIS_JOUR = ['#667189', '#8791A4', '#A9B1BF', '#C6CCD6'], GRIS_NUIT = ['#05070F', '#0E1424', '#1B2438', '#2A3550'];
  var COUVERT = { 'partlycloudy': 0.15, 'cloudy': 0.6, 'fog': 0.7, 'rainy': 0.7, 'pouring': 0.85, 'snowy': 0.65, 'snowy-rainy': 0.7,
    'hail': 0.8, 'lightning': 0.88, 'lightning-rainy': 0.92, 'windy': 0.1, 'windy-variant': 0.4, 'exceptional': 0.5 };
  var NB_NUAGES = { 'sunny': 1, 'clear-night': 1, 'partlycloudy': 5, 'cloudy': 10, 'fog': 4, 'rainy': 11, 'pouring': 12, 'snowy': 9, 'snowy-rainy': 10,
    'hail': 11, 'lightning': 12, 'lightning-rainy': 12, 'windy': 3, 'windy-variant': 7, 'exceptional': 8 };
  // The daytime ground, by month: top of the gradient, bottom of the gradient, the middle wave, the front edge.
  var SOLS = {
    hiver: ['#F4F8FF', '#B9CBEF', '#DCE6F8', '#FFFFFF'], 3: ['#D9D6C2', '#A9A183', '#C9C4A8', '#E8E6DA'], 4: ['#B9C987', '#86A05C', '#9DB56E', '#C9D79C'],
    5: ['#9BD46E', '#58AA52', '#7CC062', '#B4E08A'], 6: ['#86CC66', '#3F9A4C', '#62B455', '#A2DB7C'], 7: ['#86CC66', '#3F9A4C', '#62B455', '#A2DB7C'],
    8: ['#93CC62', '#4C9A48', '#70B453', '#ACDB78'], 9: ['#A6C766', '#6B9A48', '#8AB257', '#BFD887'], 10: ['#CBB05C', '#9A7C3C', '#B4974B', '#DCC47A'],
    11: ['#A99C7E', '#7B6F59', '#93876B', '#C2B699']
  };

  function cielCouleurs(elev) {
    var i, a, b, t, o = [];
    if (elev <= CIEL[0][0]) { return CIEL[0][1].slice(); }
    for (i = 1; i < CIEL.length; i++) {
      if (elev <= CIEL[i][0]) {
        a = CIEL[i - 1]; b = CIEL[i]; t = (elev - a[0]) / (b[0] - a[0]);
        for (t = t, o = [], i = 0; i < 4; i++) { o.push(melange(a[1][i], b[1][i], t)); }
        return o;
      }
    }
    return CIEL[CIEL.length - 1][1].slice();
  }

  function creer(parent, classe) { var d = document.createElement('div'); d.className = classe; parent.appendChild(d); return d; }
  function preparer() {
    var s = el('tombe'), racine;
    if (couches || !s) { return !!couches; }
    racine = document.createElement('div'); racine.id = 'vif'; racine.className = 'abs';
    s.parentNode.insertBefore(racine, s.nextSibling);
    couches = { racine: racine, rayons: creer(racine, 'v-rayons'), voile: creer(racine, 'v-voile'), smog: creer(racine, 'v-smog'), chaleur: creer(racine, 'v-chaleur'), givre: creer(racine, 'v-givre'), etoiles: creer(racine, 'v-couche'), nuages: creer(racine, 'v-couche'),
      brume: creer(racine, 'v-couche'), vol: creer(racine, 'v-couche'), noel: creer(racine, 'v-couche'), betes: creer(racine, 'v-couche'),
      tombe: creer(racine, 'v-couche'), eclair: creer(racine, 'v-eclair') };
    couches.fond = document.createElement('div'); couches.fond.className = 'v-couche'; racine.insertBefore(couches.fond, couches.voile);
    couches.vapeur = creer(racine, 'v-couche'); couches.vent = creer(racine, 'v-couche'); couches.arrosoir = creer(racine, 'v-couche');
    // Low mist, the weather vane on the roof, and the glints and drops of dew, frost, glaze and thaw.
    couches.bas = creer(racine, 'v-couche'); couches.toit = creer(racine, 'v-couche v-chez'); couches.glace = creer(racine, 'v-couche');
    // The glass: over everything else on the screen, for rain drops and the weather alert banner.
    couches.vitre = creer(el('s'), 'v-vitre');
    couches.eclair.innerHTML = '<svg width="1778" height="700" viewBox="0 0 1778 700"><path id="v-foudre" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
    return true;
  }
  function vider(c) { c.textContent = ''; }
  // Each layer keeps the key of what it shows: it is only redone when what concerns it changed.
  // Before, everything started over (clouds, flakes, stars, alert banner) as soon as a single number moved outside.
  var cles = {};
  // Redo a layer with a cross-fade: the old one fades out over three seconds while the new one appears.
  function remplacer(nom) {
    var vieux = couches[nom], neuf = document.createElement('div');
    neuf.className = vieux.className.replace(/ v-(part|arrive)/g, '') + ' v-arrive';
    vieux.parentNode.insertBefore(neuf, vieux.nextSibling);
    vieux.className = vieux.className.replace(/ v-(part|arrive)/g, '') + ' v-part';
    window.setTimeout(function () { if (vieux.parentNode) { vieux.parentNode.removeChild(vieux); } }, 3200);
    couches[nom] = neuf;
    return neuf;
  }
  function point(parent, classe, x, y) { var i = document.createElement('i'); i.className = classe; i.style.left = Math.round(x) + 'px'; i.style.top = Math.round(y) + 'px'; parent.appendChild(i); return i; }

  // Clouds: blurry patches crossing the sky, more or fewer, darker or lighter.
  function nuages(e, couvert, jourT) {
    var nb = NB_NUAGES[e.meteo] === undefined ? 2 : NB_NUAGES[e.meteo], r, i, n, teinte, largeur, duree, k;
    // In fair weather, the number of clouds follows the cloud cover from the forecast.
    if (nb <= 5 && e.couverture !== null && essai.meteo === undefined) { nb = Math.max(nb <= 1 ? 0 : 3, Math.min(6, Math.round(e.couverture / 12))); }
    // Rain is coming (60 % and more): clouds multiply, darken and speed up.
    var menace = e.proba >= 60 && !/rainy|pouring|snowy|hail|lightning/.test(e.meteo);
    if (menace) { nb = Math.min(12, nb + 3); }
    r = hasard(31 + nb);
    var orage = /lightning|pouring/.test(e.meteo), pluie = /rainy|hail/.test(e.meteo);
    teinte = melange(couvert > 0.5 ? '#1E2742' : '#3A4670', orage ? '#565E70' : (pluie ? '#8690A2' : (couvert > 0.5 ? '#C4CBD6' : '#FFFFFF')), jourT);
    if (e.elev > -5 && e.elev < 7 && couvert < 0.5) { teinte = melange(teinte, '#FFB08A', 0.55); }
    if (menace) { teinte = melange(teinte, melange('#141A2E', '#5A6274', jourT), 0.5); }
    k = [nb, e.meteo, Math.round(e.vent / 10), menace, couvert > 0.5].join('|');
    if (k === cles.nuages) {
      // Same clouds as before: they keep going, only their tint follows the time of day.
      Array.prototype.forEach.call(couches.nuages.children, function (c) { c.style.color = teinte; });
    } else {
    cles.nuages = k; remplacer('nuages');
    for (i = 0; i < nb; i++) {
      n = creer(couches.nuages, 'v-nuage v-n' + (i % 3));
      largeur = entre(r, 300, 620) * (couvert > 0.5 ? 1.35 : 1);
      n.style.width = Math.round(largeur) + 'px'; n.style.height = Math.round(largeur * entre(r, 0.24, 0.34)) + 'px';
      n.style.top = Math.round(entre(r, -30, couvert > 0.5 ? 380 : 250)) + 'px';
      n.style.color = teinte; n.style.opacity = (nb <= 1 ? 0.4 : entre(r, 0.55, 0.92)).toFixed(2);
      duree = entre(r, 150, 300) / borne(0.6 + e.vent / 25, 0.6, 3.2) / (menace ? 1.7 : 1);
      n.style.animationDuration = duree.toFixed(0) + 's'; n.style.animationDelay = (-entre(r, 0, duree)).toFixed(0) + 's';
    }
    }
    // The real light outside: when it is much darker than a clear day, the veil thickens and darkens.
    couches.voile.style.opacity = borne(Math.max((couvert - 0.3) * 0.9, e.sombre * 0.5), 0, 0.55).toFixed(2);
    couches.voile.style.color = melange(melange('#0C1224', orage ? '#3F4656' : '#9AA5B8', jourT), '#2A3142', e.sombre * 0.7);
    vider(couches.brume);
    // Fog, or a lighter mist when visibility drops under 4 km.
    if (e.meteo === 'fog' || e.visi < 4) {
      for (i = 0; i < 4; i++) {
        n = creer(couches.brume, 'v-brume'); n.style.opacity = (e.meteo === 'fog' ? 0.55 : borne((4 - e.visi) / 4 * 0.5, 0.12, 0.5)).toFixed(2);
        n.style.top = (300 + i * 90) + 'px'; n.style.color = melange('#33405E', '#E3E8F0', jourT);
        n.style.animationDuration = (70 + i * 25) + 's'; n.style.animationDelay = (-i * 19) + 's';
        n.style.animationDirection = i % 2 ? 'alternate-reverse' : 'alternate';
      }
    }
  }

  // Everything that falls: rain, downpour, snow, sleet, leaves, petals.
  function semer(sorte, nb, r, e) {
    var i, f, duree;
    for (i = 0; i < nb; i++) {
      f = document.createElement('i'); f.className = 'v-' + sorte;
      f.style.left = entre(r, -8, 100).toFixed(1) + '%';
      duree = sorte === 'neige' ? entre(r, 8, 16) : (sorte === 'feuille' || sorte === 'petale' ? entre(r, 9, 17) : (sorte === 'gresil' ? entre(r, 0.9, 1.5) : entre(r, 0.6, 1.1)));
      f.style.animationDuration = duree.toFixed(2) + 's'; f.style.animationDelay = (-entre(r, 0, duree)).toFixed(2) + 's';
      // Showers: flakes and drops come in bursts (a second animation, the same rhythm for all of them).
      if (/averses/.test(e.force) && (sorte === 'neige' || sorte === 'pluie')) { f.style.animationDuration = duree.toFixed(2) + 's, 16s'; f.style.animationDelay = (-entre(r, 0, duree)).toFixed(2) + 's, 0s'; }
      if (sorte === 'neige') { f.style.width = f.style.height = choix(r, /forte/.test(e.force) ? [5, 6, 8, 11] : (/faible/.test(e.force) ? [3, 4, 5] : [4, 5, 6, 8])) + 'px'; f.style.opacity = choix(r, [0.5, 0.7, 0.9]); }
      if (sorte === 'feuille') { f.style.color = choix(r, ['#E0762A', '#C9462C', '#E8B33A', '#A8521F', '#D99A2B']); }
      if (sorte === 'petale') { f.style.color = choix(r, ['#FFC4DA', '#FFE3EE', '#FFFFFF']); }
      couches.tombe.appendChild(f);
    }
  }
  function tombe(e) {
    var r = hasard(21), m = e.meteo, sec = !/rainy|pouring|snowy|hail/.test(m), souffle = borne(Math.max(e.vent, e.rafale * 0.6) * 3, 10, 240), i, f;
    // Google's fine condition gives the strength (light, moderate, heavy) and tells showers from steady precipitation.
    var force = /faible/.test(e.force) ? 0.4 : (/moyenne/.test(e.force) ? 0.7 : (/forte/.test(e.force) ? 1.7 : 1)), averses = /averses/.test(e.force) && !sec;
    // Real rain at home (yard sensor and nearby station) that the weather service does not see yet: a light rain falls.
    var vraie = e.pleut && sec && e.temp > 0 && !e.blanc;
    var gouttes = Math.round(borne((45 + e.mmh * 22) * borne(force, 0.6, 1.3), 28, 190));
    var kt = [m, e.mois, e.saison, Math.round(e.vent / 10), Math.round(e.rafale / 10), Math.round(e.mmh), e.blanc, e.rafale >= 40, e.dir > 20 && e.dir < 160, e.temp <= 0, e.force, vraie].join('|');
    if (kt === cles.tombe) { return; }
    cles.tombe = kt; remplacer('tombe');
    couches.tombe.className = couches.tombe.className.replace(/ v-bouffees/g, '') + (averses ? ' v-bouffees' : '');
    couches.tombe.style.setProperty('--dx', Math.round(souffle) + 'px');
    couches.tombe.style.setProperty('--penche', (-Math.atan(souffle / 1060) * 180 / Math.PI).toFixed(1) + 'deg');
    if (m === 'rainy') { semer('pluie', gouttes, r, e); }
    if (vraie) { semer('pluie', 40, r, e); }
    if (m === 'pouring' || m === 'lightning-rainy') { semer('pluie', Math.max(120, gouttes), r, e); }
    // Blowing snow: in winter, when gusts go over 40 km/h, snow streams along the ground.
    if (e.blanc && e.rafale >= 40) {
      for (i = 0; i < 46; i++) {
        f = point(couches.tombe, 'v-poudre', entre(r, -400, -40), entre(r, 600, 990));
        f.style.animationDuration = entre(r, 1.6, 3.4).toFixed(2) + 's'; f.style.animationDelay = (-entre(r, 0, 3.4)).toFixed(2) + 's'; f.style.width = Math.round(entre(r, 30, 110)) + 'px';
      }
    }
    if (m === 'snowy') { semer('neige', Math.round(64 * force), r, e); }
    if (m === 'snowy-rainy') { semer('neige', Math.round(30 * force), r, e); semer('pluie', Math.round(40 * borne(force, 0.6, 1.3)), r, e); }
    if (m === 'hail') { semer('gresil', 60, r, e); }
    if (sec && e.saison === 'automne') { semer('feuille', e.mois === 10 ? 16 : 7, r, e); }
    if (sec && e.mois === 5) { semer('petale', 10, r, e); }
  }

  // Small creatures and stars: fireflies on summer nights, butterflies on fine days, twinkling stars.
  function betes(e, couvert) {
    var r = hasard(77), i, b, sec = !/rainy|pouring|snowy|hail|lightning|fog/.test(e.meteo);
    var kb = [e.meteo, e.saison, e.mois, e.jour, Math.round(e.elev / 5), e.elev < -8, e.elev < -4, e.elev > 8, Math.round(couvert * 5)].join('|');
    if (kb === cles.betes) { return; }
    cles.betes = kb; remplacer('betes'); remplacer('etoiles');
    if (sec && e.saison === 'ete' && e.elev < -4) {
      for (i = 0; i < 14; i++) {
        b = point(couches.betes, 'v-luciole', entre(r, 100, 1240), entre(r, 640, 960));
        b.style.animationDuration = entre(r, 3, 6).toFixed(1) + 's, ' + entre(r, 9, 16).toFixed(1) + 's'; b.style.animationDelay = (-entre(r, 0, 6)).toFixed(1) + 's, ' + (-entre(r, 0, 16)).toFixed(1) + 's';
      }
    }
    if (sec && e.elev > 8 && (e.saison === 'ete' || e.mois === 5)) {
      for (i = 0; i < 3; i++) {
        b = point(couches.betes, 'v-papillon', entre(r, 140, 1100), entre(r, 870, 950));
        b.style.color = choix(r, ['#FFB02E', '#FFFFFF', '#FFE36B']);
        b.style.animationDuration = entre(r, 14, 22).toFixed(1) + 's'; b.style.animationDelay = (-entre(r, 0, 20)).toFixed(1) + 's';
        b.innerHTML = '<b></b><b></b>';
      }
    }
    if (e.elev < -6 && couvert < 0.5) {
      for (i = 0; i < 26; i++) {
        b = point(couches.etoiles, 'v-etoile', entre(r, 100, 1770), entre(r, 6, 420));
        b.style.animationDuration = entre(r, 2.2, 5.5).toFixed(1) + 's'; b.style.animationDelay = (-entre(r, 0, 5)).toFixed(1) + 's';
      }
    }
  }

  // Christmas lights: a small glow twinkling over each bulb of the drawing.
  // The Christmas garland: the same code everywhere in the tablet project.
  // points: a list of [x, y] in page pixels; each bulb twinkles at its own pace.
  function guirlande(couche, points) {
    var cols = ['#FF5B5B', '#5BE08A', '#5BA8FF', '#FFD25B'], r = hasard(5), b;
    vider(couche);
    points.forEach(function (p, i) {
      b = point(couche, 'v-ampoule', p[0] - 5, p[1] - 5);
      b.style.color = cols[i % 4]; b.style.animationDuration = entre(r, 1.4, 3.6).toFixed(2) + 's'; b.style.animationDelay = (-entre(r, 0, 3)).toFixed(2) + 's';
    });
  }
  function noel(e) {
    var pts = [], i, x, y, L;
    if (cles.noel === String(e.noel)) { return; }
    cles.noel = String(e.noel);
    if (!e.noel) { vider(couches.noel); return; }
    for (i = 0, x = 4; x < 600; x += 21, i++) { pts.push([ecranX(Scene.mx(x)), ecranY(40 + (i % 2 ? 2 : 0) + 566)]); }
    for (L = 0; L <= 11; L++) {
      x = L <= 5 ? 608 + 49 * L / 5 : 657 + 57 * (L - 5) / 6;
      y = L <= 5 ? 36 - 46 * L / 5 : -10 + 24 * (L - 5) / 6;
      pts.push([ecranX(Scene.mx(x)), ecranY(y + 566)]);
    }
    guirlande(couches.noel, pts);
    sapins();
  }
  // A garland wound around the two snowy fir trees of the scene (the same drawing as scene.js: sapin(62, 716, 150, 78) and sapin(930, 706, 160, 80)).
  function sapins() {
    var cols = ['#FF5B5B', '#5BE08A', '#5BA8FF', '#FFD25B', '#FFFFFF'], r = hasard(11), b, n = 0;
    // Their own box, so that the lights bend with the firs in the gusts.
    var boite = creer(couches.noel, 'v-sapins-lum');
    [[62, 716, 150, 78], [930, 706, 160, 80]].forEach(function (s) {
      var haut = s[1] - s[2] + 14, bas = s[1] - s[2] * 0.14, t, a, x, y;
      for (t = 0; t <= 1.0001; t += 0.018) {
        a = t * 4.5 * 2 * Math.PI;
        if (Math.cos(a) < -0.15) { continue; }
        y = haut + t * (bas - haut);
        x = s[0] + Math.sin(a) * (s[3] / 2) * (0.18 + 0.72 * t);
        b = point(boite, 'v-ampoule v-sapin', ecranX(x) - 4, ecranY(y + t * 6) - 4);
        b.style.color = cols[n++ % cols.length]; b.style.animationDuration = entre(r, 1.2, 3.2).toFixed(2) + 's'; b.style.animationDelay = (-entre(r, 0, 3)).toFixed(2) + 's';
      }
      // The star on top.
      b = point(boite, 'v-etoile-sapin', ecranX(s[0]) - 9, ecranY(s[1] - s[2]) - 14);
    });
  }

  // The ground by month: what grows, what lies around, what melts. Drawn once in the SVG, without animation.
  function fleur(x, y, c, h) {
    return '<path d="M' + x + ' ' + y + 'v-' + h + '" stroke="#3F8A45" stroke-width="2"/><circle cx="' + x + '" cy="' + (y - h) + '" r="4" fill="' + c + '"/><circle cx="' + x + '" cy="' + (y - h) + '" r="1.6" fill="#FFE36B"/>';
  }
  function tulipe(x, y, c) {
    return '<path d="M' + x + ' ' + y + 'v-13" stroke="#3F8A45" stroke-width="2"/><path d="M' + (x - 4) + ' ' + (y - 13) + 'q4 6 8 0 l-1 -8 l-3 4 l-3 -4z" fill="' + c + '"/>';
  }
  function touffe(x, y, c) { return '<path d="M' + x + ' ' + y + 'l-3 -8M' + x + ' ' + y + 'v-10M' + x + ' ' + y + 'l3 -8" stroke="' + c + '" stroke-width="1.6" stroke-linecap="round"/>'; }
  function citrouille(x, y, k) {
    return '<g transform="translate(' + x + ',' + y + ') scale(' + k + ')"><ellipse cx="0" cy="-8" rx="12" ry="9" fill="#E8791F"/><ellipse cx="0" cy="-8" rx="5" ry="9" fill="#F29A3A"/><path d="M0 -17 q2 -6 6 -5" stroke="#4F7A2E" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
  }
  // The house is mirrored (scene.js): what touches the house is drawn as before then flipped with it (x -> 960 - x).
  function surMaison(m) { return m ? '<g transform="translate(960,0) scale(-1,1)">' + m + '</g>' : ''; }
  // TV: the tiles hide the bottom of the ground, so what lies in the grass (puddles, glaze, glints) sits a bit higher than on the tablet.
  var HAUSSE = 22;
  // The three firs of the scenery, as scene.js draws them: x, base, height, width.
  var SAPINS = [[62, 716, 150, 78], [930, 706, 160, 80], [968, 712, 112, 58]];
  // What lies on the fir branches: a glaze with small icicles (freezing rain) or a white edge (hoar frost).
  function surSapins(c, op, glacons) {
    var p = '', q = '';
    SAPINS.forEach(function (s) {
      var i, t, bas, hw, k;
      for (i = 0; i < 4; i++) {
        t = i / 4; bas = s[1] - s[2] + s[2] * (t * 0.82 + 0.42); hw = s[3] * (0.38 + 0.62 * (i + 1) / 4) / 2;
        p += 'M' + (s[0] - hw).toFixed(0) + ' ' + bas.toFixed(0) + ' Q' + s[0] + ' ' + (bas - 6).toFixed(0) + ' ' + (s[0] + hw).toFixed(0) + ' ' + bas.toFixed(0);
        if (glacons) { for (k = -2; k <= 2; k++) { q += 'M' + (s[0] + k * hw * 0.42).toFixed(0) + ' ' + (bas - 3 + Math.abs(k) * 1.5).toFixed(0) + 'v' + (4 + Math.abs(k + i) % 3 * 2); } }
      }
    });
    return '<g class="v-chez-svg" fill="none" stroke="' + c + '" stroke-linecap="round" opacity="' + op.toFixed(2) + '"><path d="' + p + '" stroke-width="' + (glacons ? 2.4 : 4) + '"/>' + (q ? '<path d="' + q + '" stroke-width="1.5"/>' : '') + '</g>';
  }
  // Shadows: the house and the firs cast a shadow away from the sun, long when it is low, gone under an overcast sky.
  function ombres(e, couvert) {
    var op = borne((0.5 - couvert) * 0.7, 0, 0.3) * borne((e.elev - 2) / 8, 0, 1) * (1 - e.sombre), sx = astreX(e), o = '', j;
    function jet(x, h) { var L = borne(h / Math.tan(Math.max(e.elev, 3) * Math.PI / 180), 0, h * 2.2) * 0.42; return [borne((x - sx) / 500, -1.2, 1.2) * L, 4 + L * 0.3]; }
    if (op < 0.03) { return ''; }
    SAPINS.forEach(function (s) {
      var q = jet(s[0], s[2]);
      o += '<polygon points="' + (s[0] - s[3] * 0.4).toFixed(0) + ',' + s[1] + ' ' + (s[0] + s[3] * 0.4).toFixed(0) + ',' + s[1] + ' ' + (s[0] + q[0]).toFixed(0) + ',' + (s[1] + q[1]).toFixed(0) + '"/>';
    });
    j = jet(560, 170); j[0] = borne(j[0], -90, 90);
    o += '<polygon points="262,721 858,721 ' + (858 + j[0]).toFixed(0) + ',' + (721 + j[1]).toFixed(0) + ' ' + (262 + j[0]).toFixed(0) + ',' + (721 + j[1]).toFixed(0) + '"/>';
    return '<g class="v-chez-svg" fill="' + (e.blanc ? '#4A63A8' : '#0B1A3A') + '" opacity="' + op.toFixed(2) + '">' + o + '</g>';
  }
  // Weather dependent details: snowbanks, fresh tracks, puddles, frosted windows, icicles, thaw, frosted or snowy car, freezing rain glaze.
  function details(e) {
    var o = '', m = '', WX = Scene.WX, i, x, r = hasard(90), L, t, g, base;
    // Snowbanks: deep snow on the ground, or a storm in progress. They rise with the centimetres fallen in the storm.
    if (e.blanc && (e.neige >= 6 || e.tempete >= 2)) {
      base = e.neige >= 6 ? e.neige : 3; t = Math.min(e.tempete, 20);
      // They only grow upwards: their foot stays where it was, clear of the room names.
      m += '<ellipse cx="400" cy="' + (716 - t * 0.35).toFixed(0) + '" rx="345" ry="' + (8 + base + t * 0.35).toFixed(0) + '" fill="#F4F8FF"/>';
      o += '<ellipse cx="930" cy="' + (742 - t * 0.5).toFixed(0) + '" rx="90" ry="' + (6 + base * 1.5 + t * 0.5).toFixed(0) + '" fill="#F4F8FF"/><ellipse cx="30" cy="' + (750 - t * 0.4).toFixed(0) + '" rx="60" ry="' + (5 + base + t * 0.4).toFixed(0) + '" fill="#EEF3FD"/>';
    }
    if (e.blanc && e.fraiche) {
      for (i = 0; i < 9; i++) { x = 495 + i * 13 + (i % 2 ? 5 : -5); m += '<ellipse cx="' + x + '" cy="' + (724 + i * 8.6).toFixed(0) + '" rx="4" ry="2.4" fill="#7F93C9" opacity=".55"/>'; }
      m += '<path d="M770 742 L850 800 M800 735 L890 800" stroke="#8FA3D6" stroke-width="5" stroke-linecap="round" opacity=".5" fill="none"/>';
    }
    // Puddles: few and small when the ground is only wet, more and larger when a lot of rain fell.
    if (e.mouille && !e.blanc) {
      m += '<polygon points="698,713 813,689 876,717 761,741" fill="#9FC0FF" opacity=".16"/><path d="M722 706v22M790 694v22" stroke="#FFC65C" stroke-width="5" stroke-linecap="round" opacity=".25"/>';
      L = e.flaques; t = L === 1 ? 0.6 : (L === 3 ? 1.35 : 1);
      for (i = 0; i < (L === 1 ? 2 : (L === 3 ? 6 : 4)); i++) {
        x = [150, 520, 700, 880, 330, 1060][i];
        o += '<ellipse cx="' + x + '" cy="' + (778 - HAUSSE + i % 2 * 8) + '" rx="' + ((46 + i % 4 * 8) * t).toFixed(0) + '" ry="' + (6 * t).toFixed(1) + '" fill="#C4DBFF" opacity=".75"/><ellipse cx="' + (x - 10) + '" cy="' + (776 - HAUSSE + i % 2 * 8) + '" rx="' + (16 * t).toFixed(0) + '" ry="1.6" fill="#fff" opacity=".6"/>';
      }
    }
    if (e.temp <= -12) {
      for (i = 0; i < WX.length; i++) {
        x = WX[i] + 100;
        m += '<path d="M' + x + ' 674 v-16 q12 10 22 8 q10 -6 18 2 q10 6 18 -4 v10z" fill="#EAF2FF" opacity=".5"/><path d="M' + x + ' 624 h16 l-16 14z M' + (x + 58) + ' 624 h-14 l14 12z" fill="#EAF2FF" opacity=".45"/>';
      }
    }
    if (e.temp <= -15) { for (x = 104; x < 700; x += 31) { L = Math.round(entre(r, 14, 30)); m += '<path d="M' + x + ' 598 L' + (x + 3) + ' ' + (598 + L) + ' L' + (x + 6) + ' 598Z" fill="#E3ECFF" opacity=".92"/>'; } }
    // Thaw: what is left of the icicles drips from the roof edge (the slush of the driveway is under the car, see maj).
    if (e.degel) {
      for (x = 120; x < 700; x += 62) { L = Math.round(entre(r, 7, 13)); m += '<path d="M' + x + ' 598 L' + (x + 2.5) + ' ' + (598 + L) + ' L' + (x + 5) + ' 598Z" fill="#E3ECFF" opacity=".85"/>'; }
    }
    // Snow on the car while it snows, thicker as the storm goes on; otherwise frosted windows at zero and below.
    t = Math.min(e.tempete, 14) * 0.6;
    if (/snowy/.test(e.meteo) || (e.blanc && e.tempete >= 1)) {
      m += '<g transform="translate(710,574)"><path d="M67 102 Q70 ' + (86 - t).toFixed(0) + ' 92 ' + (86 - t).toFixed(0) + ' Q114 ' + (86 - t).toFixed(0) + ' 117 102 Z" fill="#FFFFFF"/><path d="M40 127 Q44 ' + (116 - t * 0.6).toFixed(0) + ' 59 ' + (117 - t * 0.6).toFixed(0) + ' L60 122 Q47 122 45 128Z" fill="#FFFFFF"/></g>';
    } else if (e.temp <= 0) { m += '<g transform="translate(710,574)"><path d="M63 119 L73 106 Q75 104 78 104 H90 V119Z M94 104 H109 Q112 104 114 107 L120 119 H94Z" fill="#EAF2FF" opacity=".55"/></g>'; }
    // Freezing rain: a shiny glaze on the car, the driveway, the lawn and the fir branches.
    if (e.verglas) {
      g = borne(0.3 + e.glace * 0.6, 0.3, 0.9);
      m += '<g transform="translate(710,574)" fill="none" stroke="#E6F4FF" stroke-linecap="round" opacity="' + g.toFixed(2) + '"><path d="M68 101 H116" stroke-width="3"/><path d="M42 125 Q46 117 59 118" stroke-width="2.5"/><path d="M72 103v6M84 103v9M97 103v5M110 103v8" stroke-width="1.6"/></g>';
      for (i = 0; i < 4; i++) {
        x = [210, 560, 760, 1090][i];
        o += '<ellipse cx="' + x + '" cy="' + (780 - HAUSSE + i % 2 * 7) + '" rx="' + (70 + i * 10) + '" ry="5" fill="#E4F0FF" opacity="' + (g * 0.5).toFixed(2) + '"/><path d="M' + (x - 30) + ' ' + (778 - HAUSSE + i % 2 * 7) + ' h34" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity="' + (g * 0.8).toFixed(2) + '"/>';
      }
      o += surSapins('#DFF1FF', g, true);
    } else if (/gelee/.test(e.rosee)) { o += surSapins('#F2F7FF', 0.6, false); }
    return o + surMaison(m);
  }
  function sol(e) {
    var r = hasard(40 + e.mois), o = '', mm = '', i, x, y, m = e.mois, vert = SOLS[m] ? melange(SOLS[m][1], '#1F4A2A', 0.45) : '#2F6B3A';
    if (e.blanc) {
      if (m === 1 || m === 2) {
        // The snowman: right of the house, in front of the fir tree (the driveway is on the left since the mirror).
        o += '<g transform="translate(885,744)"><ellipse cx="0" cy="2" rx="20" ry="5" fill="#8CA5DA" opacity=".5"/><circle cx="0" cy="-12" r="14" fill="#FFFFFF"/><circle cx="0" cy="-33" r="10" fill="#FFFFFF"/><circle cx="0" cy="-49" r="7.5" fill="#FFFFFF"/>' +
          '<circle cx="-2.6" cy="-51" r="1.2" fill="#1B2140"/><circle cx="2.6" cy="-51" r="1.2" fill="#1B2140"/><path d="M0 -48 l8 2 l-8 1z" fill="#F0862A"/><path d="M-7 -42 h14 l-2 4 h-10z" fill="#D93A3A"/><path d="M4 -40 l5 12 h-5z" fill="#D93A3A"/>' +
          '<rect x="-6" y="-62" width="12" height="7" fill="#1B2140"/><rect x="-9" y="-56" width="18" height="2.5" fill="#1B2140"/><path d="M-10 -34 l-12 -8M10 -34 l12 -8" stroke="#6B4A2E" stroke-width="2" stroke-linecap="round"/>' +
          '<circle cx="0" cy="-30" r="1.3" fill="#1B2140"/><circle cx="0" cy="-24" r="1.3" fill="#1B2140"/>' + (m === 2 ? '<path d="M-4 -14 q-5 -6 0 -8 q4 0 4 4 q0 -4 4 -4 q5 2 0 8 l-4 4z" fill="#E0457B"/>' : '') + '</g>';
      }
      return o + details(e);
    }
    // Lawn mower stripes, all summer.
    if (m >= 6 && m <= 8) { for (x = -80; x < 1300; x += 150) { o += '<polygon points="' + x + ',668 ' + (x + 66) + ',668 ' + (x + 116) + ',800 ' + (x + 20) + ',800" fill="#fff" opacity=".07"/>'; } }
    // Melting snow leftovers, in March and April.
    if (m === 3 || m === 4) {
      for (i = 0; i < (m === 3 ? 12 : 5); i++) { x = entre(r, 0, 1280); y = choix(r, [entre(r, 778, 797), entre(r, 778, 797), x < 90 || x > 900 ? entre(r, 700, 730) : entre(r, 778, 797)]); o += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + entre(r, 26, 60).toFixed(0) + '" ry="' + entre(r, 4, 8).toFixed(0) + '" fill="#F4F8FF" opacity=".88"/>'; }
      mm += '<ellipse cx="400" cy="716" rx="300" ry="7" fill="#F4F8FF" opacity="' + (m === 3 ? 0.85 : 0.35) + '"/>';
    }
    // Grass: tufts, thicker as the season goes on.
    for (i = 0; i < (m === 3 ? 0 : (m === 4 ? 40 : (m === 11 ? 30 : (m === 12 || m <= 2 ? 14 : 90)))); i++) {
      x = entre(r, 0, 1280); y = choix(r, [entre(r, 702, 730), entre(r, 768, 798), entre(r, 768, 798)]);
      o += touffe(x.toFixed(0), y.toFixed(0), vert);
    }
    // The flower bed along the house (not in front of the door), and flowers in the lawn.
    if (m === 4) { for (x = 112; x < 690; x += 46) { if (x < 460 || x > 526) { mm += '<path d="M' + x + ' 718v-7" stroke="#3F8A45" stroke-width="2"/><ellipse cx="' + x + '" cy="709" rx="2.6" ry="4" fill="' + choix(r, ['#8E6BD9', '#FFE36B', '#FFFFFF']) + '"/>'; } } }
    if (m === 5) { for (x = 110; x < 692; x += 15) { if (x < 460 || x > 526) { mm += tulipe(x, 719, choix(r, ['#E8423F', '#FFC83A', '#FF7FB0', '#FFFFFF', '#B36BE0'])); } } }
    if (m >= 6 && m <= 9) {
      for (x = 108; x < 694; x += 12) { if (x < 460 || x > 526) { mm += fleur(x, 720, choix(r, ['#FF6B8A', '#FFFFFF', '#FFB02E', '#B58CFF', '#FF5B5B', '#6BC6FF']), Math.round(entre(r, 7, 14))); } }
      for (i = 0; i < 26; i++) { o += fleur(entre(r, 0, 1280).toFixed(0), entre(r, 772, 797).toFixed(0), choix(r, ['#FFFFFF', '#FFE36B', '#FFB8D1']), 6); }
    }
    if (m === 5) { for (i = 0; i < 34; i++) { x = entre(r, 0, 1280); y = entre(r, 772, 797); o += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="3" fill="#FFD83A"/>'; } }
    // Dead leaves in the fall, then October pumpkins on each side of the door.
    if (m >= 9 && m <= 11) {
      for (i = 0; i < (m === 9 ? 30 : (m === 10 ? 130 : 70)); i++) {
        x = entre(r, 0, 1280); y = choix(r, [entre(r, 700, 730), entre(r, 766, 798), entre(r, 766, 798)]);
        o += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="5" ry="2.6" fill="' + choix(r, ['#E0762A', '#C9462C', '#E8B33A', '#A8521F', '#8A5A2B']) + '" transform="rotate(' + Math.round(entre(r, -60, 60)) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0) + ')"/>';
      }
    }
    if (m === 10) { mm += citrouille(460, 720, 1) + citrouille(534, 722, 0.8) + citrouille(546, 724, 0.55); }
    return o + surMaison(mm) + details(e);
  }

  // What happens now and then: a lightning bolt, a flock of birds, a shooting star.
  function eclair() {
    var r = Math.random, x = 250 + r() * 1300, y = 0, d = 'M' + x.toFixed(0) + ' 0', c = couches.eclair;
    while (y < 420 + r() * 160) { x += (r() - 0.5) * 120; y += 40 + r() * 60; d += ' L' + x.toFixed(0) + ' ' + y.toFixed(0); }
    el('v-foudre').setAttribute('d', d);
    c.className = 'v-eclair'; void c.offsetWidth; c.className = 'v-eclair flash';
    // Thunder: the screen shakes for a split second.
    el('s').classList.add('v-secousse'); window.setTimeout(function () { el('s').classList.remove('v-secousse'); }, 450);
  }
  function vol(e) {
    var g = creer(couches.vol, 'v-vol'), nb, i, o, outardes = (e.mois === 10 || e.mois === 4) && Math.random() < 0.6;
    nb = outardes ? 9 : 2 + Math.floor(Math.random() * 4);
    g.style.top = Math.round(40 + Math.random() * 260) + 'px';
    if (Math.random() < 0.5) { g.className = 'v-vol v-retour'; }
    for (i = 0; i < nb; i++) {
      o = creer(g, 'v-oiseau');
      if (outardes) { o.style.left = (Math.abs(i - 4) * 26) + 'px'; o.style.top = ((i - 4) * 14) + 'px'; }
      else { o.style.left = Math.round(Math.random() * 90) + 'px'; o.style.top = Math.round(Math.random() * 50) + 'px'; }
      o.style.animationDelay = (-Math.random()).toFixed(2) + 's';
    }
    window.setTimeout(function () { if (g.parentNode) { g.parentNode.removeChild(g); } }, 46000);
  }
  function filante() {
    var f = point(couches.vol, 'v-filante', 500 + Math.random() * 1100, 20 + Math.random() * 180);
    window.setTimeout(function () { if (f.parentNode) { f.parentNode.removeChild(f); } }, 1500);
  }
  function plier(e) {
    var s = el('sapins'), b = couches.noel.querySelector('.v-sapins-lum'), a = borne(e.rafale / 10, 2, 7) * ((e.dir > 20 && e.dir < 160) ? 1 : -1);
    if (!s) { return; }
    plie = true;
    [s, b].forEach(function (x) { if (x) { x.style.setProperty('--plie', a.toFixed(1) + 'deg'); x.classList.add('v-plie'); } });
    window.setTimeout(function () { [s, b].forEach(function (x) { if (x) { x.classList.remove('v-plie'); } }); }, 1300);
    window.setTimeout(function () { plie = false; }, 2800);
  }
  // The weather vane on the roof: its arrow points where the wind comes from, seen from the front
  // (east on the right, like the clouds), and it wobbles more and faster as the gusts grow.
  function girouette(e) {
    var k = [Math.round(e.dir / 10), Math.round(e.rafale / 5)].join('|'), g = couches.toit.firstChild, s;
    if (k === cles.girouette && g) { return; }
    cles.girouette = k;
    if (!g) {
      g = creer(couches.toit, 'v-girouette'); g.innerHTML = '<i class="v-mat"></i><i class="v-croix"></i><i class="v-fleche"></i>';
      g.style.left = Math.round(ecranX(Scene.mx(120)) - 30) + 'px'; g.style.top = Math.round(ecranY(566 - 24) - 54) + 'px';
    }
    s = Math.sin(e.dir * Math.PI / 180); if (Math.abs(s) < 0.22) { s = s < 0 ? -0.22 : 0.22; }
    g.style.setProperty('--s', s.toFixed(2)); g.style.setProperty('--a', borne(e.rafale / 250, 0.02, 0.3).toFixed(2));
    g.style.setProperty('--t', borne(5 - e.rafale / 12, 0.7, 5).toFixed(1) + 's');
  }
  // The horizon, behind the mountains, drawn in the SVG.
  // What is coming: a bank of clouds on the side the wind comes from, bigger as the hour gets closer (six hours and less).
  // Barometer: when the pressure is to fall by 3 hPa and more in three hours, a heavy sky weighs on the horizon.
  function horizon(e, jourT) {
    var h = el('horizon'), o = '', c, k, x, neige = e.vient.type === 'neige', gauche = !(e.dir > 20 && e.dir < 160);
    if (!h) { return; }
    if (/^(neige|pluie)$/.test(e.vient.type) && e.vient.h <= 6) {
      c = melange(neige ? '#39425E' : '#161C30', neige ? '#98A1B6' : '#3E465C', jourT);
      attr('f0', 'stop-color', c); attr('f1', 'stop-color', c);
      // The home screen hides the horizon behind the house and the squares: the bank towers from the side, well into the sky.
      k = borne(1 - e.vient.h / 7, 0.2, 0.95); x = gauche ? -40 : 1320;
      o += '<g opacity="' + k.toFixed(2) + '" fill="url(#front)"><ellipse cx="' + x + '" cy="600" rx="' + (420 + k * 260).toFixed(0) + '" ry="' + (230 + k * 200).toFixed(0) + '"/><ellipse cx="' + (x + (gauche ? 380 : -380)) + '" cy="640" rx="' + (300 + k * 160).toFixed(0) + '" ry="' + (110 + k * 110).toFixed(0) + '"/></g>';
    }
    if (e.vient.chute >= 3) {
      c = melange('#05070F', '#3A4158', jourT); attr('l0', 'stop-color', c); attr('l1', 'stop-color', c);
      o += '<rect x="0" y="180" width="1280" height="480" fill="url(#lourd)" opacity="' + borne((e.vient.chute - 2) / 6, 0.25, 0.8).toFixed(2) + '"/>';
    }
    if (h.getAttribute('data-cle') !== o) { h.setAttribute('data-cle', o); h.innerHTML = o; }
  }
  function tic() {
    var e = vu, sec;
    if (!e.meteo && e.meteo !== '') { return; }
    sec = !/rainy|pouring|snowy|hail|lightning|fog/.test(e.meteo);
    if (/lightning/.test(e.meteo) && Math.random() < 1 / 6) { eclair(); }
    // Gusts: now and then the firs bend with the wind, their lights with them, then straighten up.
    // The drawing only moves during the gust, about a second: the rest of the time nothing is redrawn.
    if (e.rafale >= 20 && !plie && !document.body.classList.contains('en-ciel') && Math.random() < borne(e.rafale / 300, 0.07, 0.3)) { plier(e); }
    // A storm on its way: when the thunderstorm risk is 40 % or more, heat lightning in the distance, without bolts.
    if (!/lightning/.test(e.meteo) && e.risque >= 40 && e.elev < 10 && Math.random() < 1 / 22) { el('v-foudre').setAttribute('d', ''); couches.eclair.className = 'v-eclair'; void couches.eclair.offsetWidth; couches.eclair.className = 'v-eclair flash loin'; }
    if (sec && e.elev > 5 && e.saison !== 'hiver' && couches.vol.childNodes.length < 2 && Math.random() < 1 / 50) { vol(e); }
    // Shooting stars, many more during the Perseids (around August 12) and the Geminids (around December 13).
    if (sec && e.elev < -8 && (COUVERT[e.meteo] || 0) < 0.3 && Math.random() < (((e.mois === 8 && e.jour >= 10 && e.jour <= 14) || (e.mois === 12 && e.jour >= 12 && e.jour <= 15)) ? 1 / 6 : 1 / 70)) { filante(); }
  }

  // Extra effects: sunrise and sunset, milky way, moon halo, rainbow, morning mist, vent steam,
  // visible wind, sprinkler, drops on the glass, weather alert banner, snow on the panels, glass tinted by the weather.
  function extras(e, couvert) {
    var r = hasard(53), i, g, t, pluie = /rainy|pouring/.test(e.meteo), sec = !/rainy|pouring|snowy|hail|lightning|fog/.test(e.meteo);
    var vraie = e.pleut && sec && e.temp > 0 && !e.blanc, rosee = /rosee/.test(e.rosee) && !e.blanc, gelee = /gelee/.test(e.rosee), brume = /brume/.test(e.rosee), r2 = hasard(59);
    var illum = e.luneh > 0 ? 1 - Math.abs(e.lune - 0.5) * 2 : 0, b = document.body;
    var sx = ecranX(astreX(e)), sy = ecranY(252 - borne(e.elev, -4, 65) / 65 * 112);
    var aube = e.elev > -4 && e.elev < 8 && couvert < 0.6;
    var kx = [e.meteo, e.mois, aube ? Math.round(e.elev) + '/' + Math.round(e.azim / 2) : '', e.elev < -12, e.elev < -6, e.elev > -2 && e.elev < 12, e.azim < 180, Math.round(couvert * 5), Math.round(illum * 4),
      e.humid >= 85, e.arc, Math.round(astreX(e) / 100), e.temp <= -5, Math.round(e.rafale / 10), e.dir > 20 && e.dir < 160, e.arrose, e.blanc, e.avis, e.humidex >= 30 && e.elev > 0, e.froid <= -15, e.rosee, e.degel, e.verglas, vraie, Math.round(e.elev / 4)].join('|');
    if (kx === cles.extras) { return; }
    cles.extras = kx; remplacer('fond'); remplacer('vapeur'); remplacer('vent'); remplacer('arrosoir'); remplacer('vitre'); remplacer('bas'); remplacer('glace');
    if (e.elev > -4 && e.elev < 8 && couvert < 0.6) {
      g = creer(couches.fond, 'v-aube'); g.style.left = Math.round(sx - 700) + 'px'; g.style.top = Math.round(sy - 330) + 'px'; g.style.opacity = (0.8 - couvert).toFixed(2);
    }
    if (e.elev < -12 && couvert < 0.15 && illum < 0.3) {
      g = creer(couches.fond, 'v-voie');
      for (i = 0; i < 80; i++) { point(g, 'v-poussiere', entre(r, 0, 1500), 150 + entre(r, -1, 1) * entre(r, 0, 1) * 125).style.opacity = entre(r, 0.3, 0.9).toFixed(2); }
    }
    if (e.elev < -6 && e.humid >= 85 && couvert < 0.6 && illum > 0.4) {
      g = creer(couches.fond, 'v-anneau'); g.style.left = Math.round(ecranX(LX) - 190) + 'px'; g.style.top = Math.round(ecranY(LY) - 190) + 'px';
    }
    if (e.arc) { g = creer(creer(couches.fond, 'v-arc-ciel'), 'v-arc'); g.style.left = (sx < 889 ? 500 : -140) + 'px'; }
    // Low mist near the ground: humid summer mornings, or whenever the air is saturated (temperature at the dew point).
    // It has its own layer: the fog layer is emptied each time the clouds are checked.
    if ((sec && e.mois >= 6 && e.mois <= 9 && e.elev > -2 && e.elev < 12 && e.azim < 180 && e.humid >= 85) || brume) {
      for (i = 0; i < 2; i++) {
        g = creer(couches.bas, 'v-brume'); g.style.top = (590 + i * 70) + 'px'; g.style.color = melange('#56638A', '#F1F5FA', borne((e.elev + 6) / 21, 0, 1));
        g.style.opacity = (brume ? 0.45 : borne((12 - e.elev) / 24, 0.15, 0.5)).toFixed(2); g.style.animationDuration = (60 + i * 30) + 's';
      }
    }
    // Dew on the lawn, hoar frost: small glints in the grass.
    if (rosee || gelee) {
      for (i = 0; i < 18; i++) {
        g = point(couches.glace, 'v-eclat' + (rosee ? ' v-rosee' : ''), ecranX(entre(r2, 0, 1280)), ecranY(choix(r2, [entre(r2, 704, 728), entre(r2, 772, 798) - HAUSSE, entre(r2, 772, 798) - HAUSSE])));
        t = entre(r2, 2.4, 5.5); g.style.animationDuration = t.toFixed(1) + 's'; g.style.animationDelay = (-entre(r2, 0, t)).toFixed(1) + 's';
      }
    }
    // Freezing rain glaze: glints on the car, the firs, the driveway and the lawn.
    if (e.verglas) {
      [[158, 674, 1], [200, 696, 1], [173, 715, 1], [62, 640, 1], [40, 690, 1], [930, 625, 1], [950, 680, 1], [968, 650, 1], [560, 782, 0], [760, 780, 0], [1090, 786, 0], [210, 780, 0]].forEach(function (p) {
        g = point(couches.glace, 'v-eclat' + (p[2] ? ' v-chez' : ''), ecranX(p[0]), ecranY(p[2] ? p[1] : p[1] - HAUSSE));
        t = entre(r2, 1.8, 4.5); g.style.animationDuration = t.toFixed(1) + 's'; g.style.animationDelay = (-entre(r2, 0, t)).toFixed(1) + 's';
      });
    }
    // Thaw: drops fall from the roof edge, under each melting icicle.
    if (e.degel) {
      for (i = 0; i < 10; i++) {
        g = point(couches.glace, 'v-degel v-chez', ecranX(960 - (122.5 + i * 62)) - 2, ecranY(606));
        t = entre(r2, 1.6, 3.4); g.style.animationDuration = t.toFixed(1) + 's'; g.style.animationDelay = (-entre(r2, 0, t)).toFixed(1) + 's';
      }
    }
    if (e.temp <= -5) { for (i = 0; i < 3; i++) { point(couches.vapeur, 'v-vapeur', ecranX(Scene.mx(655)) - 10, ecranY(566) - 8).style.animationDelay = (-i * 1.7).toFixed(1) + 's'; } }
    couches.noel.style.setProperty('--balance', borne(e.rafale / 10, 0, 6).toFixed(1) + 'px');
    if (e.rafale >= 30) {
      for (i = 0; i < 7; i++) {
        g = point(couches.vent, 'v-vent', entre(r, -500, -200), entre(r, 120, 900)); g.style.width = Math.round(entre(r, 160, 380)) + 'px';
        t = entre(r, 4, 8); g.style.animationDuration = t.toFixed(1) + 's'; g.style.animationDelay = (-entre(r, 0, t)).toFixed(1) + 's';
      }
    }
    couches.vent.style.transform = (e.dir > 20 && e.dir < 160) ? 'scaleX(-1)' : '';
    if (e.arrose && !e.blanc) { g = creer(couches.arrosoir, 'v-arrosoir'); for (i = 0; i < 12; i++) { point(g, 'v-jet', 0, 0).style.animationDelay = (-i * 0.1).toFixed(1) + 's'; } }
    if (pluie || vraie || e.meteo === 'lightning-rainy') {
      for (i = 0; i < (vraie ? 6 : (e.meteo === 'rainy' ? 10 : 16)); i++) {
        g = point(couches.vitre, 'v-goutte', entre(r, 110, 1740), entre(r, 20, 880));
        t = entre(r, 8, 16); g.style.width = t.toFixed(0) + 'px'; g.style.height = (t * 1.25).toFixed(0) + 'px';
        t = entre(r, 7, 15); g.style.animationDuration = t.toFixed(1) + 's'; g.style.animationDelay = (-entre(r, 0, t)).toFixed(1) + 's';
      }
    }
    if (e.avis) {
      g = creer(couches.vitre, 'v-avis'); t = document.createElement('span'); t.textContent = e.avis; g.appendChild(t);
      t.style.animationDuration = Math.round(borne(e.avis.length / 5, 16, 120)) + 's';
    }
    b.classList.toggle('v-accumule', /snowy/.test(e.meteo));
    b.classList.toggle('v-alerte', !!e.avis);
    b.classList.toggle('v-t-chaud', e.humidex >= 30 && e.elev > 0);
    b.classList.toggle('v-t-froid', e.froid <= -15);
    b.classList.toggle('v-t-pluie', pluie);
  }

  function maj() {
    var e, k, c, i, couvert, jourT, gris, orage, p, s, scene, r, x, y, d, f, palette, clair;
    if (!preparer() || !soleil()) { return; }
    e = dehors();
    // No date or season from Home Assistant: wait, do not guess.
    if (!e.mois || !e.jour || !e.saison) { return; }
    // No moon altitude or snow on the ground from Home Assistant: wait too.
    if (e.luneh === null || (essai.neige === undefined && essai.mois === undefined && lu('neigeSol') === null)) { return; }
    suivre(e);
    if (document.body.getAttribute('data-avis') !== e.niveau) { document.body.setAttribute('data-avis', e.niveau); }
    k = [e.saison, e.mois, e.meteo, Math.round(e.elev), Math.round(e.azim / 2), e.noel, Math.round(e.vent / 5), Math.round(e.lune * 30), Math.round(borne(e.luneh, -1, 3) * 2), Math.round(e.aqhi), e.couverture === null ? '' : Math.round(e.couverture / 12),
      Math.round(e.neige), e.fraiche, e.mouille, e.arc, e.avis, e.arrose, e.proba >= 60, Math.round(e.humid / 5), e.temp <= -5, e.temp <= -12, e.temp <= -15, e.humidex >= 30, e.froid <= -15,
      Math.round(e.temp / 2), e.humidex >= 35, e.froid <= -25, Math.round(e.rafale / 10), e.dir > 20 && e.dir < 160, Math.round(e.mmh), e.risque >= 40, Math.round(e.uv / 3), Math.round(Math.min(e.visi, 5)), Math.round(e.pm25 / 10),
      e.sol, e.pleut, Math.round(e.sombre * 10), Math.round(e.glace * 5), Math.round(e.tempete), e.force, e.rosee, e.vient.type, Math.round(e.vient.h), Math.round(e.vient.chute), e.temp > 0.5, Math.round(e.dir / 10)].join('|');
    if (k === cle) { return; }
    cle = k; vu = e;
    scene = el('scene');
    couvert = COUVERT[e.meteo] || 0; jourT = borne((e.elev + 6) / 21, 0, 1); orage = /lightning|pouring/.test(e.meteo);

    // The sky: the colour of the hour, pulled towards grey by the cloud cover.
    c = cielCouleurs(e.elev);
    for (i = 0; i < 4; i++) {
      gris = melange(GRIS_NUIT[i], GRIS_JOUR[i], jourT);
      if (orage) { gris = melange(gris, '#10131C', 0.38); }
      // The real light outside: a truly dark day pulls the sky towards a darker grey, whatever the weather service says.
      if (e.sombre > 0) { gris = melange(gris, '#1A1F2E', e.sombre * 0.45); }
      attr('c' + i, 'stop-color', melange(c[i], gris, borne(couvert * 1.3 + e.sombre * 0.5, 0, 1)));
    }
    attr('nuages', 'display', 'none'); attr('couvert', 'display', 'none');

    // The sun follows its real course: it rises on the left, peaks in the middle, sets on the right.
    x = astreX(e); y = e.elev >= 0 ? 252 - borne(e.elev, 0, 65) / 65 * 112 : 252 - e.elev * 12;
    attr('soleil', 'cx', x.toFixed(0)); attr('soleil', 'cy', y.toFixed(0)); attr('halosoleil', 'cx', x.toFixed(0)); attr('halosoleil', 'cy', y.toFixed(0));
    // The sun turns red behind smoke (fine particles), and grows during a heat wave.
    attr('soleil', 'fill', e.pm25 >= 35 ? '#FF8A4A' : (e.elev < 8 ? '#FFD9A0' : '#FFF3C4'));
    attr('halosoleil', 'r', e.humidex >= 35 ? 240 : 170);
    attr('astre-jour', 'display', e.elev > -5 ? 'inline' : 'none'); attr('astre-jour', 'opacity', borne(1 - couvert * 1.15 - e.sombre, 0, 1).toFixed(2));
    s = couches.rayons.style;
    s.left = Math.round(ecranX(x) - 260) + 'px'; s.top = Math.round(ecranY(y) - 260) + 'px';
    s.opacity = (e.elev > 8 && couvert < 0.3 && e.pm25 < 35 && e.sombre < 0.3 ? borne(0.4 + e.uv * 0.04 + (e.humidex >= 35 ? 0.2 : 0), 0.4, 0.9) : 0);

    // The moon, the stars and the aurora: at night only. The moon shows its phase.
    attr('astres-nuit', 'display', e.elev < -4 ? 'inline' : 'none');
    attr('astres-nuit', 'opacity', (borne((-e.elev - 4) / 5, 0, 1) * borne(1 - couvert * 1.2, 0, 1)).toFixed(2));
    if (VEILLE) { attr('lune-g', 'transform', 'translate(' + (LX - 742) + ',' + (LY - 196) + ')'); }
    // Not risen: no moon. It fades in during its first degrees above the horizon.
    attr('lune-g', 'opacity', borne((e.luneh + 0.5) / 3, 0, 1).toFixed(2));
    p = e.lune; r = 42 * Math.abs(Math.cos(2 * Math.PI * p));
    d = 'M742 154 A42 42 0 0 ' + (p < 0.5 ? 0 : 1) + ' 742 238 A' + r.toFixed(1) + ' 42 0 0 ' + ((p < 0.25 || (p >= 0.5 && p < 0.75)) ? 0 : 1) + ' 742 154Z';
    attr('lune-ombre', 'd', Math.abs(p - 0.5) < 0.03 ? '' : d);
    // The full moon has a big halo. At new moon, almost nothing is left.
    attr('halolune', 'r', Math.round(60 + 190 * (1 - Math.abs(p - 0.5) * 2)));
    // Smog: when the air quality index rises, a yellowish veil covers the sky and the landscape.
    couches.smog.style.opacity = borne(Math.max((e.aqhi - 3) * 0.07, (e.pm25 - 25) / 150), 0, 0.5).toFixed(2);
    // Heat wave (humidex 35 and more): the air shimmers above the ground. Deep cold (wind chill -25 and less): frost in the corners.
    couches.chaleur.className = 'v-chaleur' + (e.humidex >= 35 && e.elev > 0 ? ' on' : '');
    couches.givre.style.opacity = e.froid <= -25 ? borne((-e.froid - 20) / 20, 0.25, 0.8).toFixed(2) : 0;
    // East wind pushes clouds and rain to the left, west wind to the right.
    couches.nuages.style.transform = couches.tombe.style.transform = (e.dir > 20 && e.dir < 160) ? 'scaleX(-1)' : '';
    scene.classList.toggle('sans-aurore', !(e.saison === 'hiver' && couvert < 0.2 && (e.jour % 3 === 0 || essai.aurore === 'on')));

    // The house: its walls get lighter by day, the roof is white with snow in winter and shingled the rest of the year.
    attr('m0', 'stop-color', melange('#343E72', '#5E6CA8', jourT)); attr('m1', 'stop-color', melange('#222950', '#4A5790', jourT));
    attr('mc0', 'stop-color', melange('#252C5A', '#4A5790', jourT)); attr('mc1', 'stop-color', melange('#161B3C', '#3A4578', jourT));
    if (e.blanc) { attr('t0', 'stop-color', melange('#C9D6F0', '#E8EEFA', jourT)); attr('t1', 'stop-color', melange('#EEF3FD', '#FFFFFF', jourT)); }
    else { attr('t0', 'stop-color', melange('#2E3764', '#59638F', jourT)); attr('t1', 'stop-color', melange('#3A4478', '#6C77A6', jourT)); }
    scene.classList.toggle('sans-neige', !e.blanc);

    // The ground: the month's colour, darker in the evening and at night. Snow stays bright under the moon.
    palette = e.blanc ? SOLS.hiver : (SOLS[e.mois] || SOLS[11]);
    f = [];
    for (i = 0; i < 4; i++) {
      if (e.blanc) { f.push(melange(melange(['#EAF1FC', '#8CA5DA', '#B5C6EA', '#F4F7FE'][i], ['#F6E6EC', '#B0A8D8', '#D5C8E6', '#FBEFF2'][i], borne((e.elev + 8) / 8, 0, 1)), palette[i], borne((e.elev - 2) / 10, 0, 1))); }
      else { f.push(melange(melange(melange(palette[i], '#0B1540', 0.7), melange(palette[i], '#6A4A7A', 0.35), borne((e.elev + 8) / 8, 0, 1)), palette[i], borne((e.elev - 2) / 10, 0, 1))); }
      // Frost on the ground: outside winter, at zero or below, the lawn turns white.
      if (!e.blanc && (e.temp <= 0 || /gelee/.test(e.rosee))) { f[i] = melange(f[i], '#E8F0FF', 0.38); }
    }
    attr('n0', 'stop-color', f[0]); attr('n1', 'stop-color', f[1]); attr('sol2', 'fill', f[2]); attr('sol3', 'fill', f[3]);
    scene.classList.toggle('sol-fonce', !e.blanc);
    // The driveway surface under the car (scene.js): slush during a thaw, a glaze after freezing rain.
    attr('sol-entree', 'fill', e.verglas ? '#DCEBFF' : '#7C8494'); attr('sol-entree', 'opacity', e.verglas ? (0.2 + e.glace * 0.4).toFixed(2) : (e.degel ? 0.55 : 0));
    attr('sol-traits', 'd', e.verglas ? 'M635 146 l40 -9 M680 156 l46 -10' : 'M630 142 L692 170 M686 130 L748 158'); attr('sol-traits', 'stroke', e.verglas ? '#FFFFFF' : '#59606F');
    attr('sol-traits', 'stroke-width', e.verglas ? 2 : 6); attr('sol-traits', 'opacity', e.verglas ? 0.6 : (e.degel ? 0.45 : 0));
    s = el('saison');
    if (s) {
      k = [e.blanc, e.mois, e.fraiche, e.mouille, e.temp <= -12, e.temp <= -15, e.temp <= 0, /snowy/.test(e.meteo), Math.round(e.neige), e.flaques, e.degel, e.verglas, Math.round(e.glace * 5), Math.round(e.tempete), /gelee/.test(e.rosee),
        Math.round(astreX(e) / 40), Math.round(Math.min(e.elev, 40) / 3), Math.round(Math.min(couvert, 0.5) * 10), Math.round(e.sombre * 5)].join('|');
      if (s.getAttribute('data-cle') !== k) { s.setAttribute('data-cle', k); s.innerHTML = ombres(e, couvert) + sol(e); } s.setAttribute('opacity', (0.5 + 0.5 * jourT).toFixed(2));
    }

    nuages(e, couvert, jourT); tombe(e); betes(e, couvert); noel(e); extras(e, couvert); girouette(e); horizon(e, jourT);
    if (!horloge) { horloge = window.setInterval(tic, 1000); }
  }

  // Preview (the tablet's Weather page): play the weather of a coming day in the sky for a few seconds, then come back to the real one.
  // o: test values like those of the URL (meteo, temp, vent...); without o, the preview stops at once.
  function apercu(o, ms) {
    var k;
    if (minuterieApercu) { window.clearTimeout(minuterieApercu); minuterieApercu = null; }
    if (reel === null) { reel = essai; }
    if (o) { essai = {}; for (k in reel) { essai[k] = reel[k]; } for (k in o) { essai[k] = o[k]; } }
    else { essai = reel; reel = null; }
    cle = ''; maj();
    if (o) { minuterieApercu = window.setTimeout(function () { apercu(null); }, ms || 15000); }
  }
  // oublier: the next maj redraws everything, even if nothing changed outside (after scene.js redid the base sky).
  // pause: the tablet's home page is hidden behind the screen saver; the scene timer stops (maj restarts it).
  function pause(oui) { if (oui && horloge) { window.clearInterval(horloge); horloge = null; } }
  // couche('tombe'): the layer of falling things, which the tablet's Lights page shows on its plan. Nothing changes on the home page.
  return { maj: maj, moment: moment, dehors: dehors, guirlande: guirlande, pause: pause, apercu: apercu, enApercu: function () { return reel !== null; }, oublier: function () { cle = ''; },
    couche: function (nom) { return couches ? couches[nom] || null : null; } };
})();
