// The dashboard: everything on a single 1920 x 1080 screen, for a TV with no keyboard or touch.
// Nothing scrolls, nothing rotates, nothing is touched. Every value comes from Home Assistant (or go2rtc for video):
// nothing is guessed on the device, not even the time of day.
(function () {
  'use strict';
  var C = window.KIOSK_CONFIG, HA = window.HA, Scene = window.Scene, E = C.entities;
  var chips = C.chips || [], calendars = C.calendars || [], cameras = C.cameras || [], alertCards = C.alertCards || [];
  var lights = C.lights || [], tiles = C.tiles || [], player = C.mediaPlayer || null;

  // On-screen text is in French.
  var WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var WEEKDAYS_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  var WEEKDAYS_ABBR = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var CONDITIONS = {
    'clear-night': 'Ciel dégagé', 'sunny': 'Ensoleillé', 'partlycloudy': 'Partiellement nuageux', 'cloudy': 'Nuageux',
    'fog': 'Brouillard', 'rainy': 'Pluie', 'pouring': 'Forte pluie', 'snowy': 'Neige', 'snowy-rainy': 'Neige et pluie',
    'windy': 'Venteux', 'windy-variant': 'Venteux', 'lightning': 'Orage', 'lightning-rainy': 'Orage', 'hail': 'Grêle', 'exceptional': 'Temps exceptionnel'
  };
  var GLYPHS = {
    'clear-night': '☾', 'sunny': '☀', 'partlycloudy': '⛅', 'cloudy': '☁', 'fog': '≋', 'rainy': '☂', 'pouring': '☂',
    'snowy': '❄', 'snowy-rainy': '❄', 'windy': '≈', 'windy-variant': '≈', 'lightning': 'ϟ', 'lightning-rainy': 'ϟ', 'hail': '❄', 'exceptional': '!'
  };
  var NO_DATA = '\u2014';
  var hourlyForecast = [], dailyForecast = [], agendaEvents = {}, history = {};

  function el(id) { return document.getElementById(id); }
  function escapeHtml(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function value(id) { return id ? HA.valeur(id) : null; }
  function number(id) { return id ? HA.nombre(id) : null; }
  function state(id) { return id ? HA.etat(id) : null; }
  // Number formatted the French way (decimal comma), never "-0". null when there is no number.
  function fmt(x, decimals) { if (x === null || x === undefined || isNaN(x)) { return null; } var t = Number(x).toFixed(decimals); if (parseFloat(t) === 0) { t = t.replace('-', ''); } return t.replace('.', ','); }
  function unitOf(id) { var e = state(id); return (e && e.attributes && e.attributes.unit_of_measurement) || ''; }
  // Writes HTML only when it changed, so animations are not restarted on every update. Returns true when it wrote.
  function setHtml(id, html) { var e = el(id); if (e && e.getAttribute('data-h') !== html) { e.setAttribute('data-h', html); e.innerHTML = html; return true; } return false; }
  // Set when the panel sizes must be measured again even if their content did not change (web fonts just loaded).
  var remeasure = true;
  function shortTime(d) { return d.getHours() + ' h' + (d.getMinutes() ? ' ' + String(d.getMinutes()).padStart(2, '0') : ''); }
  function wsToHttp(url) { return String(url).replace(/^ws/, 'http').replace(/\/api\/websocket$/, ''); }

  // Today and now, according to Home Assistant (sensor.date and sensor.time). null until Home Assistant sends them.
  function haToday() { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value(E.date) || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function haNow() { var d = haToday(), t = /^(\d{1,2}):(\d{2})$/.exec(value(E.time) || ''); if (!d || !t) { return null; } d.setHours(+t[1], +t[2], 0, 0); return d; }

  // ---------- Clock: Home Assistant's time and date, never the TV's clock ----------
  function renderClock() {
    var h = value(E.time), d = haToday();
    setHtml('clock', h && /^\d{1,2}:\d{2}$/.test(h) ? escapeHtml(h) : '');
    setHtml('date', d ? WEEKDAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() : '');
  }

  // ---------- Welcome message and chips (only the ones that are not 0) ----------
  function renderWelcome() {
    setHtml('welcome', escapeHtml(value(E.welcomeMessage) || ''));
    // What is coming in the next hours ("Neige vers 19 h"), a sentence prepared by Home Assistant: the first chip, only when there is one.
    var coming = String(value(E.comingWeather) || '').split('|')[3] || '';
    setHtml('chips', (coming ? '<span class="chip coming">' + escapeHtml(coming) + '</span>' : '') + chips.map(function (c) {
      var x = value(c.entity);
      if (x === null || x === '0' || x === '') { return ''; }
      return '<span class="chip ' + (c.style || '') + '">' + escapeHtml(c.label) + '<b>' + escapeHtml(x) + '</b></span>';
    }).join(''));
  }

  // The weather alert banner at the top is drawn by vivant.js, exactly as on the tablet.

  // ---------- Weather ----------
  // Animated weather icons (same drawing as the tablet), one per Home Assistant weather condition.
  function weatherIcon(condition, night) {
    var Y = '#FFC65C', N = '#DCE6FA', o;
    var sun = '<g class="i-spin"><circle cx="16" cy="16" r="5.5" fill="' + Y + '"/><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2.1 2.1M22.4 22.4l2.1 2.1M24.5 7.5l-2.1 2.1M9.6 22.4l-2.1 2.1" stroke="' + Y + '" stroke-width="2" stroke-linecap="round"/></g>';
    var moon = '<path class="i-breathe" d="M20.5 5.5a10 10 0 1 0 6 16.5A9 9 0 0 1 20.5 5.5z" fill="#F3E9C4"/>';
    var smallSky = night ? '<path class="i-breathe" d="M22 3.5a6.5 6.5 0 1 0 5.5 9.5A6 6 0 0 1 22 3.5z" fill="#F3E9C4"/>'
      : '<g class="i-spin"><circle cx="22" cy="10" r="4" fill="' + Y + '"/><path d="M22 2.5v2M22 15.5v2M14.5 10h2M27.5 10h2M16.7 4.7l1.4 1.4M25.9 13.9l1.4 1.4M27.3 4.7l-1.4 1.4M18.1 13.9l-1.4 1.4" stroke="' + Y + '" stroke-width="1.6" stroke-linecap="round"/></g>';
    var lowCloud = '<path class="i-drift" d="M9 25a5 5 0 0 1-.6-10 7 7 0 0 1 13.4-1.6A5.8 5.8 0 0 1 22.5 25H9z" fill="' + N + '"/>';
    var highCloud = '<path class="i-drift" d="M9 20a5 5 0 0 1-.6-10 7 7 0 0 1 13.4-1.6A5.8 5.8 0 0 1 22.5 20H9z" fill="' + N + '"/>';
    function drop(x, d, fast) { return '<path class="i-fall d' + d + (fast ? ' fast' : '') + '" d="M' + x + ' 22v4" stroke="#7FB6FF" stroke-width="2.2" stroke-linecap="round"/>'; }
    function flake(x, d) { return '<circle class="i-fall slow d' + d + '" cx="' + x + '" cy="23.5" r="1.8" fill="#fff"/>'; }
    function hailstone(x, d) { return '<circle class="i-fall fast d' + d + '" cx="' + x + '" cy="23.5" r="1.8" fill="#BFE0FF"/>'; }
    var bolt = '<path class="i-blink" d="M17 18l-4.5 6.5h3.2l-1.2 5.5 5.5-7.5h-3.2l2.2-4.5z" fill="#FFD25B"/>';
    switch (condition) {
      case 'sunny': o = sun; break;
      case 'clear-night': o = moon; break;
      case 'partlycloudy': o = smallSky + lowCloud; break;
      case 'fog': o = '<path class="i-drift" d="M6 11h20M9 16.5h17M6 22h18" stroke="' + N + '" stroke-width="2.4" stroke-linecap="round" fill="none"/>'; break;
      case 'rainy': o = highCloud + drop(11, 1) + drop(16, 2) + drop(21, 3); break;
      case 'pouring': o = highCloud + drop(10, 1, true) + drop(14, 2, true) + drop(18, 3, true) + drop(22, 1, true); break;
      case 'snowy': o = highCloud + flake(11, 1) + flake(16, 2) + flake(21, 3); break;
      case 'snowy-rainy': o = highCloud + drop(11, 1) + flake(16, 2) + drop(21, 3); break;
      case 'hail': o = highCloud + hailstone(11, 1) + hailstone(16, 2) + hailstone(21, 3); break;
      case 'lightning': o = highCloud + bolt; break;
      case 'lightning-rainy': o = highCloud + bolt + drop(9, 1) + drop(23, 3); break;
      case 'windy': case 'windy-variant': o = '<path class="i-drift" d="M5 12h13a3 3 0 1 0-3-3M5 18h19a3 3 0 1 1-3 3M5 24h9" stroke="' + N + '" stroke-width="2.2" stroke-linecap="round" fill="none"/>'; break;
      default: o = lowCloud;
    }
    return '<svg class="weather-icon" width="38" height="38" viewBox="0 0 32 32" aria-hidden="true">' + o + '</svg>';
  }

  function renderWeather() {
    var cond = value(E.weather), w = state(E.weather), feels = fmt(number(E.feelsLike), 0), temp = fmt(number(E.outdoorTemperature), 0);
    var wind = w && w.attributes ? w.attributes.wind_speed : null, gust = fmt(number(E.windGust), 0), hum = fmt(number(E.outdoorHumidity), 0), lines = [];
    lines.push(cond ? (CONDITIONS[cond] || cond) : 'Météo indisponible');
    // The feels-like temperature sits on the title line, at the far right.
    setHtml('feels-like', feels !== null ? 'Ressenti ' + feels + '°' : '');
    if (wind !== null && wind !== undefined) { lines.push('vent ' + fmt(wind, 0) + ' km/h' + (gust !== null ? ', rafales ' + gust : '')); }
    if (hum !== null) { lines.push('humidité ' + hum + ' %'); }
    var changed = setHtml('now', '<span class="now-icon">' + (cond ? weatherIcon(cond, value(E.sun) === 'below_horizon') : '') + '</span><span class="now-temp">' + (temp === null ? '?' : temp) +
      '°</span><span class="now-lines">' + lines.map(escapeHtml).join('<br>') + '</span>');
    var text = value(E.weatherText);
    changed |= setHtml('weather-text', escapeHtml(text === null ? 'Présentement indisponible' : text));
    // Only the coming hours (current hour included): never a past hour if Home Assistant is late with the forecast.
    var now = haNow(), coming = hourlyForecast.filter(function (f) { return !now || new Date(f.datetime).getTime() > now.getTime() - 3600000; });
    changed |= setHtml('hourly', coming.slice(0, 6).map(function (f) {
      var d = new Date(f.datetime);
      return '<div><span>' + d.getHours() + ' h</span><i>' + (GLYPHS[f.condition] || '') + '</i><b>' + fmt(f.temperature, 0) + '°</b></div>';
    }).join(''));
    var endOfToday = haToday(); if (endOfToday) { endOfToday.setHours(23, 59, 59, 0); }
    changed |= setHtml('daily', dailyForecast.filter(function (f) { return endOfToday && new Date(f.datetime) > endOfToday; }).slice(0, 6).map(function (f) {
      var d = new Date(f.datetime);
      return '<div><span>' + WEEKDAYS_SHORT[d.getDay()] + '</span><i>' + weatherIcon(f.condition, false) + '</i><b>' + fmt(f.temperature, 0) + '°</b> <small>' +
        (f.templow !== undefined && f.templow !== null ? fmt(f.templow, 0) + '°' : '') + '</small><em>' +
        (typeof f.precipitation_probability === 'number' ? f.precipitation_probability + ' %' : '') + '</em></div>';
    }).join(''));
    // Measuring forces a layout: only when something in the panel changed.
    if (changed || remeasure) { compactWeather(); }
  }
  // Text first: if the forecast text overflows the panel, the forecasts shrink one step at a time, never the text.
  // Measured once the hours and days are in place.
  function compactWeather() {
    var panel = el('weather-panel'), text = el('weather-text'), steps = ['compact', 'compact-2', 'compact-3'], i;
    function overflows() { return text.getBoundingClientRect().bottom > panel.getBoundingClientRect().bottom - 8; }
    steps.forEach(function (c) { panel.classList.remove(c); });
    for (i = 0; i < steps.length && overflows(); i++) { panel.classList.add(steps[i]); }
  }

  // ---------- Agenda: the coming days, as many as fit in the panel ----------
  var AGENDA_DAYS = 14;
  function loadAgenda() {
    var from = haToday(), to = haToday(); if (!from || !calendars.length) { return; } to.setDate(to.getDate() + AGENDA_DAYS);
    HA.appeler('calendar', 'get_events', calendars.map(function (c) { return c.entity; }), { start_date_time: from.toISOString(), end_date_time: to.toISOString() }, function (r) {
      if (r) { agendaEvents = r; renderAgenda(); }
    });
  }
  // The same event listed twice in a day (two holiday calendars, or "Boxing Day (Government Holiday)" and
  // "Boxing Day (Regional Holiday)") takes one line. Only for the same time and colour; the detail in brackets
  // is dropped only when it is what differs.
  function base(t) { return t.replace(/\s*\([^)]*\)\s*$/, ''); }
  // Some calendars only exist in English: their event names are translated from the configuration (eventNames).
  // The detail in brackets is not part of the name. An event that is not in the list keeps its own name.
  var eventNames = C.eventNames || {};
  function eventName(t) { var k = base(t); return Object.prototype.hasOwnProperty.call(eventNames, k) ? eventNames[k] : t; }
  function mergeDuplicates(events) {
    var kept = [];
    events.forEach(function (x) {
      var twin = kept.filter(function (y) { return y.sort === x.sort && y.color === x.color && base(y.summary) === base(x.summary); })[0];
      if (!twin) { kept.push(x); } else if (twin.summary !== x.summary) { twin.summary = base(x.summary); }
    });
    return kept;
  }
  function renderAgenda() {
    var dayOff = value(E.dayOff) === 'on', days = [], i, j, cal, events, ev, start, end, k, now = haNow(), html = '';
    var today = haToday();
    if (!today || !now) { return; }
    for (k = 0; k < AGENDA_DAYS; k++) { days.push([]); }
    for (i = 0; i < calendars.length; i++) {
      cal = calendars[i];
      if (cal.work && dayOff) { continue; }
      events = (agendaEvents[cal.entity] && agendaEvents[cal.entity].events) || [];
      for (j = 0; j < events.length; j++) {
        ev = events[j];
        if (cal.hide && cal.hide.test(ev.summary || '')) { continue; }
        var allDay = !/T/.test(ev.start);
        start = allDay ? new Date(ev.start + 'T00:00:00') : new Date(ev.start);
        end = allDay ? new Date(ev.end + 'T00:00:00') : new Date(ev.end);
        if (end <= now) { continue; }
        for (k = 0; k < AGENDA_DAYS; k++) {
          var dayStart = new Date(today); dayStart.setDate(dayStart.getDate() + k);
          var dayEnd = new Date(dayStart); dayEnd.setDate(dayEnd.getDate() + 1);
          if (start < dayEnd && end > dayStart) {
            var whole = allDay || start < dayStart;
            days[k].push({ sort: whole ? -1 : start.getTime(), time: whole ? '' : shortTime(start), summary: eventName(ev.summary || ''), color: cal.color });
          }
        }
      }
    }
    for (k = 0; k < AGENDA_DAYS; k++) {
      // Days with nothing planned are skipped, today included: the list starts at the next day that has events.
      if (!days[k].length) { continue; }
      days[k].sort(function (a, b) { return a.sort - b.sort; });
      start = new Date(today); start.setDate(start.getDate() + k);
      var label = k === 0 ? 'auj.' : (k === 1 ? 'demain' : WEEKDAYS_ABBR[start.getDay()] + ' ' + start.getDate());
      // One line per event: the day once, on its first line, and the time at the far right (none for a whole day).
      html += mergeDuplicates(days[k]).map(function (x, n) {
        return '<div class="event' + (n ? '' : ' new-day') + '"><span class="day">' + (n ? '' : label) + '</span><span class="bar" style="background:' + x.color + '"></span><span class="summary">' +
          escapeHtml(x.summary) + '</span><span class="time">' + escapeHtml(x.time) + '</span></div>';
      }).join('');
    }
    if (!html) { html = '<div class="event empty">Rien de prévu</div>'; }
    if (setHtml('agenda', html) || remeasure) { fitAgenda(); }
  }
  // Keep only what fits in the panel, without cutting a line.
  function fitAgenda() {
    var list = el('agenda'), panel = el('agenda-panel'), bottom;
    if (!list || !panel) { return; }
    // Start again from the full list: lines removed by an earlier measure may fit now.
    if (remeasure) { list.innerHTML = list.getAttribute('data-h') || ''; }
    bottom = panel.getBoundingClientRect().bottom - 6;
    while (list.lastElementChild && list.lastElementChild.getBoundingClientRect().bottom > bottom) {
      list.removeChild(list.lastElementChild);
    }
  }

  // ---------- Cameras: live video from go2rtc ----------
  // The go2rtc player can stay stuck on a black picture (a WebRTC connection that never completes keeps it from
  // reconnecting). A watchdog starts a fresh player when a camera's picture has not moved for 45 seconds.
  var CAMERA_STALL = 45000, cameraWatch = [];
  // A 1920 pixel wide picture shown 470 pixels wide by the browser's compositor skips pixels: fine lines turn jagged.
  // Each new frame is drawn on a canvas of the exact size on screen instead, with smooth scaling.
  // The video stays visible until the first frame is drawn, and for good on a browser that does not count its frames.
  // One timer for all the cameras, 15 times a second, and only when a new frame came in. Every page update costs a style
  // pass over the whole animated decor: a requestVideoFrameCallback per camera meant about 50 of them a second.
  var CAMERA_DRAW_MS = 66, smoothCameras = [];
  function frameCount(v) { return v.getVideoPlaybackQuality().totalVideoFrames; }
  function drawCamera(c) {
    var v = c.player.video, box = c.tile.getBoundingClientRect(), W = Math.round(box.width), H = Math.round(box.height), w = v.videoWidth, h = v.videoHeight, k;
    if (!w || !h || !W || !H) { return; }
    if (c.canvas.width !== W || c.canvas.height !== H) { c.canvas.width = W; c.canvas.height = H; }
    c.ctx.imageSmoothingEnabled = true; c.ctx.imageSmoothingQuality = 'medium';
    // Same framing as object-fit: cover.
    k = Math.max(W / w, H / h);
    c.ctx.drawImage(v, (w - W / k) / 2, (h - H / k) / 2, W / k, H / k, 0, 0, W, H);
    c.tile.classList.add('smooth');
  }
  function drawCameras() {
    var fresh = smoothCameras.filter(function (c) {
      var v = c && c.player.video, n;
      if (!v || v.readyState < 2) { return false; }
      n = frameCount(v);
      if (n === c.frames) { return false; }
      c.frames = n; return true;
    });
    if (fresh.length) { requestAnimationFrame(function () { fresh.forEach(drawCamera); }); }
  }
  function smoothCamera(i, tile, player) {
    var v = player.video, canvas = tile.querySelector('canvas');
    tile.classList.remove('smooth');
    smoothCameras[i] = null;
    if (!v || !v.getVideoPlaybackQuality) { return; }
    if (!canvas) { canvas = document.createElement('canvas'); tile.insertBefore(canvas, player.nextSibling); }
    smoothCameras[i] = { tile: tile, player: player, canvas: canvas, ctx: canvas.getContext('2d', { alpha: false }), frames: 0 };
  }
  function startCamera(i) {
    var tile = el('camera-' + i), old = tile.querySelector('video-stream'), video;
    if (!window.customElements || !window.customElements.get('video-stream')) { return false; }
    if (old) {
      // background players never close themselves when removed: close the connections first.
      try { old.ondisconnect(); } catch (e) { /* already closed */ }
      tile.removeChild(old);
    }
    video = document.createElement('video-stream');
    video.mode = 'mse,webrtc'; video.media = 'video'; video.background = true;
    video.src = C.go2rtc + encodeURIComponent(cameras[i].stream);
    tile.insertBefore(video, tile.firstChild);
    smoothCamera(i, tile, video);
    cameraWatch[i] = { time: -1, since: Date.now() };
    return true;
  }
  function buildCameras() {
    var box = el('cameras');
    cameras.forEach(function (c, i) {
      var tile = document.createElement('div');
      tile.className = 'camera'; tile.id = 'camera-' + i;
      tile.innerHTML = (c.label ? '<span class="label">' + escapeHtml(c.label) + '</span>' : '') + '<span class="person-badge">● Personne</span>';
      box.appendChild(tile);
    });
    function startAll() { cameras.forEach(function (c, i) { startCamera(i); }); }
    window.setInterval(drawCameras, CAMERA_DRAW_MS);
    if (window.customElements && window.customElements.get('video-stream')) { startAll(); } else { window.addEventListener('go2rtc-ready', startAll, { once: true }); }
    window.setInterval(function () {
      cameras.forEach(function (c, i) {
        var w = cameraWatch[i], player = el('camera-' + i).querySelector('video-stream'), v = player && player.video;
        if (!w) { return; }
        if (v && v.readyState >= 2 && v.currentTime !== w.time) { w.time = v.currentTime; w.since = Date.now(); return; }
        if (Date.now() - w.since > CAMERA_STALL) { startCamera(i); }
      });
    }, 15000);
  }
  function renderPeople() { cameras.forEach(function (c, i) { el('camera-' + i).classList.toggle('person', value(c.personSensor) === 'on'); }); }

  // ---------- Alerts: one card per category, prepared in Home Assistant, shown only when it has something ----------
  function renderAlerts() {
    var html = '', count = 0;
    alertCards.forEach(function (card) {
      var lines = [];
      card.entities.forEach(function (id) {
        var x = value(id);
        if (x !== null && x !== 'off' && x !== 'Désactivé') { lines = lines.concat(String(x).split('\n').filter(function (l) { return l.trim() !== ''; })); }
      });
      if (!lines.length) { return; }
      // A card keeps at most 4 lines: past that, the first 3 and how many others.
      if (lines.length > 4) { lines = lines.slice(0, 3).concat(['et ' + (lines.length - 3) + ' autres']); }
      count++;
      html += '<div class="alert ' + card.kind + '"><div class="title">' + escapeHtml(card.title) + '</div>' +
        lines.map(function (l) { return '<div>' + escapeHtml(l.replace(/<[^>]+>/g, '')) + '</div>'; }).join('') + '</div>';
    });
    setHtml('alerts', html);
    renderNowPlaying(count);
  }

  // ---------- Now playing: shown only while the media player plays ----------
  // Alerts come first: if there is no room left under them, the card is not shown.
  function renderNowPlaying(alertCount) {
    var e = player ? state(player.entity) : null, a = (e && e.attributes) || {}, card = el('now-playing'), panel = el('alerts-panel'), playing = !!e && e.state === 'playing';
    setHtml('now-playing-source', playing ? escapeHtml(player.label + (a.media_artist ? ', ' + a.media_artist : '')) : '');
    setHtml('now-playing-title', playing ? escapeHtml(a.media_title || 'Lecture en cours') : '');
    card.className = playing ? '' : 'hidden';
    // Album art: only Home Assistant's own copy (entity_picture_local), never an address on the Internet.
    var img = el('now-playing-art'), base = wsToHttp(C.homeAssistant), src = playing ? String(a.entity_picture_local || a.entity_picture || '') : '';
    if (src.charAt(0) === '/') { src = base + src; }
    if (src.indexOf(base) !== 0) { src = ''; }
    if (img.getAttribute('src') !== src) { if (src) { img.setAttribute('src', src); } else { img.removeAttribute('src'); } }
    img.className = src ? '' : 'hidden';
    panel.classList.toggle('empty', !alertCount && !playing);
    setHtml('alerts-title', alertCount ? 'Alertes' : 'Musique');
    if (playing && alertCount && card.getBoundingClientRect().bottom > panel.getBoundingClientRect().bottom - 8) { card.className = 'hidden'; }
  }

  // ---------- Tiles along the bottom ----------
  // range (optional): one scale for two lines that are compared (network: download and upload, from 0 to the highest of both).
  function sparkline(points, W, H, color, range) {
    if (!points || points.length < 2) { return ''; }
    var t0 = points[0].t, t1 = points[points.length - 1].t, vs = points.map(function (p) { return p.v; });
    var max = range ? range.max : Math.max.apply(null, vs), min = range ? range.min : Math.min.apply(null, vs), span = (max - min) || 1;
    var d = points.map(function (p, i) { return (i ? 'L' : 'M') + ((p.t - t0) / Math.max(1, t1 - t0) * W).toFixed(1) + ' ' + (H - (p.v - min) / span * (H - 4) - 2).toFixed(1); }).join(' ');
    return '<path d="' + d + ' L' + W + ' ' + H + ' L0 ' + H + 'Z" fill="' + color + '" opacity=".15"/><path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="3"/>';
  }
  // Every chart covers the same 12 hours.
  var CHART_HOURS = 12;
  function chartStart() { return Date.now() - CHART_HOURS * 3600000; }
  // A temperature that has not moved for 3 hours is not live anymore (sensor out of range, dead battery): a sensor that
  // answers moves at least once an hour. The age comes from the recorded values, not from last_changed, which starts over
  // when Home Assistant restarts. staleSince gives the last move (milliseconds), null when the value is live. Test: #test=stale
  var SENSOR_STALE = 180 * 60000, moves = {};
  function staleSince(id) {
    var m = moves[id];
    if (/test=stale/.test(window.location.hash)) { return Date.now() - 5 * 3600000; }
    if (!m || value(id) === null || number(id) !== m.v || Date.now() - m.t <= SENSOR_STALE) { return null; }
    return m.t;
  }
  function ageText(min) { return 'il y a ' + (min < 90 ? min + ' min' : Math.round(min / 60) + ' h'); }
  function staleText(id) {
    var t = staleSince(id), hours;
    if (t === null) { return ''; }
    hours = (Date.now() - t) / 3600000;
    return hours > CHART_HOURS - 0.1 ? 'plus de ' + CHART_HOURS + ' h' : ageText(Math.round(hours * 60));
  }
  // Slow values (temperature, humidity): every change recorded by Home Assistant.
  function loadHistory(ids) {
    ids = ids.filter(Boolean);
    if (!ids.length) { return; }
    var from = chartStart();
    HA.demander({ type: 'history/history_during_period', start_time: new Date(from).toISOString(), entity_ids: ids,
      minimal_response: true, no_attributes: true, significant_changes_only: false }, function (r) {
      ids.forEach(function (id) {
        // The first state may be older than the period: it starts the line. The last state still holds: the line runs until now.
        var all = ((r && r[id]) || []).filter(function (p) { return p.lu; }).map(function (p) { return { t: Math.max(from, p.lu * 1000), v: parseFloat(p.s) }; });
        var last = all[all.length - 1], points = all.filter(function (p) { return !isNaN(p.v); });
        // Last time the value really moved (the start of the period when it did not).
        moves[id] = points.reduce(function (m, p) { return m && m.v === p.v ? m : { t: p.t, v: p.v }; }, null);
        var since = staleSince(id);
        // Not live anymore: the line stops at the last move.
        if (since !== null) { points = points.filter(function (p) { return p.t <= since; }); } else if (last && !isNaN(last.v)) { points.push({ t: Date.now(), v: last.v }); }
        history[id] = points;
      });
      renderTiles();
    });
  }
  // Values that change every second or two (power, network): Home Assistant's own 5 minute averages, not thousands of readings.
  function loadAverages(ids) {
    ids = ids.filter(Boolean);
    if (!ids.length) { return; }
    HA.demander({ type: 'recorder/statistics_during_period', start_time: new Date(chartStart()).toISOString(), period: '5minute', statistic_ids: ids, types: ['mean'] }, function (r) {
      ids.forEach(function (id) {
        history[id] = ((r && r[id]) || []).filter(function (p) { return typeof p.mean === 'number'; }).map(function (p) { return { t: p.end, v: p.mean }; });
      });
      renderTiles();
    });
  }
  var FAN = 'M12,11A1,1 0 0,0 11,12A1,1 0 0,0 12,13A1,1 0 0,0 13,12A1,1 0 0,0 12,11M12.5,2C17,2 17.11,5.57 14.75,6.75C13.76,7.24 13.32,8.29 13.13,9.22C13.61,9.42 14.03,9.73 14.35,10.13C18.05,8.13 22.03,8.92 22.03,12.5C22.03,17 18.46,17.1 17.28,14.73C16.78,13.74 15.72,13.3 14.79,13.11C14.59,13.59 14.28,14 13.88,14.34C15.87,18.03 15.08,22 11.5,22C7,22 6.91,18.42 9.27,17.24C10.25,16.75 10.69,15.71 10.89,14.79C10.4,14.59 9.97,14.27 9.65,13.87C5.96,15.85 2,15.07 2,11.5C2,7 5.56,6.89 6.74,9.26C7.24,10.25 8.29,10.68 9.22,10.87C9.41,10.39 9.73,9.97 10.14,9.65C8.15,5.96 8.94,2 12.5,2Z';
  // A tile. plug: a smart plug drawn as a dot (green on, red off); fan: a fan switch drawn as a fan that spins while on.
  function tileHtml(title, val, sub, style, chart, plug, fan) {
    var plugState = plug ? value(plug) : null, fanState = fan ? value(fan) : null, badge = '';
    if (fanState === 'on' || fanState === 'off') { badge = '<svg class="fan ' + fanState + '" viewBox="0 0 24 24"><path fill="currentColor" d="' + FAN + '"/></svg>'; }
    else if (plugState === 'on' || plugState === 'off') { badge = '<i class="plug ' + plugState + '"></i>'; }
    return '<div class="tile ' + (style || '') + '">' + badge + '<div class="title">' + escapeHtml(title) + '</div><div class="value">' + val + '</div>' +
      (sub ? '<div class="sub">' + sub + '</div>' : '') + (chart || '') + '</div>';
  }
  // The line stretches between its minimum and maximum; both values are written on the left (hidden by default in the CSS).
  function chartHtml(points, color, decimals, unit) {
    var svg = '<svg viewBox="0 0 180 30" preserveAspectRatio="none">' + sparkline(points, 180, 30, color) + '</svg>', vs;
    if (!points || points.length < 2) { return svg; }
    vs = points.map(function (p) { return p.v; });
    return '<div class="chart">' + svg + '<span class="hi">' + fmt(Math.max.apply(null, vs), decimals) + unit + '</span><span class="lo">' + fmt(Math.min.apply(null, vs), decimals) + unit + '</span></div>';
  }
  function degrees(id, decimals) { var x = fmt(number(id), decimals); return x === null ? null : x + '°'; }

  // Glucose tile: the readings of the last 12 hours, one per sensor reading (reading time), with a gap where more than
  // 15 minutes are missing. Nothing is interpolated.
  var GLUCOSE_STALE_MINUTES = 15, GLUCOSE_GAP = 15 * 60000, glucosePoints = [], lastReading = null;
  var glucose = tiles.filter(function (t) { return t.type === 'glucose'; })[0] || null;
  function loadGlucose() {
    if (!glucose) { return; }
    var id = glucose.value, readId = glucose.readingTime, ids = [id].concat(readId ? [readId] : []);
    HA.demander({ type: 'history/history_during_period', start_time: new Date(chartStart()).toISOString(), entity_ids: ids,
      minimal_response: true, no_attributes: true, significant_changes_only: false }, function (r) {
      var vals = (r && r[id]) || [], reads = (readId && r && r[readId]) || [], pts = [], seen = {}, i, k = 0, t, x;
      if (reads.length > 1 && vals.length) {
        for (i = 0; i < reads.length; i++) {
          t = Date.parse(reads[i].s);
          if (isNaN(t) || seen[t] || !reads[i].lu) { continue; }
          seen[t] = 1;
          while (k + 1 < vals.length && vals[k + 1].lu <= reads[i].lu + 5) { k++; }
          if (vals[k].lu > reads[i].lu + 5) { continue; }
          x = parseFloat(vals[k].s);
          pts.push({ t: t, v: isNaN(x) ? null : x });
        }
        pts.sort(function (a, b) { return a.t - b.t; });
        for (i = pts.length - 1; i > 0; i--) {
          if (pts[i].v !== null && pts[i - 1].v !== null && pts[i].t - pts[i - 1].t > GLUCOSE_GAP) { pts.splice(i, 0, { t: pts[i - 1].t + 1, v: null }); }
        }
      } else {
        for (i = 0; i < vals.length; i++) { x = parseFloat(vals[i].s); if (vals[i].lu) { pts.push({ t: Math.round(vals[i].lu * 1000), v: isNaN(x) ? null : x }); } }
      }
      glucosePoints = pts; renderTiles();
    });
  }
  var TRENDS = { 'rising quickly': '⇈', 'rising': '↑', 'rising slightly': '↗', 'steady': '→', 'falling slightly': '↘', 'falling': '↓', 'falling quickly': '⇊' };
  // The tablet's glucose curve: the line takes its colour from the value (red below 3, green in range, yellow towards 15,
  // red at 20 and above), over the target band. 2 to 10 takes 55 % of the height, 10 to 22 the rest, so lows stand out.
  function glucoseChart(t) {
    var W = 180, H = 30, from = chartStart(), th = t.thresholds || {}, low = number(th.low), high = number(th.high), d = '', up = true, n = 0;
    function y(v) { var c = Math.max(2, Math.min(22, v)), r = c <= 10 ? (c - 2) / 8 * 0.55 : 0.55 + (c - 10) / 12 * 0.45; return H - 2 - r * (H - 4); }
    function stop(v, color) { return '<stop offset="' + ((y(v) - y(22)) / (y(2) - y(22))).toFixed(3) + '" stop-color="' + color + '"/>'; }
    glucosePoints.forEach(function (p) {
      if (p.t < from) { return; }
      if (p.v === null) { up = true; return; }
      d += (up ? 'M' : 'L') + ((p.t - from) / (CHART_HOURS * 3600000) * W).toFixed(1) + ' ' + y(p.v).toFixed(1); up = false; n++;
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' + (n < 2 ? '' :
      '<defs><linearGradient id="glucose-colors" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="' + y(22) + '" y2="' + y(2) + '">' +
      stop(20, '#FF4D4D') + stop(15, '#E8BC2A') + stop(8.5, '#27C05A') + stop(4.4, '#27C05A') + stop(3, '#FF4D4D') + '</linearGradient></defs>' +
      (low === null || high === null ? '' : '<rect x="0" y="' + y(high).toFixed(1) + '" width="' + W + '" height="' + (y(low) - y(high)).toFixed(1) + '" fill="#fff" fill-opacity=".08"/>') +
      '<path d="' + d + '" fill="none" stroke="url(#glucose-colors)" stroke-width="3" stroke-linejoin="round"/>') + '</svg>';
  }
  function glucoseTile(t) {
    var g = number(t.value), level = String(value(t.level) || '').toLowerCase();
    // The colour comes from the level computed in Home Assistant: very low, low, in range, high, very high (French or English states).
    // Same colours as the tablet: neutral in range, amber when low or high, red when very low or very high.
    var style = 'glucose ' + (g === null ? 'stale' : (/(tr[eè]s|very)/.test(level) ? 'urgent' : (/(bas|haut|low|high)/.test(level) ? 'attention' : '')));
    var trend = TRENDS[String(value(t.trend) || '').toLowerCase().replace(/_/g, ' ')] || '';
    // A reading older than 15 minutes is not live anymore: dashed frame, no colour, no arrow, and its age. Test: #test=stale
    var read = value(t.readingTime), age;
    read = read ? new Date(read).getTime() : NaN; age = isNaN(read) ? null : Math.round((Date.now() - read) / 60000);
    if (/test=stale/.test(window.location.hash)) { age = 47; }
    var stale = g !== null && age !== null && age > GLUCOSE_STALE_MINUTES;
    if (stale) { style = 'glucose stale'; trend = ''; }
    return tileHtml(t.label, g === null ? NO_DATA : fmt(g, 1) + (trend ? ' ' + trend : ''), stale ? ageText(age) : '', style,
      glucoseChart(t));
  }
  function climateTile(t) {
    var h = number(t.humidity), age = staleText(t.temperature);
    // Temperature in red, humidity in blue, each line on its own scale.
    return tileHtml(t.label, (degrees(t.temperature, 1) || NO_DATA) + (h !== null ? ' <small>' + fmt(h, 0) + ' %</small>' : ''), age, age ? 'stale' : '',
      '<svg viewBox="0 0 180 30" preserveAspectRatio="none">' + sparkline(history[t.humidity], 180, 30, '#5ba8ff') + sparkline(history[t.temperature], 180, 30, '#ff5a4e') + '</svg>', null, t.fan);
  }
  // Live power draw; the line ends on the current value.
  function powerTile(t) {
    var p = number(t.entity), live = (history[t.entity] || []).concat(p === null ? [] : [{ t: Date.now(), v: p }]);
    return tileHtml(t.label, p === null ? NO_DATA : fmt(p, 0) + ' W', '', '', chartHtml(live, '#ff5a4e', 0, ' W'), t.plug);
  }
  function networkTile(t) {
    var rx = number(t.download), tx = number(t.upload), unit = unitOf(t.download) || 'Mbit/s';
    var range = { min: 0, max: Math.max.apply(null, [1].concat((history[t.download] || []).concat(history[t.upload] || []).map(function (q) { return q.v; }))) };
    return tileHtml(t.label, '<span class="down">↓ ' + (fmt(rx, 1) || NO_DATA) + '</span> <span class="up">↑ ' + (fmt(tx, 1) || NO_DATA) + '</span> <small>' + escapeHtml(unit) + '</small>', '', 'network',
      '<svg viewBox="0 0 180 30" preserveAspectRatio="none">' + sparkline(history[t.download], 180, 30, '#40E0D0', range) + sparkline(history[t.upload], 180, 30, '#FFD700', range) + '</svg>');
  }
  function temperatureTile(t) {
    var d = t.decimals === undefined ? 1 : t.decimals, missing = value(t.entity) === null, age = staleText(t.entity);
    return tileHtml(t.label, degrees(t.entity, d) || NO_DATA, age || (missing && t.showUnavailable ? 'indisponible' : ''), missing || age ? 'stale' : '',
      chartHtml(history[t.entity], t.color || '#7fd1ff', d, '°'), t.plug, t.fan);
  }
  var TILE_TYPES = { glucose: glucoseTile, climate: climateTile, power: powerTile, network: networkTile, temperature: temperatureTile };
  function renderTiles() {
    setHtml('tiles', tiles.map(function (t) { return TILE_TYPES[t.type] ? TILE_TYPES[t.type](t) : ''; }).join(''));
  }
  // Entities charted from 5 minute averages (live values) and from every recorded change (slow ones).
  var averagedCharts = [], recordedCharts = [];
  tiles.forEach(function (t) {
    if (t.type === 'power') { averagedCharts.push(t.entity); }
    if (t.type === 'network') { averagedCharts.push(t.download, t.upload); }
    if (t.type === 'temperature') { recordedCharts.push(t.entity); }
    if (t.type === 'climate') { recordedCharts.push(t.temperature, t.humidity); }
  });

  // ---------- The house and the living sky: scene.js and vivant.js, wired as on the tablet ----------
  // The time of day comes from the sun's elevation in Home Assistant (vivant.js), never from the TV's clock.
  var SKY_CLASS = { jour: 'day', crepuscule: 'dusk', nuit: 'night' };
  var sceneKey = '';
  function renderScene() {
    var cond = value(E.weather) || '', i, e, on, moment = window.Vivant.moment(), key = moment + '|' + cond;
    if (!moment) { return; }
    if (key !== sceneKey) { sceneKey = key; Scene.ciel(moment, cond); window.Vivant.oublier(); }
    Scene.noel(window.Vivant.dehors().noel);
    // One car is always parked in the driveway (no detection on the TV).
    if (Scene.autos) { Scene.autos(1); }
    for (i = 0; i < lights.length; i++) {
      e = state(lights[i].entity); on = !!e && e.state === 'on';
      Scene.lumiere(i, on, on && e.attributes && typeof e.attributes.brightness === 'number' ? e.attributes.brightness / 255 : null, !!e && e.state === 'unavailable');
      if (lights[i].group && (i === 0 || lights[i - 1].group !== lights[i].group)) {
        e = state(lights[i].group);
        Scene.pourcentGroupe(i, e && e.state === 'on' ? (typeof e.attributes.brightness === 'number' ? Math.max(1, Math.round(e.attributes.brightness / 2.55)) : 0) : 0);
      }
    }
    // vivant.js takes care of the sky, the weather and the seasons. An error in there must never stop the page.
    Scene.tombe(el('tombe'), '');
    try { window.Vivant.maj(); } catch (err) { if (window.console) { window.console.error(err); } }
    document.body.classList.remove('night', 'dusk', 'day');
    document.body.classList.add(SKY_CLASS[moment] || moment);
    document.body.classList.toggle('overcast', /^(cloudy|rainy|pouring|snowy|snowy-rainy|fog|hail|lightning|lightning-rainy)$/.test(cond));
    backdropFollowsSky();
  }
  // Around the house (outside the tablet's drawing), the screen takes the same sky and ground colours as scene.js.
  function backdropFollowsSky() {
    var sc = el('scene'), c = ['c0', 'c1', 'c2', 'c3', 'n0', 'n1'].map(function (id) { var x = sc.querySelector('#' + id); return x ? x.getAttribute('stop-color') : null; });
    if (c.some(function (x) { return !x; })) { return; }
    el('backdrop').style.background = 'linear-gradient(' + c[0] + ', ' + c[1] + ' calc(var(--T) + 230px), ' + c[2] + ' calc(var(--T) + 400px), ' + c[3] + ' calc(var(--T) + 505px), ' + c[4] + ' calc(var(--T) + 505px), ' + c[5] + ')';
  }

  // ---------- Redraw everything when Home Assistant changes something ----------
  var agendaDay = '';
  function renderAll() {
    // The agenda is loaded as soon as Home Assistant gives the date, and again every new day.
    if (value(E.date) && value(E.date) !== agendaDay) { agendaDay = value(E.date); loadAgenda(); }
    // A new glucose reading: reload its chart.
    var read = glucose && glucose.readingTime ? value(glucose.readingTime) : null;
    if (read && read !== lastReading) { if (lastReading !== null) { loadGlucose(); } lastReading = read; }
    try { renderClock(); renderWelcome(); renderWeather(); renderAgenda(); renderPeople(); renderAlerts(); renderTiles(); renderScene(); } catch (x) { if (window.console) { window.console.error(x); } }
    remeasure = false;
  }
  // Home Assistant can send several changes in a row (a power meter every second or two): they are drawn together,
  // at most every quarter of a second, instead of redrawing the whole page for each one.
  var renderTimer = 0;
  function scheduleRender() { if (!renderTimer) { renderTimer = window.setTimeout(function () { renderTimer = 0; renderAll(); }, 250); } }
  // Once the web fonts are in, text sizes change: measure the weather and agenda panels again.
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { remeasure = true; scheduleRender(); }); }
  var OFFLINE = 'Home Assistant ne répond pas. Nouvel essai aux 10 secondes.';
  var MESSAGES = { 'connexion': 'Branchement à Home Assistant...', 'jeton-manquant': 'Jeton manquant : token.js n\'est pas servi à cet écran.', 'erreur-jeton': 'Home Assistant refuse le jeton.',
    'erreur-connexion': 'Home Assistant ne répond pas, nouvel essai dans 10 secondes.', 'debranche': 'Home Assistant ne répond plus, nouvel essai dans 10 secondes.', 'erreur-adresse': 'Adresse de Home Assistant invalide.' };
  var offlineSince = 0;
  // Connection state from ha.js. While Home Assistant is unreachable, a banner shows under the house and every panel
  // gets a dashed border, until the connection is back.
  function onConnection(status) {
    var line = el('status'), banner = el('offline-banner');
    var offline = status === 'debranche' || status === 'erreur-connexion' || status === 'erreur-adresse';
    offlineSince = offline ? (offlineSince || Date.now()) : 0;
    banner.textContent = offline ? OFFLINE : '';
    banner.className = 'abs' + (offline ? ' critical' : ' hidden');
    document.body.classList.toggle('disconnected', offline);
    line.textContent = status === 'ok' || offline ? '' : (MESSAGES[status] || status);
    line.classList.toggle('hidden', status === 'ok' || offline);
    if (status !== 'ok') { return; }
    HA.abonner({ type: 'weather/subscribe_forecast', entity_id: E.weather, forecast_type: 'hourly' }, function (ev) { hourlyForecast = ev.forecast || []; renderWeather(); });
    HA.abonner({ type: 'weather/subscribe_forecast', entity_id: E.weather, forecast_type: 'daily' }, function (ev) { dailyForecast = ev.forecast || []; renderWeather(); });
    loadAgenda(); loadAverages(averagedCharts); loadHistory(recordedCharts); loadGlucose();
  }

  // Automatic reload, every minute: when a new version is published (version.js changed), when Home Assistant has been
  // unreachable for 5 minutes, or when the hourly forecast froze (fewer than 3 coming hours). Only if the web server
  // answers, so the TV never ends up on a browser error page.
  window.setInterval(function () {
    window.fetch('version.js', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var m = /KIOSK_VERSION\s*=\s*'([^']+)'/.exec(t || '');
      if (!m) { return; }
      var now = haNow(), frozen = now && hourlyForecast.length && hourlyForecast.filter(function (f) { return new Date(f.datetime).getTime() > now.getTime() - 3600000; }).length < 3;
      if (m[1] !== window.KIOSK_VERSION || (offlineSince && Date.now() - offlineSince > 5 * 60000) || frozen) { window.location.reload(); }
    }).catch(function () { /* web server unreachable: keep the page and try again in a minute */ });
  }, 60000);

  // The page is drawn for 1920 x 1080 and scaled to the screen, inside the overscan margin.
  // Burn-in protection: the page moves by a few pixels every minute, staying inside the margin.
  var POSITIONS = [[0, 0], [4, 2], [-4, 3], [3, -3], [-3, -2], [2, 4]], position = 0;
  function fitScreen() {
    var s = el('s'), m = 1 - 2 * (C.overscanMargin || 0), k = Math.min(window.innerWidth * m / 1920, window.innerHeight * m / 1080), p = POSITIONS[position];
    s.style.transform = 'scale(' + k + ')'; s.style.left = ((window.innerWidth - 1920 * k) / 2 + p[0]) + 'px'; s.style.top = ((window.innerHeight - 1080 * k) / 2 + p[1]) + 'px';
  }
  window.setInterval(function () { position = (position + 1) % POSITIONS.length; fitScreen(); }, 60000);

  // Every entity the page listens to.
  var watched = Object.keys(E).map(function (k) { return E[k]; })
    .concat(chips.map(function (c) { return c.entity; }), cameras.map(function (c) { return c.personSensor; }), calendars.map(function (c) { return c.entity; }))
    .concat(lights.map(function (l) { return l.entity; }), lights.filter(function (l) { return l.group; }).map(function (l) { return l.group; }))
    .concat(alertCards.reduce(function (all, c) { return all.concat(c.entities); }, []), player ? [player.entity] : [], C.sprinklers || [])
    .concat(tiles.reduce(function (all, t) {
      return all.concat([t.entity, t.value, t.trend, t.readingTime, t.level, t.temperature, t.humidity, t.fan, t.plug, t.download, t.upload],
        t.thresholds ? Object.keys(t.thresholds).map(function (k) { return t.thresholds[k]; }) : []);
    }, []))
    .filter(function (id, i, all) { return id && all.indexOf(id) === i; });

  fitScreen(); window.addEventListener('resize', fitScreen);
  Scene.construire(el('scene'), lights.map(function (l) { return { nom: l.label, id: l.entity, groupe: l.group }; }));
  // The moon is kept close to the house, under the welcome message. Its phase, rise and set stay the tablet's (vivant.js).
  (function () { var g = el('scene').querySelector('#lune-g'); if (g) { g.setAttribute('transform', 'translate(98 264)'); } })();
  buildCameras();
  // The agenda and the charts are reloaded regularly; states arrive live.
  window.setInterval(function () { loadAgenda(); loadAverages(averagedCharts); loadHistory(recordedCharts); loadGlucose(); }, 5 * 60000);
  HA.demarrer({ entites: watched, surEtat: onConnection, surChangement: scheduleRender });
  // For screenshot checks: #test=offline shows the page as if Home Assistant stopped answering.
  if (/test=offline/.test(window.location.hash)) { window.setInterval(function () { onConnection('debranche'); }, 2000); }
})();
