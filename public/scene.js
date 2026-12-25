// The scene (shared with the author's wall tablet project, French names kept): a snowy house, its outdoor lamps and its driveway. Pure SVG, no image.
// Windows and lamps follow the lights, the sky follows the sun, snow and rain follow the weather.
// Lights, in config order: 0 to 5 the front windows, 6 the entrance, 7 and 8 the driveway lamps,
// 9 the gable window (the one facing the driveway).
// Mirrored: the house and the driveway are drawn as before, then flipped
// as one block by MIROIR (driveway on the left). Text is flipped a second time
// to read the right way (function droit). vivant.js uses MIROIR to place what goes on the house.
window.Scene = (function () {
  'use strict';
  // The house number on the gable, from the configuration (window.TABLETTE.numero), escaped. Empty when not set.
  var NUMERO = String((window.TABLETTE && window.TABLETTE.numero) || '').replace(/[^0-9A-Za-z -]/g, '');
  var W = 1280, H = 800;
  // x of the 6 front windows (lights 0 to 5). The door is between window 3 and window 4
  // (on screen: between kitchen and hallway). vivant.js uses it too (frost), through Scene.WX.
  var WX = [22, 110, 198, 286, 440, 528];
  // Touch zones of the tablet's home page [light, x, y, width, height], in house coordinates (before the mirror).
  // 1 unit = 1.25 px on screen (1600 px for 1280): 52 units = 65 px. No zone overlaps another, except the gable window (9),
  // laid over the driveway ones (7 and 8), around the gable window, without covering the two lanterns
  // (x 622 and 690). Window 3 is narrowed to 84 so it does not touch the entrance zone.
  var ZONES = [[0, 8, 44, 86, 160], [1, 96, 44, 86, 160], [2, 184, 44, 86, 160], [3, 272, 44, 84, 160], [4, 426, 44, 86, 160], [5, 514, 44, 86, 160],
    [6, 358, 44, 66, 160], [7, 600, 10, 88, 200], [8, 688, 10, 92, 200], [9, 629, 32, 54, 74]];
  var LANTERNES = [622, 690];
  var CIELS = {
    nuit: { ciel: ['#030615', '#0A1642', '#1E3B7E', '#3E63AE'], monts: ['#16255A', '#1B2D66'], foret: '#0C1740', sapins: '#071030' },
    crepuscule: { ciel: ['#161A4A', '#4A2F73', '#C2587A', '#F7A56B'], monts: ['#2B2458', '#352C66'], foret: '#1A163F', sapins: '#120F33' },
    jour: { ciel: ['#3F86D9', '#6AA9E8', '#A9D0F5', '#DCEBFA'], monts: ['#7F9CCB', '#93AEDA'], foret: '#2E4A6E', sapins: '#1F3A4F' }
  };
  var racine = null, noms = [];
  // The mirror: scene x = 860 - house x. Same place on screen as before (84 to 876 in the scene).
  var MIROIR = 'translate(860,566) scale(-1,1)';
  function mx(x) { return 860 - x; }
  // A text inside the flipped house: flipped once more, it reads the right way.
  function droit(x) { return 'transform="scale(-1,1)" x="' + (-x) + '"'; }

  function hasard(graine) {
    return function () { graine = (graine * 1664525 + 1013904223) >>> 0; return graine / 4294967296; };
  }
  function entre(r, a, b) { return a + r() * (b - a); }
  function choix(r, t) { return t[Math.floor(r() * t.length)]; }
  function n(x) { return Math.round(x); }

  function sapin(x, base, h, w, neige, couches) {
    var p = '', i, t, haut, bas, hw;
    for (i = 0; i < couches; i++) {
      t = i / couches;
      haut = base - h + h * t * 0.82;
      bas = base - h + h * (t * 0.82 + 0.42);
      hw = w * (0.38 + 0.62 * (i + 1) / couches) / 2;
      p += '<path d="M' + x + ' ' + n(haut) + ' L' + n(x - hw) + ' ' + n(bas) + ' Q' + x + ' ' + n(bas - 6) + ' ' + n(x + hw) + ' ' + n(bas) + ' Z"/>';
      if (neige) {
        p += '<path d="M' + x + ' ' + n(haut) + ' L' + n(x - hw * 0.62) + ' ' + n(haut + (bas - haut) * 0.62) + ' Q' + n(x - hw * 0.2) + ' ' + n(haut + (bas - haut) * 0.5) + ' ' + n(x + hw * 0.1) + ' ' + n(haut + (bas - haut) * 0.56) + ' L' + n(x + hw * 0.3) + ' ' + n(haut + (bas - haut) * 0.34) + ' Z" class="hiver" fill="#E6EEFC" opacity=".92"/>';
      }
    }
    return p + '<rect x="' + (x - 4) + '" y="' + n(base - h * 0.1) + '" width="8" height="' + n(h * 0.12) + '"/>';
  }

  function etoiles() {
    var r = hasard(11), o = '', i;
    for (i = 0; i < 150; i++) {
      o += '<circle cx="' + n(entre(r, 0, W)) + '" cy="' + n(entre(r, 60, 500)) + '" r="' + choix(r, [0.6, 0.8, 0.8, 1, 1.2, 1.6]) + '" fill="#fff" opacity="' + choix(r, [0.35, 0.5, 0.7, 0.95]) + '"/>';
    }
    return o;
  }
  function foret() {
    var r = hasard(4), o = '', x;
    for (x = -10; x < 1300; x += 26) { o += sapin(x + n(entre(r, -6, 6)), 648 + n(entre(r, -10, 6)), n(entre(r, 50, 96)), n(entre(r, 26, 40)), false, 3); }
    return o;
  }
  function brillants() {
    var r = hasard(9), o = '', i;
    for (i = 0; i < 90; i++) {
      o += '<circle cx="' + n(entre(r, 0, W)) + '" cy="' + n(entre(r, 668, 795)) + '" r="' + choix(r, [0.8, 1, 1.3]) + '" fill="#fff" opacity="' + choix(r, [0.5, 0.8, 1]) + '"/>';
    }
    return o;
  }

  // A light's name, its percentage under it, and the touch zone over it.
  function etiquette(i, x, nom, y) {
    y = y || 178;
    return '<text class="nomlum" id="nomlum' + i + '" ' + droit(x) + ' y="' + y + '" text-anchor="middle">' + nom + '</text>' +
      '<text class="pctlum" id="pctlum' + i + '" ' + droit(x) + ' y="' + (y + 17) + '" text-anchor="middle"></text>';
  }
  function zones(de, a) {
    return ZONES.filter(function (z) { return z[0] >= de && z[0] <= a; }).map(function (z) { return touche(z[0], z[1], z[2], z[3], z[4]); }).join('');
  }
  function touche(i, x, y, w, h) {
    return '<rect class="touche" data-lumiere="' + i + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#000" fill-opacity="0"/>';
  }

  function lueurMurale(i, x) {
    return '<g class="lueur" id="lueur' + i + '"><polygon points="' + (x - 11) + ',78 ' + (x + 11) + ',78 ' + (x + 49) + ',200 ' + (x - 49) + ',200" fill="url(#spill)" filter="url(#b8)" opacity=".8"/></g>';
  }
  function murale(i, x, dy) {
    return '<g class="lum" id="lum' + i + '" transform="translate(0,' + (dy || 0) + ')"><circle class="allumee force" cx="' + x + '" cy="69" r="20" fill="#FFC14D" opacity=".7" filter="url(#b8)"/>' +
      '<rect x="' + (x - 2.5) + '" y="56" width="5" height="5" fill="#0E1332"/><path d="M' + (x - 6) + ' 61h12l-2 16h-8z" fill="#0E1332"/>' +
      '<path class="eteinte" d="M' + (x - 3.8) + ' 63h7.6l-1.4 12h-4.8z" fill="#3B4780"/><path class="allumee force" d="M' + (x - 3.8) + ' 63h7.6l-1.4 12h-4.8z" fill="#FFE7A8"/></g>';
  }

  function maison() {
    var o = '', r = hasard(5), i, x, y, L, c;
    var cols = ['#FF5B5B', '#5BE08A', '#5BA8FF', '#FFD25B'];
    for (i = 0; i < WX.length; i++) {
      x = WX[i];
      o += '<g class="lueur" id="lueur' + i + '"><polygon points="' + (x + 2) + ',112 ' + (x + 56) + ',112 ' + (x + 104) + ',200 ' + (x - 46) + ',200" fill="url(#spill)" filter="url(#b8)" opacity=".8"/>' +
        '<rect x="' + (x - 14) + '" y="42" width="86" height="78" rx="10" fill="#FFC14D" opacity=".55" filter="url(#b14)"/></g>';
    }
    o += lueurMurale(6, 361) + lueurMurale(7, 622) + lueurMurale(8, 690);
    // The end wall (the gable), in perspective like the real house: its window in the middle, the house number,
    // and the two driveway lamps in the top corners.
    o += '<polygon points="600,30 710,8 710,120 600,142" fill="url(#murcote)"/><polygon points="600,128 710,106 710,120 600,142" fill="#0C1030"/>';
    o += '<polygon points="598,31 655,-16 712,8" fill="#2A3263"/><rect x="649" y="2" width="12" height="9" rx="1" fill="#161B3C"/>';
    for (y = 42; y < 130; y += 11) { o += '<line x1="600" y1="' + y + '" x2="710" y2="' + (y - 22) + '" stroke="#fff" stroke-opacity=".03"/>'; }
    // The gable window (light 9), in perspective like the wall. Its glow on the wall goes under it.
    o += '<g class="lueur" id="lueur9"><polygon points="616,46 694,30 694,104 616,120" fill="#FFC14D" opacity=".5" filter="url(#b14)"/></g>';
    o += '<g class="lum" id="lum9"><polygon points="632,51.6 678,42.4 678,88.4 632,97.6" fill="#0C1130" stroke="#5C69A6" stroke-width="3"/>' +
      '<path class="eteinte" d="M655 47V93M632 74.6L678 65.4" stroke="#2A3468" stroke-width="3"/>' +
      '<path class="eteinte" d="M637 90 L648 58" stroke="#8FA4E0" stroke-opacity=".25" stroke-width="3" stroke-linecap="round"/>' +
      '<polygon class="allumee force" points="633.5,53 676.5,44.4 676.5,87.2 633.5,95.8" fill="url(#lit)"/>' +
      '<path class="allumee" d="M655 47V93M632 74.6L678 65.4" stroke="#B6781A" stroke-width="3"/>' +
      '<polygon points="628,97.6 682,86.8 682,91.8 628,102.6" fill="#F6F9FF"/></g><text ' + droit(605) + ' text-anchor="end" y="92" font-family="Fraunces, serif" font-style="italic" font-size="14" fill="#C9D5F1">' + NUMERO + '</text>';
    // The gable roof: the front slope, covered with snow, rises to the ridge.
    o += '<polygon points="-16,20 612,20 663,-24 35,-24" fill="url(#toit)"/>';
    o += '<rect x="0" y="128" width="600" height="14" fill="#121736"/><rect x="0" y="30" width="600" height="100" fill="url(#mur)"/>';
    for (y = 42; y < 130; y += 11) { o += '<line x1="0" y1="' + y + '" x2="600" y2="' + y + '" stroke="#fff" stroke-opacity=".045"/>'; }
    o += '<rect x="-12" y="16" width="624" height="17" fill="#4A568F"/><rect x="-12" y="30" width="624" height="3" fill="#2A3263"/>';
    o += '<path class="hiver" d="M-20 18 Q-22 -2 6 -4 Q80 -12 160 -6 Q260 -14 340 -7 Q450 -13 540 -6 Q590 -10 612 -2 Q624 4 620 18 Q610 26 596 20 Q586 28 570 20 L30 20 Q14 28 4 20 Q-10 26 -20 18Z" fill="#F6F9FF"/>';
    o += '<path class="hiver" d="M-20 18 Q-10 26 4 20 Q14 28 30 20 L570 20 Q586 28 596 20 Q610 26 620 18 L620 14 L-20 14Z" fill="#CBD8F2" opacity=".7"/>';
    // The gable edge: the snow follows both slopes of the roof.
    o += '<path d="M604 27 L657 -19 L716 5" fill="none" stroke="#39437A" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<path class="hiver" d="M606 21 L657 -23 L718 1" fill="none" stroke="#F6F9FF" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>';
    for (x = -4; x < 610; x += 17) { L = n(entre(r, 4, 12)); o += '<path class="hiver" d="M' + x + ' 32 L' + (x + 2.5) + ' ' + (32 + L) + ' L' + (x + 5) + ' 32Z" fill="#E3ECFF" opacity=".85"/>'; }
    o += '<g id="noel">';
    for (i = 0, x = 4; x < 600; x += 21, i++) {
      c = cols[i % 4]; y = 40 + (i % 2 ? 2 : 0);
      o += '<circle cx="' + x + '" cy="' + y + '" r="7" fill="' + c + '" opacity=".45" filter="url(#b3)"/><circle cx="' + x + '" cy="' + y + '" r="3" fill="' + c + '"/>';
    }
    // The Christmas lights continue under the gable edge: up to the ridge and down again.
    for (L = 0; L <= 11; L++, i++) {
      c = cols[i % 4];
      x = L <= 5 ? 608 + 49 * L / 5 : 657 + 57 * (L - 5) / 6;
      y = L <= 5 ? 36 - 46 * L / 5 : -10 + 24 * (L - 5) / 6;
      o += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7" fill="' + c + '" opacity=".45" filter="url(#b3)"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3" fill="' + c + '"/>';
    }
    o += '</g>';
    for (i = 0; i < WX.length; i++) {
      x = WX[i];
      o += '<g class="lum" id="lum' + i + '">' +
        '<rect x="' + x + '" y="58" width="58" height="50" rx="3" fill="#0C1130" stroke="#5C69A6" stroke-width="3"/>' +
        '<path class="eteinte" d="M' + (x + 29) + ' 58V108M' + x + ' 80H' + (x + 58) + '" stroke="#2A3468" stroke-width="3"/>' +
        '<path class="eteinte" d="M' + (x + 6) + ' 100 L' + (x + 20) + ' 64" stroke="#8FA4E0" stroke-opacity=".25" stroke-width="3" stroke-linecap="round"/>' +
        '<rect class="allumee force" x="' + (x + 1.5) + '" y="59.5" width="55" height="47" rx="2" fill="url(#lit)"/>' +
        '<path class="allumee" d="M' + (x + 29) + ' 58V108M' + x + ' 80H' + (x + 58) + '" stroke="#B6781A" stroke-width="3"/>' +
        '<rect x="' + (x - 4) + '" y="108" width="66" height="5" rx="2" fill="#F6F9FF"/></g>';
    }
    // The door, its wreath, and the entrance lamp on its left (right on screen). Between windows 3 and 4.
    o += '<rect x="376" y="54" width="38" height="76" rx="2" fill="#161D46" stroke="#5C69A6" stroke-width="3"/><rect x="384" y="62" width="22" height="22" rx="2" fill="#FFD27A" opacity=".55"/>';
    o += '<g id="couronne"><circle cx="395" cy="96" r="8" fill="none" stroke="#3FAE6B" stroke-width="5"/><circle cx="395" cy="104" r="2.6" fill="#FF5B5B"/><circle cx="408" cy="98" r="1.8" fill="#FFD25B"/></g>';
    // The two driveway lamps are on the end wall, on the driveway side.
    o += murale(6, 361, 0) + murale(7, 622, -20) + murale(8, 690, -34);
    o += '<rect x="368" y="130" width="54" height="7" fill="#3B4780"/><rect x="361" y="137" width="68" height="7" fill="#323D72"/><rect class="hiver" x="366" y="128" width="58" height="4" rx="2" fill="#F6F9FF"/>';
    o += '<ellipse class="hiver" cx="300" cy="147" rx="345" ry="11" fill="#EEF3FD"/>';
    for (i = 0; i < WX.length; i++) { o += etiquette(i, WX[i] + 29, noms[i] || ''); }
    o += etiquette(6, 393, noms[6] || '');
    return o + zones(0, 6);
  }

  // The driveway: a cleared square and the car. Its two lamps are on the house; on the tablet, touching here turns them on.
  // In house coordinates: the driveway touches the gable, the car nose towards the wall.
  // The car, seen from the side: the only car drawing of the tablet project.
  function auto() {
    return '<path d="M40 146 V128 Q40 122 47 121 L58 119 L70 104 Q73 100 79 100 H110 Q116 100 119 105 L126 119 Q134 121 134 128 V146 Z" fill="#3A4685"/>' +
      '<path d="M63 119 L73 106 Q75 104 78 104 H90 V119Z M94 104 H109 Q112 104 114 107 L120 119 H94Z" fill="#0C1130"/>' +
      '<path class="hiver" d="M70 100 H112 Q116 96 110 95 H74 Q68 96 70 100Z" fill="#F6F9FF"/>' +
      '<rect x="40" y="140" width="94" height="6" fill="#222950"/><rect x="40" y="126" width="5" height="5" rx="1" fill="#FFE7A8"/><rect x="130" y="126" width="4" height="5" rx="1" fill="#FF5B5B"/>' +
      '<circle cx="60" cy="146" r="9" fill="#0A0E28"/><circle cx="60" cy="146" r="4" fill="#5C69A6"/><circle cx="114" cy="146" r="9" fill="#0A0E28"/><circle cx="114" cy="146" r="4" fill="#5C69A6"/>';
  }
  // How many cars in the driveway (0, 1, or 2 and more).
  var nbAutos = -1;
  function autos(n) {
    var a, b;
    n = isNaN(n) || n < 0 ? 0 : Math.min(n, 2);
    if (n === nbAutos || !racine) { return; }
    a = racine.querySelector('#auto1'); b = racine.querySelector('#auto2');
    if (!a || !b) { return; }
    nbAutos = n; a.style.display = n >= 1 ? '' : 'none'; b.style.display = n >= 2 ? '' : 'none';
  }
  function stationnement() {
    // The asphalt starts at the foot of the gable and comes towards us, with a small snowbank on each side.
    var o = '<polygon points="598,147 713,123 776,151 661,175" fill="#2B3156"/>' +
      '<path class="hiver" d="M713 123 L776 151" stroke="#F4F7FE" stroke-width="5" stroke-linecap="round" opacity=".7"/><path class="hiver" d="M598 147 L661 175 L776 151" fill="none" stroke="#F4F7FE" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>';
    // The gable window's light on the asphalt (on with lueur9, see lumiere).
    o += '<g class="lueur" id="lueur9-sol"><polygon points="636,104 678,95 744,140 650,164" fill="url(#spill)" filter="url(#b8)" opacity=".8"/></g>';
    // What covers the asphalt under the car (set by vivant.js): slush during a thaw, a glaze after freezing rain.
    o += '<polygon id="sol-entree" points="598,147 713,123 776,151 661,175" fill="#7C8494" opacity="0"/><path id="sol-traits" d="" fill="none" stroke="#59606F" stroke-width="6" stroke-linecap="round" opacity="0"/>';
    // The cars, seen from the side, facing the driveway window: 0, 1 or 2 according to Home Assistant (Scene.autos).
    // The second one is parked right behind the first.
    o += '<g id="auto2" transform="translate(586,-6)">' + auto() + '</g><g id="auto1" transform="translate(610,8)">' + auto() + '</g>';
    // Gable window: its name under the gable, on the same line as the driveway (a bit lower than the other names,
    // so it does not fall on the asphalt, where it was hard to read on the snow). Driveway name pushed towards the car.
    o += etiquette(9, 616, noms[9] || '', 192);
    o += '<text class="nomlum" id="nomlum7" ' + droit(712) + ' y="190" text-anchor="middle">Stationnement</text>' +
      '<text class="pctlum" id="pctlum7" ' + droit(712) + ' y="205" text-anchor="middle" data-groupe="1"></text>';
    // The driveway zones, then the gable window's on top.
    return o + zones(7, 9);
  }

  function construire(svg, lumieres) {
    racine = svg;
    noms = (lumieres || []).map(function (l) { return l.nom; });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
    svg.innerHTML = '<defs>' +
      '<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop id="c0" offset="0"/><stop id="c1" offset=".45"/><stop id="c2" offset=".78"/><stop id="c3" offset="1"/></linearGradient>' +
      '<linearGradient id="neige" x1="0" y1="0" x2="0" y2="1"><stop id="n0" offset="0" stop-color="#EAF1FC"/><stop id="n1" offset="1" stop-color="#8CA5DA"/></linearGradient>' +
      '<linearGradient id="aur" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2BE6A0" stop-opacity="0"/><stop offset=".3" stop-color="#2BE6A0"/><stop offset=".65" stop-color="#46C8FF"/><stop offset="1" stop-color="#9A6BFF" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="mur" x1="0" y1="0" x2="0" y2="1"><stop id="m0" offset="0" stop-color="#343E72"/><stop id="m1" offset="1" stop-color="#222950"/></linearGradient>' +
      '<linearGradient id="murcote" x1="0" y1="0" x2="0" y2="1"><stop id="mc0" offset="0" stop-color="#252C5A"/><stop id="mc1" offset="1" stop-color="#161B3C"/></linearGradient>' +
      '<linearGradient id="toit" x1="0" y1="0" x2="0" y2="1"><stop id="t0" offset="0" stop-color="#C9D6F0"/><stop id="t1" offset="1" stop-color="#EEF3FD"/></linearGradient>' +
      '<linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC65C" stop-opacity=".55"/><stop offset="1" stop-color="#FFC65C" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="lit" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#FFF0B8"/><stop offset="1" stop-color="#FFB534"/></radialGradient>' +
      '<radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF6D0" stop-opacity=".55"/><stop offset=".35" stop-color="#BFD2FF" stop-opacity=".22"/><stop offset="1" stop-color="#BFD2FF" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="halojour" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF9DC" stop-opacity=".9"/><stop offset=".3" stop-color="#FFE9A8" stop-opacity=".4"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="lune" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#FFFEF4"/><stop offset=".6" stop-color="#F3E9C4"/><stop offset="1" stop-color="#CFC395"/></radialGradient>' +
      // The cloud bank of what is coming and the heavy sky of a falling barometer (vivant.js sets their colours).
      '<radialGradient id="front" cx=".5" cy=".5" r=".5"><stop id="f0" offset=".25" stop-color="#4C546B" stop-opacity=".95"/><stop id="f1" offset="1" stop-color="#4C546B" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="lourd" x1="0" y1="0" x2="0" y2="1"><stop id="l0" offset="0" stop-color="#3A4158" stop-opacity="0"/><stop id="l1" offset="1" stop-color="#3A4158" stop-opacity=".95"/></linearGradient>' +
      '<filter id="b30" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="30"/></filter>' +
      '<filter id="b14" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="14"/></filter>' +
      '<filter id="b8" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>' +
      '<filter id="b3" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3"/></filter></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#ciel)"/>' +
      '<g id="astres-nuit">' +
      '<path class="aurore" d="M-60 330 C 180 180, 420 310, 700 220 S 1080 120, 1360 240" fill="none" stroke="url(#aur)" stroke-width="120" opacity=".55" filter="url(#b30)"/>' +
      '<path class="aurore" d="M-60 410 C 240 290, 520 390, 820 300 S 1160 230, 1360 330" fill="none" stroke="url(#aur)" stroke-width="60" opacity=".26" filter="url(#b30)"/>' +
      etoiles() +
      '<g id="lune-g"><circle id="halolune" cx="742" cy="196" r="150" fill="url(#halo)"/><circle cx="742" cy="196" r="42" fill="url(#lune)"/><circle cx="730" cy="184" r="7" fill="#B9AE84" opacity=".22"/><circle cx="756" cy="208" r="10" fill="#B9AE84" opacity=".18"/><circle cx="748" cy="180" r="4" fill="#B9AE84" opacity=".2"/><path id="lune-ombre" fill="#0A1642" opacity=".88"/></g></g>' +
      '<g id="astre-jour"><circle id="halosoleil" cx="742" cy="196" r="170" fill="url(#halojour)"/><circle id="soleil" cx="742" cy="196" r="38" fill="#FFF3C4"/></g>' +
      '<g id="nuages"><ellipse cx="760" cy="238" rx="150" ry="20" fill="#C6D4F6" opacity=".22" filter="url(#b14)"/><ellipse cx="430" cy="360" rx="260" ry="22" fill="#9FB6EA" opacity=".12" filter="url(#b14)"/></g>' +
      '<g id="couvert"><ellipse cx="300" cy="250" rx="420" ry="70" fill="#C9D3EA" filter="url(#b30)"/><ellipse cx="820" cy="210" rx="460" ry="80" fill="#B9C5E0" filter="url(#b30)"/><ellipse cx="1150" cy="300" rx="320" ry="60" fill="#C9D3EA" filter="url(#b30)"/></g>' +
      '<g id="horizon"></g>' +
      '<path id="mont1" d="M0 640 L90 580 L170 624 L270 556 L360 612 L470 566 L560 622 L690 548 L800 618 L900 574 L1010 628 L1120 560 L1210 612 L1280 580 V800 H0Z"/>' +
      '<path id="mont2" d="M0 640 C 200 590, 420 620, 640 606 S 1050 580, 1280 616 V800 H0Z"/>' +
      '<g id="foret">' + foret() + '</g>' +
      '<path d="M0 668 C 260 640, 520 662, 800 650 S 1150 664, 1280 644 V800 H0Z" id="sol1" fill="url(#neige)"/>' +
      '<path d="M0 730 C 300 700, 640 742, 1280 712 V800 H0Z" id="sol2" fill="#B5C6EA" opacity=".45"/>' + '<g class="hiver">' + brillants() + '</g>' +
      '<g id="sapins">' + sapin(62, 716, 150, 78, true, 4) + sapin(930, 706, 160, 80, true, 4) + sapin(968, 712, 112, 58, true, 4) + '</g>' +
      '<g id="chez-nous" transform="' + MIROIR + '">' + maison() + '</g>' +
      '<g id="chez-nous-auto" transform="' + MIROIR + '">' + stationnement() + '</g>' +
      '<g id="saison"></g>' +
      '<path d="M0 786 C 300 768, 760 792, 1280 772 V800 H0Z" id="sol3" fill="#F4F7FE" opacity=".8"/>';
    ciel('nuit', 'clear-night');
  }

  function voir(id, oui) { var e = racine.querySelector('#' + id); if (e) { e.setAttribute('display', oui ? 'inline' : 'none'); } }
  function attr(id, nom, v) { var e = racine.querySelector('#' + id); if (e) { e.setAttribute(nom, v); } }

  // moment: nuit, crepuscule or jour (night, dusk, day). meteo: the state of the Home Assistant weather entity.
  function ciel(moment, meteo) {
    var p = CIELS[moment] || CIELS.nuit, i;
    var gris = /cloudy|fog|rainy|pouring|snowy|hail|lightning/.test(meteo || '') && meteo !== 'partlycloudy';
    for (i = 0; i < 4; i++) { attr('c' + i, 'stop-color', p.ciel[i]); }
    attr('mont1', 'fill', p.monts[0]); attr('mont2', 'fill', p.monts[1]);
    attr('foret', 'fill', p.foret); attr('sapins', 'fill', p.sapins);
    voir('astres-nuit', moment === 'nuit' && !gris);
    voir('astre-jour', moment !== 'nuit' && !gris);
    attr('soleil', 'cy', moment === 'crepuscule' ? 560 : 196); attr('halosoleil', 'cy', moment === 'crepuscule' ? 560 : 196);
    attr('soleil', 'fill', moment === 'crepuscule' ? '#FFD9A0' : '#FFF3C4');
    voir('nuages', meteo === 'partlycloudy' || !gris);
    voir('couvert', gris);
    attr('couvert', 'opacity', moment === 'nuit' ? 0.2 : 0.75);
  }

  // allumee: true or false. intensite: 0 to 1 for a dimmable light, otherwise null.
  // absente: the light is unavailable in Home Assistant (dashed frame, "indisponible" under its name).
  function lumiere(i, allumee, intensite, absente) {
    var g = racine.querySelector('#lum' + i), l = racine.querySelector('#lueur' + i), t = racine.querySelector('#nomlum' + i), p = racine.querySelector('#pctlum' + i);
    var force = allumee ? (intensite === null ? 1 : 0.4 + 0.6 * intensite) : 1, f, k, texte;
    if (g) {
      g.setAttribute('class', allumee ? 'lum on' : (absente ? 'lum absent' : 'lum'));
      f = g.querySelectorAll('.force');
      for (k = 0; k < f.length; k++) { f[k].setAttribute('opacity', force.toFixed(2)); }
    }
    if (l) { l.setAttribute('class', allumee ? 'lueur on' : 'lueur'); l.setAttribute('opacity', force.toFixed(2)); }
    l = racine.querySelector('#lueur' + i + '-sol');
    if (l) { l.setAttribute('class', allumee ? 'lueur on' : 'lueur'); l.setAttribute('opacity', force.toFixed(2)); }
    if (t && i !== 7) { t.setAttribute('class', allumee ? 'nomlum on' : (absente ? 'nomlum absent' : 'nomlum')); }
    if (p && !p.hasAttribute('data-groupe')) {
      texte = absente ? 'indisponible' : (allumee && intensite !== null ? Math.round(intensite * 100) + ' %' : '');
      if (p.textContent !== texte) { p.textContent = texte; }
      p.setAttribute('class', absente ? 'pctlum absent' : 'pctlum');
    }
  }

  function noel(oui) { voir('noel', oui); voir('couronne', oui); }

  // Falling snow or rain, in an HTML layer over the scene.
  function tombe(couche, sorte) {
    if (couche.getAttribute('data-sorte') === sorte) { return; }
    couche.setAttribute('data-sorte', sorte);
    couche.textContent = '';
    if (!sorte) { return; }
    var r = hasard(21), i, f, nb = sorte === 'neige' ? 46 : 60;
    for (i = 0; i < nb; i++) {
      f = document.createElement('i');
      f.className = sorte;
      f.style.left = entre(r, 0, 100).toFixed(1) + '%';
      f.style.animationDuration = (sorte === 'neige' ? entre(r, 9, 18) : entre(r, 0.7, 1.3)).toFixed(2) + 's';
      f.style.animationDelay = (-entre(r, 0, 18)).toFixed(2) + 's';
      if (sorte === 'neige') { f.style.width = f.style.height = choix(r, [4, 5, 6, 8]) + 'px'; f.style.opacity = choix(r, [0.5, 0.7, 0.9]); }
      couche.appendChild(f);
    }
  }

  // The percentage of a group (the driveway): one text for two lamps.
  function pourcentGroupe(i, pct) { var p = racine && racine.querySelector('#pctlum' + i), t = pct > 0 ? pct + ' %' : ''; if (p && p.textContent !== t) { p.textContent = t; } }
  return { MIROIR: MIROIR, mx: mx, WX: WX, ZONES: ZONES, LANTERNES: LANTERNES, auto: auto, autos: autos, construire: construire, ciel: ciel, lumiere: lumiere, noel: noel, tombe: tombe, pourcentGroupe: pourcentGroupe, hasard: hasard, entre: entre, choix: choix };
})();
