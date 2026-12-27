'use strict';
const $ = (id) => document.getElementById(id), W = ZR.WAHL, MARKE = { 80: '80er', 90: '90er', '00': '2000er' };
let p = null, szene = '', schluessel = '', letzteStimmen = null;
const fx = ZR.Effekte($('effekte'));
const el = (art, klasse, text) => { const e = document.createElement(art); if (klasse) e.className = klasse; if (text !== undefined) e.textContent = text; return e; };

// ---------- Säulen ----------
const S = {};
W.forEach((w) => {
  const s = el('div', 's j' + w), k = el('div', 'koerper'), wert = el('div', 'wert'), zahl = el('span'), klein = el('small', '', '%'), anz = el('div', 'anzahl'), anzZ = el('span'), kappe = el('img', 'kappe'), schild = el('div', 'schild'), m = el('img');
  kappe.src = '../bild/' + { 80: 'vinyl', 90: 'cd', '00': 'mp3' }[w] + '.webp'; kappe.alt = ''; m.src = '../bild/marke-' + w + '.webp'; m.alt = MARKE[w];
  wert.append(zahl, klein); anz.append(anzZ); schild.append(m); k.append(wert, kappe, el('div', 'fuellung'), anz, schild); s.append(k); $('saeulen').append(s);
  S[w] = { s, k, zahl, anz, anzZ, ist: 0 };
});
// Zahl läuft zum neuen Wert
function laufen(o, ziel) {
  clearInterval(o.t); if (o.ist === ziel) { o.zahl.textContent = ziel; return; }
  o.t = setInterval(() => { o.ist += Math.sign(ziel - o.ist) * Math.max(1, Math.round(Math.abs(ziel - o.ist) / 6)); o.zahl.textContent = o.ist; if (o.ist === ziel) clearInterval(o.t); }, 45);
}
function saeulen(v, stich) {
  const proz = ZR.prozente(v, stich || W), hoch = Math.max(50, ...W.map((w) => proz[w])), n = W.reduce((a, w) => a + v[w], 0), vorn = ZR.vorn(v);
  W.forEach((w) => {
    const o = S[w]; o.k.style.setProperty('--h', (4 + 42 * proz[w] / hoch).toFixed(2) + 'rem'); laufen(o, proz[w]);
    o.s.classList.toggle('stern', vorn === w); o.s.classList.toggle('hinten', !!vorn && vorn !== 'gleich' && vorn !== w); o.s.classList.toggle('raus', !!stich && !stich.includes(w));
    o.anz.hidden = !p.cfg.stimmenzahl || !n; o.anzZ.textContent = v[w] + (v[w] === 1 ? ' Stimme' : ' Stimmen');
    if (letzteStimmen && v[w] > letzteStimmen[w]) { o.s.classList.remove('stoss'); void o.s.offsetWidth; o.s.classList.add('stoss'); }
  });
  letzteStimmen = { ...v };
  $('stimmen').textContent = n; $('kStimmen').hidden = !p.cfg.stimmenzahl;
  const f = $('fuehrt'); f.textContent = !vorn ? '–' : vorn === 'gleich' ? 'Gleich' : MARKE[vorn].toUpperCase(); f.className = vorn === '00' || vorn === 'gleich' ? 'lang' : ''; f.style.color = { 80: '#ff8ac4', 90: '#cfa6ff', '00': '#8fd6ff' }[vorn] || '#fff';
}
function uhr(t) {
  const r = p.r, u = $('uhr'); let titel = 'Runde ' + r.nr, text = '', klasse = 'wort', teil = 0;
  if (r.phase === 'laeuft') { const rest = Math.max(0, r.ende - t); titel = r.stich ? 'Stichwahl – noch' : 'Runde ' + r.nr + ' – noch'; text = ZR.zeit(rest); klasse = text.length > 5 ? 'lang' : rest <= 30000 && rest > 0 ? 'knapp' : ''; teil = rest / Math.max(1, r.ende - r.start); if (!rest) { text = 'Auszählung'; klasse = 'wort'; } }
  else if (r.phase === 'pause') { titel = 'Pause – noch'; text = ZR.zeit(r.rest); klasse = text.length > 5 ? 'lang' : ''; }
  else if (r.phase === 'gleichstand') { titel = 'Runde ' + r.nr; text = 'Gleichstand!'; klasse = 'wort eng'; }
  else if (r.phase === 'sieg') text = 'Gleich weiter';
  else if (r.phase === 'ende') text = 'Beendet';
  else text = 'Gleich geht’s los';
  $('uhrtitel').textContent = titel; if (u.textContent !== text) u.textContent = text; u.className = klasse;
  if (klasse.startsWith('wort')) u.style.fontSize = text.length > 13 ? '3.7rem' : text.length > 10 ? '4.4rem' : ''; else u.style.fontSize = '';
  $('lauf').firstChild.style.width = (Math.min(1, teil) * 100).toFixed(1) + '%';
}

// ---------- Szenen ----------
function zeige(n) {
  if (szene === n) return;
  szene = n; ['abstimmung', 'sieg', 'gewinn'].forEach((x) => { $(x).hidden = x !== n; }); $('qrklein').hidden = n === 'abstimmung';
  fx.stop();
}
function siegZeigen(t) {
  const r = p.r, k = 'sieg' + r.id; zeige('sieg');
  if (schluessel !== k) {
    schluessel = k; const w = r.sieger, s = $('sieg');
    $('siegMarke').hidden = false; s.querySelector('.s1').textContent = 'Die'; s.querySelector('.s2').textContent = 'haben gewonnen!'; s.className = 'szene j' + w; $('siegGrund').src = '../bild/sieg-' + w + '.jpg'; $('siegMarke').src = '../bild/marke-' + w + '.webp'; $('siegMarke').alt = MARKE[w];
    $('siegProzent').textContent = ZR.prozente(r.v, r.stich || W)[w] + ' %';
    fx.start('konfetti', Math.min(60000, r.siegBis - t), { 80: ['#ff2d95', '#ffb02e', '#29e7ff', '#fff27a', '#fff'], 90: ['#9d4dff', '#c6ff3d', '#19e3d2', '#ff7ac8', '#fff'], '00': ['#1fa8ff', '#fff', '#a9e2ff', '#cfd9ea', '#ffd23e'] }[w]); ton('fanfare');
  }
  const los = p.shows.find((x) => x.runde && x.ab > t);
  $('siegDanach').textContent = los ? 'Bleibt dran: Gleich losen wir einen Gewinner aus!' : p.cfg.auto ? 'Nächste Runde in ' + ZR.zeit(r.siegBis - t) : 'Die Musik bestimmt ihr – gleich geht es weiter!';
}
// Runde ohne eine einzige Stimme: Das bisherige Jahrzehnt läuft weiter
function leerZeigen(t) {
  const k = 'leer' + p.r.id, w = p.musik, s = $('sieg'); zeige('sieg');
  if (schluessel !== k) {
    schluessel = k; s.className = 'szene leer j' + (w || '90'); $('siegGrund').src = '../bild/sieg-' + (w || '90') + '.jpg'; $('siegMarke').hidden = !w; if (w) { $('siegMarke').src = '../bild/marke-' + w + '.webp'; $('siegMarke').alt = MARKE[w]; }
    s.querySelector('.s1').textContent = w ? 'Keiner hat abgestimmt! Die' : 'Keiner hat abgestimmt!'; s.querySelector('.s2').textContent = w ? 'laufen weiter!' : 'Neue Runde, neue Chance!'; $('siegProzent').textContent = ''; fx.stop && fx.stop();
  }
  $('siegDanach').textContent = p.cfg.auto ? 'Nächste Runde in ' + ZR.zeit(p.r.siegBis - t) : '';
}
let letzterTon = '';
const einmal = (k, art) => { if (letzterTon !== k) { letzterTon = k; ton(art); } };
function gewinnZeigen(x, t) {
  zeige('gewinn');
  const s = (t - x.ab) / 1000, i = $('gInhalt'), g = $('gewinn'); let teil;
  if (t >= x.auf) teil = 'da'; else if (s < 4) teil = 'ansage'; else if (s < 7) teil = 'preis'; else if (s < 13) teil = 'z' + (5 - Math.floor(s - 7)); else teil = 'walzen';
  const k = x.id + teil;
  if (schluessel !== k) {
    schluessel = k; i.replaceChildren(); g.className = 'szene' + (teil === 'walzen' || teil[0] === 'z' ? ' spannung' : '');
    if (teil === 'ansage') { i.append(el('p', 'g1', x.runde ? 'Rundengewinn' : 'Gewinnspiel'), el('p', 'g2', x.runde ? 'Einer von euch gewinnt jetzt!' : 'Handys raus – jetzt wird’s spannend!')); einmal(k, 'rauschen'); ZR.foto(x.foto); }
    else if (teil === 'preis') { bild(i, x); i.append(el('p', 'g2', 'Zu gewinnen gibt es'), el('p', 'gpreis', x.preis)); einmal(k, 'rauschen'); }
    else if (teil === 'walzen') {
      const w = el('div', 'walzen' + (x.max > 999 || x.nr > 999 ? ' viele' : '')), n = x.nr ? ZR.nummer(x.nr) : '???';
      [...n].forEach(() => w.append(el('b'))); i.append(el('p', 'g2', x.direkt ? 'Wer hat die Glücksstimme abgegeben?' : 'Wer ist es?'), w); w.dataset.n = n; einmal(k, 'trommel');
    } else if (teil[0] === 'z') { i.append(el('p', 'gzahl', teil.slice(1))); einmal(k, 'tick'); }
    else {
      i.append(el('p', 'r1', x.runde ? 'Gewinner der Runde ' + x.runde + '!' : 'Wir haben einen Gewinner!'), el('p', 'r2', 'Herzlichen Glückwunsch!'));
      const nr = el('p', 'rnr'); if (x.nr) { if (x.name) { nr.append(el('small', '', 'Teilnehmer Nr. ' + ZR.nummer(x.nr)), x.name); if (x.name.length > 14) nr.style.fontSize = '8.4rem'; } else nr.append('Teilnehmer Nr. ' + ZR.nummer(x.nr)); } else { nr.append(x.name); if (x.name.length > 16) nr.style.fontSize = '9rem'; }
      const text = el('div'); text.append(nr, el('p', 'rt', 'Du hast gewonnen:'), el('p', 'gpreis', x.preis)); if (x.preis.length > 26) text.lastChild.style.fontSize = '5.6rem';
      if (x.text) text.append(el('p', 'rt', x.text));
      const z = el('div', 'zeile'); bild(z, x); z.append(text); i.append(z, el('p', 'rb', p.cfg.abholung));
      fx.start('feuer', Math.max(2000, Math.min(60000, x.bis - t - 3000))); einmal(k, 'fanfare');
    }
  }
  if (teil === 'walzen') { const w = i.querySelector('.walzen'), n = w.dataset.n, rest = (x.auf - t) / 1000; [...w.children].forEach((b, j) => { const fest = rest < (n.length - 1 - j) * 1.1 + 0.6; if (fest && !b.classList.contains('fest')) { b.className = 'fest'; ton('tick'); } b.textContent = fest ? n[j] : Math.floor(Math.random() * 10); }); }
}
function bild(ziel, x) { if (!x.foto) return; const b = el('img', 'gfoto'); b.alt = ''; b.hidden = true; ziel.append(b); ZR.foto(x.foto).then((d) => { if (d) { b.src = d; b.hidden = false; } }); }

// ---------- Endspurt: Sprüche vor Schluss (Zeiten und eigene Sprüche kommen aus der Verwaltung) ----------
// [große Zeile, kleine Zeile]; Funktionen bekommen das führende Jahrzehnt
const FERTIG = [
  [(v) => (v === 'gleich' ? 'Kopf an Kopf!' : v ? 'Die ' + MARKE[v] + ' liegen vorn!' : 'Noch keine Stimme!'), (v) => (v === 'gleich' ? 'Deine Stimme entscheidet!' : v ? 'Lasst ihr euch das gefallen?' : 'Wer macht den Anfang?')],
  ['Handy raus!', 'Scannen, tippen, fertig!'], ['Hast du schon abgestimmt?', 'Und dein Nachbar?'], ['Wer nicht abstimmt …', '… der muss tanzen!'], ['Da geht noch was!', 'Hol deine Freunde dazu!'],
  ['Du bestimmst das Jahr!', 'Code scannen und wählen!'], ['Am Tresen schon gefragt?', 'Da fehlen noch Stimmen!'], ['Wer nicht abstimmt …', '… der gibt einen aus!'],
];
// Für die Gewinne: verspricht nur, was stimmt – wer abstimmt, ist im Lostopf
const GEWINNE = [['Mitmachen und gewinnen!', 'Abstimmen und ab in den Lostopf!'], ['Schon im Lostopf?', 'Nur wer abstimmt, kann gewinnen!'], ['Heute dein Glückstag?', 'Handy raus und mitmachen!'], ['Das Glück wartet!', 'Code scannen, abstimmen, gewinnen!'], ['Hast du deine Nummer?', 'Abstimmen und Nummer sichern!']];
const gewinnTexte = (l) => { const o = []; for (let i = 0; i < Math.max(GEWINNE.length, l.length); i++) { if (l[i]) o.push([l[i], 'gibt es zu gewinnen!']); if (GEWINNE[i]) o.push(GEWINNE[i]); } return o; };
const minuten = (n, art) => ['Nur noch ' + n + ' Minuten!', art === 'gewinne' ? (n % 2 ? 'Abstimmen und gewinnen!' : 'Ab in den Lostopf!') : n % 2 ? 'Stimm jetzt ab!' : art === 'beides' ? 'Abstimmen und gewinnen!' : 'Jede Stimme zählt!'];
const mischen = (a, b) => { const o = []; for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) o.push(a[i]); if (b[i]) o.push(b[i]); } return o; };
// Plan einer Runde: [Restsekunde, Spruch, Ende]. Zeitansagen stehen fest, dazwischen eigene und fertige Sprüche im eingestellten Abstand
let planFuer = '', plan = [];
function planen(e, nr) {
  const k = JSON.stringify([e, nr]); if (k === planFuer) return plan; planFuer = k; plan = [];
  const g = e.art === 'gewinne', ab = Math.round(e.ab * 60), schluss = Math.max(10, e.bis);
  const fest = { 60: ['Letzte Minute!', g ? 'Schnell noch in den Lostopf!' : 'Jetzt oder nie!'], 30: ['Nur noch 30 Sekunden!', g || e.art === 'beides' ? 'Abstimmen und gewinnen!' : 'Gebt alles!'], 19: ['Letzte Chance!', g ? 'Nur wer abstimmt, kann gewinnen!' : 'Gleich steht der Sieger fest!'] };
  for (let m = 60; m > 1; m--) if (m <= 5 || m % 5 === 0 || m * 60 === ab) fest[m * 60] = minuten(m, e.art);
  const marken = Object.keys(fest).map(Number).filter((z) => z <= ab && z > schluss).sort((a, b) => b - a);
  for (let z = ab; z > schluss;) {
    const next = marken.find((m) => m < z) || schluss;
    if (fest[z] || z - next >= e.dauer) plan.push([z, fest[z] || null, Math.max(z - e.dauer, next)]);
    z = Math.max(next, z - e.dauer - e.pause);
  }
  const frei = plan.filter((x) => !x[1]), dreh = (l) => l.map((x, i) => l[(i + (nr - 1) * Math.max(1, frei.length)) % l.length]), eigen = dreh(e.eigene.map((x) => [x, '']));
  const vorrat = g ? gewinnTexte(e.preise || []) : e.art === 'beides' ? mischen(FERTIG, gewinnTexte(e.preise || [])) : FERTIG, fertig = e.fertige || !eigen.length ? dreh(vorrat) : [];
  // Eigene Sprüche haben Vorrang: Passen nicht alle, bleiben fertige draußen
  const topf = mischen(eigen, fertig.slice(0, Math.max(0, frei.length - eigen.length)));
  frei.forEach((x, i) => { x[1] = topf[i % topf.length]; }); return plan;
}
let spruch = '';
// ---------- Werbelogos: laufen oben anstelle des Schriftzugs, nach Serveruhr der Reihe nach ----------
let logoJetzt = '';
const spurtLaeuft = (t) => { const c = p.cfg.endspurt, rest = (p.r.ende - t) / 1000; return !!c && p.r.phase === 'laeuft' && rest <= (c.ab || 3) * 60 && rest > (c.bis || 0); };
function werbung(t) {
  const w = p.cfg.werbung, e = $('werbung'); let l = null;
  // In den letzten drei Minuten haben die Endspurt-Sprüche Vorrang
  if (w && !(spurtLaeuft(t) && p.r.ende - t <= 183000)) {
    const takt1 = (w.dauer + w.pause) * 1000, n = Math.floor(t / takt1), i = n % w.logos.length; w.logos.forEach((x) => ZR.foto(x.id));
    if (t % takt1 < w.dauer * 1000) l = w.logos[i];
  }
  const k = l ? l.id + w.art : ''; if (k === logoJetzt) return !!l && !e.hidden; logoJetzt = k;
  if (!l) { e.hidden = true; $('abstimmung').classList.remove('werb'); return false; }
  e.hidden = true;
  ZR.foto(l.id).then((d) => {
    if (logoJetzt !== k) return; if (!d) { $('abstimmung').classList.remove('werb'); setTimeout(() => { if (logoJetzt === k) logoJetzt = ''; }, 5000); return; }
    const i = e.querySelector('img'); i.onload = () => { if (logoJetzt !== k) return; e.className = w.art + (l.d ? ' dunkel' : ''); e.hidden = false; const h = e.firstChild; e.style.setProperty('--weg', Math.max(0, (e.clientWidth - h.offsetWidth) / 2 - 8) + 'px'); $('abstimmung').classList.add('werb'); }; i.src = ''; i.src = d;
  });
  return false;
}
function endspurt(t, logo) {
  const r = p.r, e = $('endspurt'), c = p.cfg.endspurt && { art: 'abstimmung', ab: 3, bis: 0, dauer: 6, pause: 4, eigene: [], fertige: true, ...p.cfg.endspurt }, rest = Math.ceil((r.ende - t) / 1000); let k = '', x = null;
  if (c && !logo && r.phase === 'laeuft' && rest > c.bis && rest <= c.ab * 60) {
    if (rest <= 10) k = r.id + 'z' + rest; else { x = planen(c, r.nr).find((y) => rest <= y[0] && rest > y[2]); if (x) k = r.id + 's' + x[0]; }
  }
  if (k === spruch) return; const vorher = spruch; spruch = k;
  // Der Spruch steht oben anstelle des Schriftzugs, Balken, QR-Code und Uhr bleiben frei
  const kopf = (weg) => $('abstimmung').classList.toggle('spurt', weg);
  if (!k) { if (vorher.includes('s') && r.phase === 'laeuft' && p.cfg.endspurt) { e.className = 'weg'; setTimeout(() => { if (!spruch) { e.hidden = true; kopf(false); } }, 330); } else { e.hidden = true; kopf(false); } return; }
  const b = el('b'), u = el('span'), v = ZR.vorn(r.v);
  const art = (y) => (typeof y === 'function' ? y(v) : y);
  if (x) { b.textContent = art(x[1][0]); u.textContent = art(x[1][1]); } else { b.textContent = rest; u.textContent = c.art !== 'abstimmung' ? 'Schnell noch mitmachen!' : 'Jetzt noch abstimmen!'; }
  u.hidden = !u.textContent; e.replaceChildren(b, u); e.className = x ? '' : 'zahl'; e.hidden = false; if (x) { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
  kopf(true); if (x) for (let g = 9.4; g > 2.2; g -= 0.4) { b.style.fontSize = g + 'rem'; u.style.fontSize = Math.min(5, g * 0.62) + 'rem'; if (b.offsetHeight + (u.hidden ? 0 : u.offsetHeight) <= e.clientHeight - 4 && b.scrollWidth <= e.clientWidth && u.scrollWidth <= e.clientWidth) break; }
  einmal(k, x ? 'rauschen' : 'tick');
}

function takt() {
  if (!p) return;
  const t = ZR.jetzt(), x = p.shows.find((y) => y.ab <= t && y.bis > t), r = p.r;
  if (x) gewinnZeigen(x, t);
  else if (r.phase === 'sieg' && r.sieger && t >= r.siegAb && t < r.siegBis) siegZeigen(t);
  else if (r.phase === 'sieg' && !r.sieger && t >= r.siegAb && t < r.siegBis) leerZeigen(t);
  else { schluessel = ''; zeige('abstimmung'); uhr(t); endspurt(t, werbung(t)); }
}
setInterval(takt, 90);
W.forEach((w) => { new Image().src = '../bild/sieg-' + w + '.jpg'; });

const nachsehen = ZR.wache(() => { const t = ZR.jetzt(), r = p.r; return r.phase === 'laeuft' && r.ende - t < 4000 && r.ende - t > -8000 ? 900 : 1800; }, (n) => {
  if (p && (n.key !== p.key || n.r.id !== p.r.id)) letzteStimmen = null;
  p = n; document.body.classList.toggle('ruhig', !n.cfg.animation); $('stoerung').hidden = true;
  saeulen(n.r.v, n.r.stich);
  const sp = n.musik; $('spielt').hidden = !sp; if (sp) { const i = $('spielt').querySelector('img'); i.src = '../bild/marke-' + sp + '.webp'; i.alt = MARKE[sp]; }
  regie();
  const z = $('naechste'); z.hidden = !n.naechste; z.textContent = n.naechste === 1 ? 'Die nächste Stimme löst eine Verlosung aus!' : 'Noch ' + n.naechste + ' Stimmen bis zur nächsten Verlosung!';
  takt();
}, (e, n) => { if (n > 2) $('stoerung').hidden = false; });

// ---------- Vollbild, Ton, wach bleiben ----------
let mausT; const maus = () => { document.body.classList.add('maus'); clearTimeout(mausT); mausT = setTimeout(() => document.body.classList.remove('maus'), 3000); };
['mousemove', 'touchstart', 'keydown'].forEach((e) => addEventListener(e, maus, { passive: true }));
let ac = null;
async function wach() { try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch { /* geht nicht überall */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) wach(); }); wach();
function voll() {
  const d = document.documentElement; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { /* ohne Ton */ }
  if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else { const f = d.requestFullscreen || d.webkitRequestFullscreen; if (f) { const x = f.call(d); if (x && x.catch) x.catch(() => {}); } }
  wach(); document.body.classList.remove('maus');
}
// Regie auf der Leinwand: nur wenn dieses Gerät in der Verwaltung angemeldet ist
const zugang = () => { try { return localStorage.getItem('zr-token') || ''; } catch { return ''; } };
let sicher = 0;
function regie() {
  const da = !!zugang(), ph = p.r.phase; $('rNeu').hidden = !da || ph === 'gleichstand'; $('rTimer').hidden = !da || !['laeuft', 'pause'].includes(ph);
  if (Date.now() > sicher) $('rNeu').textContent = ['laeuft', 'pause'].includes(ph) ? 'Neue Abstimmung' : 'Abstimmung starten';
}
async function schalte(weg, text) {
  const k = [$('rTimer'), $('rNeu')]; k.forEach((x) => { x.disabled = true; });
  try {
    const s = await ZR.rufen('verwaltung', {}, zugang());
    await ZR.rufen(weg, { key: s.key, minuten: s.r.stich ? s.cfg.stichDauer : s.cfg.dauer }, zugang());
    $('rText').textContent = text; nachsehen();
  } catch (e) { $('rText').textContent = e.status === 401 ? 'Bitte zuerst in der Verwaltung anmelden.' : e.message; }
  k.forEach((x) => { x.disabled = false; }); sicher = 0; regie(); setTimeout(() => { $('rText').textContent = ''; }, 4000);
}
$('rTimer').onclick = () => schalte('restzeit', 'Der Timer läuft wieder von vorn. Die Stimmen bleiben.');
$('rNeu').onclick = () => {
  if (['laeuft', 'pause'].includes(p.r.phase) && Date.now() > sicher) { sicher = Date.now() + 5000; $('rNeu').textContent = 'Wirklich? Noch einmal klicken'; return; }
  schalte('neueRunde', 'Die neue Abstimmung läuft.');
};
$('vollbild').onclick = voll; addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') { e.preventDefault(); voll(); } });
function klang(f, ab, dauer, laut, art) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + ab; o.type = art || 'sawtooth'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dauer); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dauer + 0.05); }
function rausch(ab, dauer, laut, von, bis) { const n = Math.floor(ac.sampleRate * dauer), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const q = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + ab; q.buffer = b; f.type = 'bandpass'; f.frequency.setValueAtTime(von, t); f.frequency.exponentialRampToValueAtTime(bis, t + dauer); g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.001, t + dauer); q.connect(f).connect(g).connect(ac.destination); q.start(t); }
function ton(art) {
  if (!ac || !p || !p.cfg.sound) return;
  if (art === 'tick') { klang(880, 0, 0.18, 0.25, 'square'); klang(440, 0, 0.3, 0.2, 'triangle'); }
  else if (art === 'rauschen') { rausch(0, 1.1, 0.5, 200, 6000); klang(110, 0.2, 1.4, 0.25); klang(165, 0.2, 1.4, 0.18); }
  else if (art === 'trommel') for (let i = 0; i < 74; i++) rausch(i * 0.064, 0.07, 0.12 + i * 0.004, 260, 160);
  else { [[523, 0], [659, 0.14], [784, 0.28], [1047, 0.42], [784, 0.7], [1047, 0.84]].forEach(([f, a], i) => { const d = i === 5 ? 1.8 : 0.3; klang(f, a, d, 0.16); klang(f / 2, a, d, 0.13, 'square'); klang(f * 1.26, a, d, 0.08); }); rausch(0.84, 1.8, 0.35, 5000, 1500); }
}
document.querySelector('.pegel').append(...Array.from({ length: 48 }, (_, i) => { const b = el('i'); b.style.cssText = '--c:' + (i < 16 ? '#ff2d95' : i < 32 ? '#9d4dff' : '#1fa8ff') + ';--p:' + (0.35 + Math.abs(Math.sin(i * 1.7)) * 0.65).toFixed(2) + ';animation-duration:' + (0.32 + (i * 37 % 40) / 100) + 's;animation-delay:-' + (i * 53 % 90) / 100 + 's'; return b; }));
