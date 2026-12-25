// Home Assistant link (shared with the author's wall tablet project, French names kept): token, WebSocket, live states, service calls.
window.HA = (function () {
  'use strict';
  var C = window.TABLETTE;
  var CLE = 'tablette.jeton';
  var etats = {};
  var ws = null;
  var numero = 1;
  var relance = null;
  var attente = {};      // pending replies, by message id
  var gardes = {};       // timers of commands waiting for their reply, by message id
  var abonnes = {};      // subscriptions, by message id
  var opts = {};
  var changees = {};     // entities changed since the last read (HA.changees), to redraw only what moves

  // Fixed token: a long-lived access token of a dedicated non-admin Home Assistant user, defined by token.js
  // (served by the web server outside of Git, to the display only). It comes before anything else and is never erased:
  // no login window. Without it, the page falls back to a token kept in the browser (login through Home Assistant).
  var FIXE = typeof window.TABLETTE_JETON === 'string' && window.TABLETTE_JETON.length > 20 ? window.TABLETTE_JETON : '';
  function lireJeton() { if (FIXE) { return FIXE; } try { return window.localStorage.getItem(CLE) || ''; } catch (e) { return ''; } }
  function garderJeton(j) { try { window.localStorage.setItem(CLE, j); return true; } catch (e) { return false; } }
  function oublierJeton() { try { window.localStorage.removeItem(CLE); window.localStorage.removeItem(CLE_R); } catch (e) { /* ignore */ } }

  // Login through Home Assistant's own page, no token to copy: the page sends the user there, who comes back with a code.
  // The code is exchanged for a refresh token kept in this browser; on every connection it gives a fresh access token.
  var CLE_R = 'tablette.renouvellement';
  var BASE = String(C.ha).replace(/^ws/, 'http').replace(/\/api\/websocket$/, '');
  var MOI = window.location.origin + '/';
  function lireRenouvellement() { try { return window.localStorage.getItem(CLE_R) || ''; } catch (e) { return ''; } }
  function demanderJeton(corps, suite) {
    var x = new XMLHttpRequest();
    x.open('POST', BASE + '/auth/token');
    x.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
    x.onload = function () {
      var r = null;
      try { r = JSON.parse(x.responseText); } catch (e) { /* ignore */ }
      suite(x.status === 200 && r && r.access_token ? r : null, x.status);
    };
    x.onerror = function () { suite(null, 0); };
    x.send(corps + '&client_id=' + encodeURIComponent(MOI));
  }
  function connecter() {
    var etat = String(Math.random()).substring(2) + String(Date.now());
    try { window.sessionStorage.setItem('tablette.etat', etat); } catch (e) { /* ignore */ }
    window.location.href = BASE + '/auth/authorize?client_id=' + encodeURIComponent(MOI) + '&redirect_uri=' + encodeURIComponent(MOI) + '&state=' + etat;
  }
  // Back from Home Assistant, the address carries ?code=...&state=...: exchange the code, then clean the address.
  function codeParAdresse() {
    var m = /[?&]code=([^&]+)/.exec(window.location.search || ''), e = /[?&]state=([^&]+)/.exec(window.location.search || ''), voulu = '';
    if (!m) { return false; }
    try { voulu = window.sessionStorage.getItem('tablette.etat') || ''; window.sessionStorage.removeItem('tablette.etat'); } catch (err) { /* ignore */ }
    if (!e || !voulu || decodeURIComponent(e[1]) !== voulu) { window.location.replace(window.location.pathname); return true; }
    demanderJeton('grant_type=authorization_code&code=' + encodeURIComponent(decodeURIComponent(m[1])), function (r) {
      if (r && r.refresh_token) { try { window.localStorage.setItem(CLE_R, r.refresh_token); } catch (err) { /* ignore */ } garderJeton(r.access_token); }
      window.location.replace(window.location.pathname);
    });
    return true;
  }

  // First setup: the token can arrive once through the address (#jeton=...), and is removed right away.
  function jetonParAdresse() {
    var h = window.location.hash || '';
    if (h.indexOf('#jeton=') !== 0) { return false; }
    var j = decodeURIComponent(h.substring(7));
    if (j.length > 20) { garderJeton(j); }
    window.location.replace(window.location.pathname);
    return true;
  }

  function dire(etat, detail) { if (opts.surEtat) { opts.surEtat(etat, detail || ''); } }
  function refus(t) { if (opts.surRefus) { opts.surRefus(t); } }
  // Drop the current connection without its closing starting a second connection.
  function abandonner() {
    var v = ws;
    ws = null; viderGardes();
    if (!v) { return; }
    v.onclose = null; v.onerror = null; v.onmessage = null;
    try { v.close(); } catch (e) { /* ignore */ }
  }
  function changer() { if (opts.surChangement) { opts.surChangement(); } }
  // A command still unanswered after 10 seconds: show a notice, so nobody believes it went through.
  function garder(n) {
    gardes[n] = window.setTimeout(function () {
      delete gardes[n];
      if (attente[n]) { delete attente[n]; refus('Pas de réponse de Home Assistant à la dernière commande.'); }
    }, 10000);
  }
  function viderGardes() { var k; for (k in gardes) { window.clearTimeout(gardes[k]); } gardes = {}; }

  function envoyer(objet, reponse, evenement) {
    if (!ws || ws.readyState !== 1) { return 0; }
    objet.id = numero++;
    if (reponse) { attente[objet.id] = reponse; }
    if (evenement) { abonnes[objet.id] = evenement; }
    ws.send(JSON.stringify(objet));
    return objet.id;
  }

  // Compact subscribe_entities format: a = added, c = changed (+ adds, - removes), r = removed.
  function entites(ev) {
    var id, d, k, i;
    if (ev.a) { for (id in ev.a) { etats[id] = { state: ev.a[id].s, attributes: ev.a[id].a || {}, vu: (ev.a[id].lu || ev.a[id].lc || 0) * 1000 }; changees[id] = 1; } }
    if (ev.r) { for (i = 0; i < ev.r.length; i++) { delete etats[ev.r[i]]; changees[ev.r[i]] = 1; } }
    if (ev.c) {
      for (id in ev.c) {
        changees[id] = 1;
        d = ev.c[id];
        if (!etats[id]) { etats[id] = { state: '', attributes: {} }; }
        if (d['+']) {
          if (d['+'].lu || d['+'].lc) { etats[id].vu = (d['+'].lu || d['+'].lc) * 1000; }
          if (d['+'].s !== undefined) { etats[id].state = d['+'].s; }
          if (d['+'].a) { for (k in d['+'].a) { etats[id].attributes[k] = d['+'].a[k]; } }
        }
        if (d['-'] && d['-'].a) { for (i = 0; i < d['-'].a.length; i++) { delete etats[id].attributes[d['-'].a[i]]; } }
      }
    }
    changer();
  }

  function brancher() {
    var r = lireRenouvellement();
    if (FIXE) { ouvrirLien(); return; }
    if (!r) { ouvrirLien(); return; }
    // A Home Assistant access token only lives 30 minutes: get a fresh one before each connection.
    dire('connexion');
    demanderJeton('grant_type=refresh_token&refresh_token=' + encodeURIComponent(r), function (rep, code) {
      if (rep) { garderJeton(rep.access_token); ouvrirLien(); return; }
      if (code === 400 || code === 401 || code === 403) { oublierJeton(); dire('jeton-manquant'); return; }
      dire('erreur-connexion');
      window.clearTimeout(relance);
      relance = window.setTimeout(brancher, 10000);
    });
  }

  function ouvrirLien() {
    var jeton = lireJeton();
    if (!jeton) { dire('jeton-manquant'); return; }
    dire('connexion');
    try { ws = new WebSocket(C.ha); } catch (e) { dire('erreur-adresse', String(e)); return; }
    ws.onmessage = function (m) {
      var msg;
      try { msg = JSON.parse(m.data); } catch (e) { return; }
      if (msg.type === 'auth_required') {
        ws.send(JSON.stringify({ type: 'auth', access_token: jeton }));
      } else if (msg.type === 'auth_invalid') {
        oublierJeton();
        dire('erreur-jeton');
        // Fixed token refused: do not erase it, retry in a minute (Home Assistant restarting, for example).
        if (FIXE) { window.clearTimeout(relance); relance = window.setTimeout(brancher, 60000); }
      } else if (msg.type === 'auth_ok') {
        viderGardes(); numero = 1; attente = {}; abonnes = {}; etats = {}; changees = { '*': 1 };
        envoyer({ type: 'subscribe_entities', entity_ids: opts.entites || [] }, null, entites);
        dire('ok', msg.ha_version || '');
      } else if (msg.type === 'result') {
        if (attente[msg.id]) { attente[msg.id](msg.success ? msg.result : null, msg); delete attente[msg.id]; }
      } else if (msg.type === 'pong') {
        vivant = Date.now();
      } else if (msg.type === 'event') {
        if (abonnes[msg.id]) { abonnes[msg.id](msg.event); }
      }
    };
    ws.onclose = function () {
      viderGardes();
      if (lireJeton()) {
        dire('debranche');
        window.clearTimeout(relance);
        relance = window.setTimeout(brancher, 10000);
      }
    };
    ws.onerror = function () { dire('erreur-connexion'); };
  }

  // The network is back (or the page is visible again): do not wait for the 10 second retry.
  // If the connection still looks open, probe it; without an answer within 5 seconds it is dead: the same notice as
  // for an outage ("Home Assistant ne répond pas"), then reconnect right away.
  var vivant = 0, sonde = null;
  function presser() {
    var depart = Date.now(), lien = ws;
    if (!lireJeton()) { return; }
    if (ws && ws.readyState === 0) { return; }
    if (ws && ws.readyState === 1) {
      if (sonde) { return; }
      envoyer({ type: 'ping' });
      sonde = window.setTimeout(function () {
        sonde = null;
        if (vivant < depart && ws === lien && ws && ws.readyState === 1) { dire('debranche'); abandonner(); window.clearTimeout(relance); brancher(); }
      }, 5000);
      return;
    }
    window.clearTimeout(relance); brancher();
  }
  // Home Assistant says nothing when nothing changes: a ping every 30 seconds finds a dead connection without waiting.
  window.setInterval(function () { if (ws && ws.readyState === 1) { presser(); } }, 30000);
  window.addEventListener('online', presser);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { presser(); } });
  // Fully Kiosk Browser announces the network coming back itself when its JavaScript interface is enabled.
  if (window.fully && typeof window.fully.bind === 'function') {
    window.TABLETTE_RESEAU = presser;
    try { window.fully.bind('networkReconnect', 'TABLETTE_RESEAU();'); window.fully.bind('internetReconnect', 'TABLETTE_RESEAU();'); } catch (e) { /* ignore */ }
  }

  return {
    // opts: entites (list of entity ids), surEtat(state, detail), surChangement()
    demarrer: function (o) { opts = o || {}; if (jetonParAdresse() || codeParAdresse()) { return false; } brancher(); return true; },
    connecter: connecter,
    etat: function (id) { return etats[id] || null; },
    // When Home Assistant last updated this entity (milliseconds), null when unknown. TV only: not in the tablet's copy yet.
    depuis: function (id) { return (etats[id] && etats[id].vu) || null; },
    valeur: function (id) {
      var e = etats[id];
      return (!e || e.state === 'unavailable' || e.state === 'unknown' || e.state === '' || e.state === null) ? null : e.state;
    },
    nombre: function (id) {
      var v = this.valeur(id);
      return (v === null || isNaN(parseFloat(v))) ? null : parseFloat(v);
    },
    // Entities changed since the last call (then the list starts over). null: anything may have changed (reconnection).
    changees: function () { var c = changees; changees = {}; return c; },
    compte: function () { var n = 0, k; for (k in etats) { n++; } return n; },
    appeler: function (domaine, service, cible, donnees, reponse) {
      var o = { type: 'call_service', domain: domaine, service: service, service_data: donnees || {} }, n;
      if (cible) { o.target = { entity_id: cible }; }
      if (reponse) { o.return_response = true; }
      // Without a reply callback it is a command: a refusal from Home Assistant becomes a notice on screen.
      n = envoyer(o, reponse ? function (r) { reponse(r ? r.response : null); } : function (r, msg) {
        var e = msg && msg.error;
        if (msg && gardes[msg.id]) { window.clearTimeout(gardes[msg.id]); delete gardes[msg.id]; }
        if (!msg || msg.success) { return; }
        refus('Commande refusée par Home Assistant' + (e && e.message ? ' : ' + String(e.message).substring(0, 90) : '.'));
      });
      if (!n && !reponse) { refus('Commande pas envoyée : Home Assistant ne répond pas.'); }
      if (n && !reponse) { garder(n); }
      return n;
    },
    abonner: function (objet, evenement) { return envoyer(objet, null, evenement); },
    demander: function (objet, reponse) { return envoyer(objet, reponse); },
    nouveauJeton: function (j) { if (j.length < 20 || !garderJeton(j)) { return false; } try { window.localStorage.removeItem(CLE_R); } catch (e) { /* ignore */ } brancher(); return true; }
  };
})();
