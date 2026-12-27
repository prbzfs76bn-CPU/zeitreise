'use strict';
const app = document.getElementById('app'), fenster = document.getElementById('fenster'), box = document.getElementById('meldung'), W = ZR.WAHL;
let s = null, ansicht = 'steuern', nr = 0, geladen = 0;
const GAST = new URL('../', location.href).href, LEINWAND = new URL('../leinwand/', location.href).href;
const zugang = { lesen() { try { return localStorage.getItem('zr-token') || zugang.t || ''; } catch { return zugang.t || ''; } }, setzen(t) { zugang.t = t; try { if (t) localStorage.setItem('zr-token', t); else localStorage.removeItem('zr-token'); } catch { /* privat */ } } };
async function einloggen(name, passwort) {
  let d; try { d = await (await fetch(window.ANMELDE_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ methode: 'POST', weg: 'anmelden', daten: { name, passwort } }) })).json(); } catch { throw new Error('Keine Verbindung. Bitte noch einmal versuchen.'); }
  if (d.status !== 200) throw new Error(d.fehler); zugang.setzen(d.daten.token);
}

// ---------- Hilfen ----------
function el(art, attr, ...kinder) {
  const e = document.createElement(art);
  for (const [k, v] of Object.entries(attr || {})) {
    if (v === false || v === null || v === undefined) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'value' || k === 'checked') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kinder.flat(3).filter((x) => x !== null && x !== undefined && x !== false && x !== '')); return e;
}
let mt; function meldung(t, lang) { (fenster.open ? fenster : document.body).append(box); box.textContent = t; box.className = 'an'; clearTimeout(mt); mt = setTimeout(() => { box.className = ''; }, lang ? 6000 : 2400); }
async function api(weg, daten) {
  try { const d = await ZR.rufen(weg, daten, zugang.lesen()); if (d.stand) { nr++; s = d.stand; geladen = Date.now(); } return d; }
  catch (e) { if (e.status === 401) { zugang.setzen(''); zu(); anmelden(); } throw e; }
}
async function tun(knopf, fn, ok) { if (knopf && knopf.disabled) return; if (knopf) knopf.disabled = true; try { await fn(); if (ok) meldung(ok); } catch (e) { meldung(e.message, true); } finally { if (knopf) knopf.disabled = false; } }
const mach = (weg, daten, ok) => (e) => tun(e && e.currentTarget, async () => { await api(weg, { ...daten, key: s.key }); zeichnen(); }, ok);
function auf(...i) { document.body.append(box); fenster.replaceChildren(...i.flat().filter(Boolean)); if (!fenster.open) fenster.showModal(); fenster.scrollTop = 0; }
function zu() { document.body.append(box); if (fenster.open) fenster.close(); }
const setz = (ziel, ...k) => ziel.replaceChildren(...k.flat().filter(Boolean));
const b = (text, klasse, fn, attr) => el('button', { type: 'button', class: 'b ' + (klasse || ''), onclick: fn, ...attr }, text);
function form(senden, ...k) { const f = el('form', { novalidate: true }, ...k); f.onsubmit = (e) => { e.preventDefault(); const x = f.querySelector('[type=submit]'); tun(x, () => senden(f)); }; return f; }
const feld = (titel, name, attr) => el('label', {}, titel, el('input', { name, autocomplete: 'off', ...attr }));
const ok = (t, k) => el('button', { type: 'submit', class: 'b ' + (k || 'weiss') }, t);
const schliessen = (t) => b(t || 'Abbrechen', '', zu);
function fragen(titel, text, knopf, fn, meld) { auf(el('h2', {}, titel), el('p', {}, text), el('div', { class: 'knoepfe' }, b(knopf, 'rot haupt', (e) => tun(e.currentTarget, async () => { await fn(); zu(); zeichnen(); }, meld)), schliessen())); }
const zahl = (t) => Number(String(t).trim().replace(',', '.')), komma = (n) => String(n).replace('.', ',');
const datumZeit = (t) => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }), uhrzeit = (t) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const tag = (d) => (d ? d.split('-').reverse().join('.') : '');
const summe = (v) => W.reduce((a, w) => a + v[w], 0);

// ---------- Anmeldung: gleiche Zugangsdaten wie die Knobel-App ----------
function anmelden() {
  s = null;
  app.replaceChildren(el('div', { class: 'login' }, el('img', { src: '../bild/zeitreise.webp', alt: 'ZEITREISE' }), el('div', { class: 'karte' }, el('h2', {}, 'Verwaltung'), 
    form(async (f) => { await einloggen(f.benutzer.value, f.passwort.value); await start(); },
      feld('Benutzername', 'benutzer', { autocomplete: 'username', autocapitalize: 'none' }), feld('Passwort', 'passwort', { type: 'password', autocomplete: 'current-password' }), ok('Anmelden', 'weiss voll')))));
}
async function start() {
  if (!zugang.lesen()) { anmelden(); return; }
  try { s = await api('verwaltung'); geladen = Date.now(); rahmen(); zeichnen(); } catch (e) { if (e.status !== 401) app.replaceChildren(el('div', { class: 'login' }, el('div', { class: 'karte' }, el('h2', {}, 'Keine Verbindung'), el('p', {}, e.message), b('Erneut versuchen', 'weiss voll', start)))); }
}
// Stand alle paar Sekunden holen; Serveruhr nebenbei abgleichen
setInterval(async () => {
  if (!s || document.hidden) return;
  const n = nr; try { const d = await ZR.rufen('verwaltung', {}, zugang.lesen()); if (n !== nr) return; const neu = JSON.stringify(d) !== JSON.stringify(s); s = d; geladen = Date.now(); if (neu) zeichnen(true); } catch (e) { if (e.status === 401) anmelden(); }
}, 3500);
const uhrAbgleich = () => { ZR.rufen('stand').catch(() => {}); }; uhrAbgleich(); setInterval(uhrAbgleich, 300000);
setInterval(() => { if (!s) return; const u = document.getElementById('restuhr'); if (u) u.textContent = restText(); const v = document.getElementById('netz'); if (v) v.hidden = Date.now() - geladen < 25000; }, 500);

// ---------- Rahmen ----------
let inhalt;
function rahmen() {
  inhalt = el('main');
  app.replaceChildren(el('div', { class: 'kopf' }, el('div', {}, el('img', { class: 'l', src: '../bild/logo-zeitreise.png', alt: '' }), el('div', { class: 't' }, el('img', { class: 'z', src: '../bild/zeitreise.webp', alt: 'ZEITREISE' }), el('p', { id: 'vname' })))), el('nav', { id: 'nav' }), inhalt);
}
const REITER = [['steuern', 'Steuern'], ['gewinne', 'Gewinne'], ['mehr', 'Einstellungen']];
function zeichnen(still) {
  if (!s) return; if (!inhalt || !inhalt.isConnected) rahmen();
  // Beim automatischen Auffrischen keine Eingabe unterbrechen
  if (still && (fenster.open || (document.activeElement && inhalt.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox'))) { kopf(); return; }
  kopf(); ({ steuern, gewinne, mehr })[ansicht](still);
}
function kopf() {
  document.getElementById('vname').textContent = s.name;
  document.getElementById('nav').replaceChildren(...REITER.map(([id, t]) => el('button', { type: 'button', class: ansicht === id ? 'an' : '', onclick: () => { ansicht = id; scrollTo(0, 0); zeichnen(); } }, t)));
}

// ---------- Steuern ----------
const PHASE = { bereit: 'Bereit zum Start', laeuft: 'Abstimmung läuft', pause: 'Pausiert', gleichstand: 'Gleichstand', sieg: 'Siegeranzeige', ende: 'Runde beendet' };
function restText() { const r = s.r; return r.phase === 'laeuft' ? ZR.zeit(r.ende - ZR.jetzt()) : r.phase === 'pause' ? ZR.zeit(r.rest) : r.phase === 'sieg' ? ZR.zeit(r.siegBis - ZR.jetzt()) : ''; }
function balken(v, wer) { const p = ZR.prozente(v, wer); return W.map((w) => el('div', { class: 'bal j' + w }, el('span', {}, ZR.NAME[w]), el('i', { style: '--b:' + p[w] + '%' }), el('b', {}, p[w] + ' % · ' + v[w]))); }
function taste(t, klasse, fn, aus) { return el('button', { type: 'button', class: klasse, disabled: !!aus, onclick: fn }, t); }
function steuern() {
  if (s.cfg.rundenlos === undefined) s.cfg.rundenlos = true;
  const r = s.r, ph = r.phase, lauf = ph === 'laeuft', an = lauf || ph === 'pause', c = s.cfg, da = c.gewinnspiel ? s.preise.filter((p) => p.aktiv && p.weg < p.anzahl) : [];
  const titel = ph === 'sieg' && r.sieger ? ZR.NAME[r.sieger] + ' gewinnen!' : ph === 'gleichstand' ? 'Gleichstand!' : ph === 'pause' ? 'Pause' : lauf ? (r.stich ? 'Stichwahl läuft' : 'Runde ' + r.nr + ' läuft') : ph === 'sieg' ? 'Keine Stimmen' : ph === 'ende' ? 'Runde ' + r.nr + ' ist vorbei' : 'Noch nicht gestartet';
  setz(inhalt,
    el('div', { id: 'netz', class: 'karte achtung', hidden: true }, 'Keine Verbindung – die Anzeige hier ist nicht aktuell.'),
    s.shows.some((x) => x.ab <= ZR.jetzt() + 600) && el('div', { class: 'karte achtung' }, el('h2', {}, 'Gewinner wird gezeigt'), b('Gewinnanzeige beenden', 'gold voll', mach('showEnde', {}, 'Zurück zur Abstimmung'))),
    el('div', { class: 'breitbild' }, el('div', { class: 'sp' }, el('div', { class: 'karte haupt' }, el('div', { class: 'stand' }, el('strong', {}, titel), el('span', { class: 'uhr', id: 'restuhr' }, restText())), balken(r.v, r.stich),
      ph === 'gleichstand' ? el('div', { class: 'tasten' }, r.gleich.map((w) => taste(ZR.NAME[w] + ' gewinnen', { 80: 'pi', 90: 'li', '00': 'bl' }[w], mach('entscheiden', { wahl: w }))), taste('Stichwahl', 'gold', mach('stichwahl', {}, 'Die Stichwahl läuft')))
        : el('div', { class: 'tasten' },
          !an && taste('Abstimmung starten', 'gr breit', mach('starten', {}, 'Die Abstimmung läuft')),
          ph === 'pause' && taste('Weiter geht’s', 'gr breit', mach('fortsetzen', {}, 'Es geht weiter')),
          an && taste('Beenden und Sieger zeigen', 'pi', () => fragen('Abstimmung jetzt beenden?', 'Der Sieger erscheint sofort auf der Leinwand.' + (c.auto ? ' Danach startet von allein die nächste Runde.' : ''), 'Ja, Sieger zeigen', () => api('beenden', { key: s.key }))),
          (an || (ph === 'sieg' && c.auto)) && taste(an ? 'Nur beenden' : 'Keine neue Runde starten', an ? 'or' : 'or breit klein', () => fragen(an ? 'Nur beenden?' : 'Keine neue Runde?', an ? 'Die Abstimmung ist sofort vorbei. Es gibt keine Siegeranzeige und keine neue Runde, bis du wieder startest.' : 'Es geht erst weiter, wenn du wieder startest.', an ? 'Ja, nur beenden' : 'Ja, stoppen', () => api('stoppen', { key: s.key }), 'Beendet')),
          an && taste('Timer zurücksetzen', ph === 'pause' ? 'breit klein' : '', mach('restzeit', { minuten: r.stich ? c.stichDauer : c.dauer }, 'Der Timer läuft wieder von vorn')),
          lauf && taste('Pause', '', mach('pausieren', {}, 'Pausiert')))),
    el('div', { class: 'tasten', style: 'margin-bottom:14px' }, el('a', { class: 'bl', href: LEINWAND, target: '_blank', rel: 'noopener' }, 'Leinwand öffnen'), el('button', { type: 'button', class: 'li', onclick: qr }, 'QR-Code'),
      taste(el('span', {}, c.endspurt ? 'Endspurt ist an' : 'Endspurt ist aus', el('small', {}, spurtText(c))), 'breit klein spurt' + (c.endspurt ? ' gr' : ''), mach('einstellungen', { cfg: { endspurt: !c.endspurt } }, c.endspurt ? 'Endspurt aus' : 'Endspurt an')), el('div', { class: 'wahl2 ganz2' }, SPURTART.map(([k, t]) => el('button', { type: 'button', class: (c.spurtArt || 'abstimmung') === k ? 'an' : '', onclick: mach('einstellungen', { cfg: { spurtArt: k } }, 'Sprüche für: ' + t) }, t))),
      b('Endspurt einstellen: Zeit und Sprüche', 'voll ganz', spurtFenster))), el('div', { class: 'sp' },
    el('div', { class: 'karte' }, el('h2', {}, 'Gewinn verlosen'), da.length ? el('div', { class: 'wahl2 losart' }, [['zufall', 'Zufall'], ['nummer', 'Nummer eingeben']].map(([k, t]) => el('button', { type: 'button', class: losart === k ? 'an' : '', 'aria-pressed': String(losart === k), onclick: () => { losart = k; try { localStorage.setItem('zr-losart', k); } catch { /* gilt dann bis zum Neuladen */ } zeichnen(); } }, t))) : null,
      c.gewinnspiel && el('p', { class: 'hell', style: 'margin-bottom:10px' }, da.length ? (losart === 'nummer' ? 'Gewinn antippen, dann gibst du die Gewinnernummer ein.' : 'Gewinn antippen – der Zufall bestimmt sofort den Gewinner.') : s.preise.length ? 'Alle Gewinne sind weg.' : 'Trag deine Gewinne ein. Dann musst du sie hier nur noch antippen.'),
      el('div', { class: 'tasten losen' }, da.map((p) => el('button', { type: 'button', class: 'gold', onclick: (e) => losen(e.currentTarget, p) }, el('span', {}, p.name, el('small', {}, 'noch ' + (p.anzahl - p.weg)))))),
      el('div', { class: 'knoepfe' }, b('Gewinn hinzufügen', '', () => preisFenster()), b('Gewinner eintragen', '', eintragen)),
      c.gewinnspiel && el('div', { class: 'rundenlos' }, sch('Am Ende jeder Runde eine Person auslosen', 'rundenlos'), c.rundenlos && el('p', { class: 'hell' }, s.losPreis ? 'Nächster Gewinn: ' + s.losPreis : 'Dafür fehlt noch ein Gewinn. Bitte oben hinzufügen.'), c.rundenlos && s.losHinweis && el('p', { class: 'hell warn' }, s.losHinweis))),
    el('div', { class: 'karte' }, el('h2', {}, 'Welche Musik läuft gerade?'),
      el('div', { class: 'wahl2', style: 'margin:0' }, el('button', { type: 'button', style: 'flex-basis:100%', class: s.musik ? '' : 'an', onclick: mach('musik', { wahl: '' }, 'Der Sieger der Abstimmung bestimmt') }, 'Der Sieger der Abstimmung' + (!s.musik && s.laeuft ? ' (' + ZR.NAME[s.laeuft] + ')' : '')), W.map((w) => el('button', { type: 'button', style: 'min-width:80px', class: s.musik === w ? 'an' : '', onclick: mach('musik', { wahl: w }, 'Die Leinwand zeigt jetzt: ' + ZR.NAME[w]) }, ZR.NAME[w])))),
    el('div', { class: 'tasten', style: 'margin-bottom:14px' }, taste('Alles auf Null', 'ro breit klein', () => fragen('Alles auf Null setzen?', 'Alle Stimmen, Teilnehmer und Gewinner werden gelöscht. Deine eingetragenen Gewinne und Einstellungen bleiben.', 'Ja, alles auf Null', () => api('allesZuruecksetzen', { key: s.key }), 'Alles steht auf Null'))))));
}
function qr() {
  auf(el('h2', {}, 'QR-Code für die Gäste'), el('img', { class: 'qrgross', src: '../bild/qr.svg?v=2', alt: 'QR-Code' }), el('p', { style: 'text-align:center;overflow-wrap:anywhere' }, GAST), el('p', { class: 'hell' }, 'Dieser Code bleibt immer gleich – du kannst ihn schon drucken.'),
    el('div', { class: 'knoepfe' }, el('a', { class: 'b weiss', href: '../druck/QR-Code-Zeitreise.png', download: true }, 'Als Bild'), el('a', { class: 'b weiss', href: '../druck/QR-Code-Zeitreise.pdf', target: '_blank' }, 'Als PDF'), schliessen('Schließen')));
}
// Zufall: Antippen verlost sofort (nur wenn schon eine Verlosung läuft, wird nachgefragt). Nummer: erst eingeben, dann läuft dieselbe Show
let losart = 'zufall'; try { if (localStorage.getItem('zr-losart') === 'nummer') losart = 'nummer'; } catch { /* Zufall */ }
function losen(knopf, p) {
  if (losart === 'nummer') {
    auf(el('h2', {}, p.name), form(async (f) => {
      const nr = f.nr.value.trim(); if (!nr) throw new Error('Bitte die Gewinnernummer eingeben.');
      const d = await api('gewinnerEintragen', { nr, name: '', preis: p.id, key: s.key }).catch((e) => { e.message = e.message.split(' Du kannst auch')[0]; throw e; }); zu(); zeichnen(); meldung('Die Show läuft! Gewinner: Nr. ' + ZR.nummer(d.gewinner.nr) + (d.gewinner.name ? ' – ' + d.gewinner.name : ''), true);
    }, feld('Gewinnernummer', 'nr', { inputmode: 'numeric', maxlength: 6, class: 'grosszahl' }), el('p', { class: 'hell', style: 'margin-top:8px' }, (s.teiln ? 'Vergeben ' + (s.teiln === 1 ? 'ist bisher Nummer 1.' : 'sind bisher die Nummern 1 bis ' + s.teiln + '.') : 'Es hat noch niemand abgestimmt, deshalb gibt es noch keine Nummern.') + (s.shows.length ? ' Gerade läuft noch eine Verlosung, diese kommt gleich danach.' : '')), el('div', { class: 'knoepfe' }, ok('Verlosung starten', 'gold'), schliessen())));
    return;
  }
  const los = async () => { const d = await api('auslosen', { preis: p.id, kreis: s.cfg.kreis, key: s.key }); zu(); zeichnen(); meldung('Die Show läuft! Gewinner: Nr. ' + ZR.nummer(d.gewinner.nr) + (d.gewinner.name ? ' – ' + d.gewinner.name : ''), true); };
  if (!s.shows.length) { tun(knopf, los); return; }
  auf(el('h2', {}, 'Es läuft gerade schon eine Verlosung'), el('p', {}, '„' + p.name + '“ gleich danach verlosen?'), el('div', { class: 'knoepfe' }, b('Ja, danach verlosen', 'gold', (e) => tun(e.currentTarget, los)), schliessen()));
}
// Endspurt: Anfang, Ende und eigene Sprüche
const dauerText = (sek) => (sek % 60 === 0 && sek ? sek / 60 + (sek === 60 ? ' Minute' : ' Minuten') : sek > 60 ? komma(Math.round(sek / 6) / 10) + ' Minuten' : sek + ' Sekunden');
const spurtText = (c) => 'Läuft ab ' + dauerText(Math.round((c.spurtAb || 3) * 60)) + ' vor Schluss' + (c.spurtBis ? ' bis ' + dauerText(c.spurtBis) + ' vorher' : '');
const SPURTART = [['abstimmung', 'Abstimmung'], ['gewinne', 'Gewinne'], ['beides', 'Beides']];
function spurtFenster() {
  const c = s.cfg, fertige = el('input', { type: 'checkbox', checked: c.spurtFertig !== false }), wahl = el('div', { class: 'wahl2' }), hinweis = el('p', { class: 'hell' }); let art = c.spurtArt || 'abstimmung';
  // je eine Liste mit eigenen Sprüchen für Abstimmung und Gewinne
  const sammlung = (titel, start, bsp) => {
    const liste = el('div'), zeile = (t) => { const z = el('div', { class: 'spruch' }, el('input', { type: 'text', maxlength: 70, value: t || '', placeholder: 'z. B. ' + bsp, 'aria-label': titel, enterkeyhint: 'done' }), b('Weg', 'rot', () => { z.remove(); if (!liste.children.length) zeile(); })); liste.append(z); return z; };
    (start && start.length ? start : ['']).forEach(zeile);
    return { box: el('div', {}, el('h3', {}, titel), liste, b('Noch ein Spruch', '', () => { if (liste.children.length >= 20) { meldung('Mehr als 20 Sprüche gehen nicht.'); return; } zeile().querySelector('input').focus(); })), werte: () => [...liste.querySelectorAll('input')].map((x) => x.value.trim()).filter(Boolean) };
  };
  const A = sammlung('Eigene Sprüche für die Abstimmung', c.sprueche, 'Der DJ wartet auf dich!'), G = sammlung('Eigene Sprüche für die Gewinne', c.spruecheG, 'Viel Glück, Nettelstedt!');
  const zeig = () => {
    wahl.replaceChildren(...SPURTART.map(([k, t]) => el('button', { type: 'button', class: k === art ? 'an' : '', onclick: () => { art = k; zeig(); } }, t))); A.box.hidden = art === 'gewinne'; G.box.hidden = art === 'abstimmung';
    hinweis.textContent = { abstimmung: 'Die Sprüche rufen zum Abstimmen auf.', gewinne: 'Die Sprüche werben für deine eingetragenen Gewinne.', beides: 'Sprüche für die Abstimmung und für die Gewinne im Wechsel.' }[art] + (art === 'abstimmung' || s.preise.some((p) => p.aktiv && p.weg < p.anzahl) ? '' : ' Gerade ist noch kein Gewinn eingetragen.');
  }; zeig();
  auf(el('h2', {}, 'Endspurt einstellen'), form(async (f) => {
    await api('einstellungen', { cfg: { spurtAb: zahl(f.ab.value), spurtBis: zahl(f.bis.value || 0), spurtDauer: zahl(f.dauer.value), spurtPause: zahl(f.pause.value || 0), spurtFertig: fertige.checked, spurtArt: art, sprueche: A.werte(), spruecheG: G.werte() }, key: s.key }); zu(); zeichnen(); meldung('Gespeichert');
  }, wahl, hinweis, el('div', { class: 'vier' }, feld('Beginnt: Minuten vor Schluss', 'ab', { inputmode: 'decimal', value: komma(c.spurtAb || 3) }), feld('Hört auf: Sekunden vor Schluss', 'bis', { inputmode: 'numeric', value: c.spurtBis || 0 }),
    feld('Ein Spruch bleibt stehen: Sekunden', 'dauer', { inputmode: 'numeric', value: c.spurtDauer || 6 }), feld('Abstand bis zum nächsten: Sekunden', 'pause', { inputmode: 'numeric', value: c.spurtPause === undefined ? 4 : c.spurtPause })),
  A.box, G.box, el('label', { class: 'schalter', style: 'margin-top:10px' }, 'Die fertigen Sprüche auch zeigen', fertige), el('div', { class: 'knoepfe' }, ok('Speichern', 'gold'), schliessen())));
}

// Gewinner selbst bestimmen
function eintragen() {
  const l = s.preise.filter((p) => p.weg < p.anzahl), box = el('div', { class: 'wahl2' }), frei = feld('Was gibt es?', 'text', { maxlength: 60, placeholder: 'z. B. Getränkegutschein' }); let wahl = l.length ? l[0].id : 0;
  const zeig = () => { box.replaceChildren(...[...l.map((p) => [p.id, p.name + ' (noch ' + (p.anzahl - p.weg) + ')']), [0, 'Etwas anderes']].map(([id, t]) => el('button', { type: 'button', class: id === wahl ? 'an' : '', onclick: () => { wahl = id; zeig(); } }, t))); box.hidden = !l.length; frei.hidden = !!wahl; }; zeig();
  auf(el('h2', {}, 'Gewinner eintragen'), form(async (f) => { const d = await api('gewinnerEintragen', { nr: f.nr.value.trim(), name: f.gname.value, preis: wahl, text: f.text.value, key: s.key }); zu(); zeichnen(); meldung('Läuft jetzt auf der Leinwand: ' + (d.gewinner.name || 'Nr. ' + ZR.nummer(d.gewinner.nr)), true); },
    el('p', { class: 'hell' }, 'Nummer oder Name reicht. Mit Nummer bekommt der Gast den Gewinn auch aufs Handy.'),
    el('div', { class: 'reihe', style: 'margin-bottom:12px' }, feld('Teilnehmernummer', 'nr', { inputmode: 'numeric', maxlength: 6 }), feld('Name', 'gname', { maxlength: 30 })), el('h3', {}, 'Gewinn'), box, frei,
    el('div', { class: 'knoepfe' }, ok('Auf der Leinwand zeigen', 'gold'), schliessen())));
}

// ---------- Gewinne ----------
let suche = '';
function gewinne() {
  const offen = s.preise.reduce((a, p) => a + (p.aktiv ? p.anzahl - p.weg : 0), 0), liste = el('div');
  const zeig = () => { const q = suche.trim().toUpperCase(), l = [...s.gew].reverse().filter((g) => !q || g.code.includes(q) || (g.nr && ZR.nummer(g.nr).includes(q)) || g.name.toUpperCase().includes(q) || g.preis.toUpperCase().includes(q));
    liste.replaceChildren(...(l.length ? l.map(gewinnerZeile) : [el('p', { class: 'hell' }, s.gew.length ? 'Nichts gefunden.' : 'Noch keine Gewinner.')])); };
  setz(inhalt,
    !s.cfg.gewinnspiel && el('div', { class: 'karte achtung' }, el('p', {}, 'Das Gewinnspiel ist ausgeschaltet.'), b('Einschalten', 'gold', mach('einstellungen', { cfg: { gewinnspiel: true } }, 'Gewinnspiel an'))),
    el('div', { class: 'breitbild' }, el('div', { class: 'karte' }, el('h2', {}, 'Gewinne'), el('p', { class: 'hell' }, offen + ' noch zu gewinnen'), s.preise.map(preisZeile), el('div', { style: 'margin-top:12px' }, b('Gewinn hinzufügen', 'gold voll', () => preisFenster()))),
    el('div', { class: 'karte' }, el('h2', {}, 'Gewinnerliste'), s.gew.length > 3 && el('input', { type: 'search', placeholder: 'Code, Nummer oder Name suchen', 'aria-label': 'Gewinner suchen', value: suche, oninput: (e) => { suche = e.target.value; zeig(); } }), liste)));
  zeig();
}
function preisZeile(p) {
  const bild = p.foto && el('img', { alt: '', hidden: true }); if (bild) ZR.foto(p.foto).then((d) => { if (d) { bild.src = d; bild.hidden = false; } });
  const auto = p.art === 'auto', st = p.schwellen.map((n) => { const e = s.erledigt[p.id + '@' + n]; return n + (e === 'gewonnen' ? ' ✓' : e === 'verpasst' ? ' (schon vorbei)' : ''); }).join(', ');
  return el('div', { class: 'zeile' }, bild, el('div', { class: 'm' }, el('strong', {}, p.name), ' ', !p.aktiv ? el('span', { class: 'marke' }, 'aus') : p.weg >= p.anzahl ? el('span', { class: 'marke' }, 'alle weg') : '', el('div', { class: 'hell' }, (p.anzahl - p.weg) + ' von ' + p.anzahl + ' übrig'), el('div', { class: 'hell' }, auto ? (p.variante === 'direkt' ? 'Direktgewinn' : 'Verlosung') + ' bei Stimme ' + st : 'Von Hand auslosen')),
    b('Bearbeiten', '', () => preisFenster(p)), b(p.aktiv ? 'Ausschalten' : 'Einschalten', '', mach('preisSpeichern', { preis: { ...p, foto: undefined, aktiv: !p.aktiv } })));
}
function gewinnerZeile(g) {
  const warte = g.auf > ZR.jetzt();
  return el('div', { class: 'zeile' }, el('div', {}, el('strong', {}, (g.nr ? 'Nr. ' + ZR.nummer(g.nr) : '') + (g.nr && g.name ? ' – ' : '') + g.name), el('div', {}, g.preis), el('div', { class: 'hell' }, datumZeit(g.zeit) + ' · ' + { manuell: 'von Hand', auto: 'bei Stimme ' + g.schwelle, direkt: 'Direktgewinn Stimme ' + g.schwelle, runde: 'automatisch am Rundenende', eingetragen: 'von Hand eingetragen' }[g.weg]), el('span', { class: 'code' }, g.code), ' ', g.abgeholt ? el('span', { class: 'marke g' }, 'abgeholt ' + uhrzeit(g.abgeholt)) : el('span', { class: 'marke o' }, warte ? 'läuft gerade' : 'noch nicht abgeholt')),
    b(g.abgeholt ? 'Doch nicht abgeholt' : 'Abgeholt', g.abgeholt ? '' : 'gruen', mach('abgeholt', { id: g.id, ja: !g.abgeholt })), b('Mehr', '', () => auf(el('h2', {}, 'Gewinner ' + (g.nr ? 'Nr. ' + ZR.nummer(g.nr) : g.name)), el('div', { class: 'knoepfe' }, b('Noch einmal auf der Leinwand zeigen', '', (e) => tun(e.currentTarget, async () => { await api('showNochmal', { id: g.id, key: s.key }); zu(); zeichnen(); }, 'Läuft gleich')), b('Aus der Liste löschen', 'rot', () => fragen('Gewinner löschen?', 'Der Gewinn kommt zurück in den Vorrat und verschwindet vom Handy des Gewinners.', 'Ja, löschen', () => api('gewinnerLoeschen', { id: g.id, key: s.key }), 'Gelöscht')), schliessen('Schließen')))));
}
async function verkleinern(datei) {
  const url = URL.createObjectURL(datei), i = new Image(); try { i.src = url; await i.decode(); } catch { throw new Error('Bitte ein Foto als JPG oder PNG wählen.'); } finally { URL.revokeObjectURL(url); }
  const f = Math.min(1, 900 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * f); c.height = Math.round(i.naturalHeight * f); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
  for (let q = 0.85; ; q -= 0.12) { const d = c.toDataURL('image/jpeg', q); if (d.length < 280000 || q < 0.3) return d; }
}
function preisFenster(p) {
  let nochEiner = false;
  const w = p ? { ...p } : { name: '', text: '', anzahl: 1, art: 'manuell', variante: 'zufall', schwellen: [], aktiv: true }; let foto; // undefined = unverändert
  const vorschau = el('img', { alt: '', hidden: true, style: 'max-height:150px;max-width:100%;border-radius:12px;display:block;margin-bottom:8px' }); if (w.foto) ZR.foto(w.foto).then((d) => { if (d && foto === undefined) { vorschau.src = d; vorschau.hidden = false; } });
  const datei = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: (e) => { const x = e.target.files[0]; if (x) tun(null, async () => { foto = await verkleinern(x); vorschau.src = foto; vorschau.hidden = false; }); } });
  const artBox = el('div'), autoBox = el('div'), varBox = el('div', { class: 'wahl2' }), wahl = (ziel, l, k) => ziel.replaceChildren(...l.map(([v, t]) => el('button', { type: 'button', class: w[k] === v ? 'an' : '', onclick: () => { w[k] = v; zeig(); } }, t)));
  const sch = el('input', { name: 'sch', inputmode: 'text', placeholder: 'z. B. 50, 100, 150', value: w.schwellen.join(', ') });
  artBox.className = 'wahl2';
  autoBox.append(varBox, el('p', { class: 'hell', id: 'varT' }), el('label', {}, 'Bei welcher Stimmenzahl? (mehrere mit Komma)', sch), el('p', { class: 'hell' }, 'Gezählt werden ' + (s.cfg.zaehlung === 'runde' ? 'die Stimmen der laufenden Runde' : 'alle Stimmen des Abends') + '. Gerade: ' + (s.cfg.zaehlung === 'runde' ? s.r.teilnehmer : s.ges) + '.'));
  const zeig = () => { wahl(artBox, [['manuell', 'Von Hand auslosen'], ['auto', 'Automatisch']], 'art'); wahl(varBox, [['zufall', 'Zufallsauslosung'], ['direkt', 'Direktgewinn']], 'variante'); autoBox.hidden = w.art !== 'auto'; autoBox.querySelector('#varT').textContent = w.variante === 'direkt' ? 'Wer genau diese Stimme abgibt, gewinnt.' : 'Ist die Stimmenzahl erreicht, wird ein Teilnehmer ausgelost.'; };
  auf(el('h2', {}, p ? 'Gewinn bearbeiten' : 'Neuer Gewinn'), form(async (f) => {
    const l = sch.value.split(/[^0-9]+/).filter(Boolean).map(Number), anz = zahl(f.anzahl.value); if (w.art === 'auto' && l.length > anz) throw new Error('Du hast ' + l.length + ' Stimmenzahlen, aber nur ' + anz + ' Stück. Bitte die Anzahl erhöhen.');
    await api('preisSpeichern', { preis: { id: w.id, name: f.pname.value, text: f.text.value, anzahl: anz, art: w.art, variante: w.variante, schwellen: l, aktiv: w.aktiv, foto }, key: s.key }); zu(); zeichnen(); meldung('Gespeichert'); if (nochEiner) preisFenster();
  }, feld('Bezeichnung', 'pname', { value: w.name, maxlength: 60, placeholder: 'z. B. Getränkegutschein' }), feld('Beschreibung (freiwillig)', 'text', { value: w.text, maxlength: 140 }), feld('Wie viele gibt es davon?', 'anzahl', { value: w.anzahl, inputmode: 'numeric' }),
  el('h3', {}, 'Foto (freiwillig)'), vorschau, datei, el('div', { class: 'wahl2' }, el('button', { type: 'button', onclick: () => datei.click() }, 'Foto wählen'), el('button', { type: 'button', onclick: () => { foto = ''; vorschau.hidden = true; } }, 'Ohne Foto')), el('h3', {}, 'Auslosung'), artBox, autoBox,
  el('div', { class: 'knoepfe' }, el('button', { type: 'submit', class: 'b gold', onclick: () => { nochEiner = false; } }, 'Speichern'), !p && b('Speichern und nächster', 'weiss', (e) => { nochEiner = true; e.currentTarget.form.requestSubmit(); }), schliessen()), p && el('div', { class: 'knoepfe' }, b('Gewinn entfernen', 'rot', () => fragen('„' + p.name + '“ entfernen?', 'Bereits ausgeloste Gewinner bleiben in der Gewinnerliste.', 'Ja, entfernen', () => api('preisLoeschen', { id: p.id, key: s.key }), 'Entfernt')))));
  zeig();
}

// ---------- Runden und Teilnehmer ----------
let tn = null;
function rundenTabelle(h) {
  if (!h.length) return el('p', { class: 'hell' }, 'Noch keine Runde beendet.');
  return el('div', { class: 'tab' }, el('table', {}, el('tr', {}, el('th', {}, 'Runde'), el('th', {}, 'Ende'), W.map((w) => el('th', { class: 'r' }, ZR.NAME[w])), el('th', {}, 'Sieger')), [...h].reverse().map((x) => { const p = ZR.prozente(x.v); return el('tr', {}, el('td', {}, x.nr + (x.stich ? ' Stichwahl' : '')), el('td', {}, uhrzeit(x.ende)), W.map((w) => el('td', { class: 'r' }, p[w] + ' % (' + x.v[w] + ')')), el('td', {}, el('strong', {}, x.sieger ? ZR.NAME[x.sieger] : 'Gleichstand'))); })));
}
function teilnehmer(ziel, still) {
  const zeig = () => { if (!tn || tn.key !== s.key) { ziel.replaceChildren(b('Teilnehmer anzeigen', '', (e) => tun(e.currentTarget, lade))); return; }
    const l = el('div'), male = (q) => { const f = tn.liste.filter((t) => !q || ZR.nummer(t.nr).includes(q) || t.name.toLowerCase().includes(q.toLowerCase())); l.replaceChildren(...f.slice(0, 60).map(zeile)); if (f.length > 60) l.append(el('p', { class: 'hell' }, 'Und ' + (f.length - 60) + ' weitere – bitte suchen.')); if (!f.length) l.append(el('p', { class: 'hell' }, 'Niemand gefunden.')); };
    ziel.replaceChildren(el('input', { type: 'search', placeholder: 'Nummer oder Name suchen', 'aria-label': 'Teilnehmer suchen', oninput: (e) => male(e.target.value.trim()) }), l, el('div', { style: 'margin-top:10px' }, b('Liste aktualisieren', '', (e) => tun(e.currentTarget, lade)))); male(''); };
  const lade = async () => { const d = await api('teilnehmer'); tn = { key: s.key, liste: d.liste }; const z = document.getElementById('tn'); if (z) teilnehmer(z); };
  const zeile = (t) => { const zuG = s.gesperrt.includes(t.nr); return el('div', { class: 'zeile' }, el('div', {}, el('strong', {}, 'Nr. ' + ZR.nummer(t.nr) + (t.name ? ' – ' + t.name : '')), el('div', { class: 'hell' }, t.stimmen + (t.stimmen === 1 ? ' Stimme' : ' Stimmen') + ' · seit ' + uhrzeit(t.zeit))),
    b('Name', '', () => auf(el('h2', {}, 'Name von Nr. ' + ZR.nummer(t.nr)), form(async (f) => { await api('teilnehmerName', { nr: t.nr, name: f.n.value, key: s.key }); t.name = f.n.value.trim(); zu(); zeichnen(); }, feld('Name (leer = löschen)', 'n', { value: t.name, maxlength: 30 }), el('div', { class: 'knoepfe' }, ok('Speichern'), schliessen())))),
    b(zuG ? 'Darf wieder gewinnen' : 'Von Verlosung ausschließen', zuG ? 'gold' : '', mach('teilnehmerSperren', { nr: t.nr, ja: !zuG }))); };
  zeig();
}

// ---------- Export ----------
function sichern(name, text, art) { const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: art })), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
const csv = (z) => '\ufeff' + z.map((r) => r.map((x) => { let t = String(x === undefined || x === null ? '' : x); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; }).join(';')).join('\r\n');
const dname = (t, n) => n.replace(/[^A-Za-z0-9ÄÖÜäöüß]+/g, '-').replace(/^-|-$/g, '') + '-' + t;
const rundenCsv = (h) => csv([['Runde', 'Start', 'Ende', 'Stimmen', ...W.flatMap((w) => [ZR.NAME[w], ZR.NAME[w] + ' %']), 'Sieger'], ...h.map((x) => { const p = ZR.prozente(x.v); return [x.nr + (x.stich ? ' Stichwahl' : ''), datumZeit(x.start), datumZeit(x.ende), x.stimmen, ...W.flatMap((w) => [x.v[w], p[w]]), x.sieger ? ZR.NAME[x.sieger] : 'Gleichstand']; })]);
const gewinnerCsv = (l) => csv([['Zeitpunkt', 'Teilnehmer-Nr.', 'Name', 'Gewinn', 'Code', 'Auslosung', 'Abgeholt'], ...l.map((g) => [datumZeit(g.zeit), g.nr || '', g.name, g.preis, g.code, { manuell: 'von Hand', auto: 'automatisch bei ' + g.schwelle, direkt: 'Direktgewinn bei ' + g.schwelle, runde: 'automatisch am Rundenende', eingetragen: 'von Hand eingetragen' }[g.weg], g.abgeholt ? datumZeit(g.abgeholt) : 'nein'])]);
function exportKnoepfe() {
  return el('div', { class: 'knoepfe', style: 'margin:0' }, b('Ergebnisse', '', () => sichern(dname('Ergebnisse.csv', s.name), rundenCsv(s.hist), 'text/csv')), b('Gewinnerliste', '', () => sichern(dname('Gewinner.csv', s.name), gewinnerCsv(s.gew), 'text/csv')),
    b('Alle Stimmen', '', (e) => tun(e.currentTarget, async () => { const d = await api('sicherung'); sichern(dname('Stimmen.csv', s.name), csv([['Zeit', 'Rundenkennung', 'Jahrzehnt', 'Teilnehmer-Nr.', 'Status'], ...d.stimmen.map((x) => [new Date(x.zeit).toLocaleString('de-DE'), x.runde, x.jahrzehnt, x.nr, x.status])]), 'text/csv'); })));
}

// ---------- Mehr: Einstellungen, Druck, Veranstaltungen ----------
const sch = (t, k) => el('label', { class: 'schalter' }, t, el('input', { type: 'checkbox', checked: s.cfg[k], onchange: (e) => { const x = e.target; tun(x, async () => { try { await api('einstellungen', { cfg: { [k]: x.checked }, key: s.key }); } catch (f) { x.checked = !x.checked; throw f; } if (k === 'rundenlos') zeichnen(); }, 'Gespeichert'); } }));
const wahlC = (k, l) => el('div', { class: 'wahl2' }, l.map(([v, t]) => el('button', { type: 'button', class: s.cfg[k] === v ? 'an' : '', onclick: mach('einstellungen', { cfg: { [k]: v } }, 'Gespeichert') }, t)));
// Logo: Ränder weg, weißer Grund; helle Logos ohne Hintergrund bekommen einen dunklen
async function logoLesen(datei) {
  const url = URL.createObjectURL(datei), i = new Image(); try { i.src = url; await i.decode(); } catch { throw new Error('„' + datei.name + '“ ist kein lesbares Bild. Bitte JPG oder PNG nehmen.'); } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
  const w0 = i.naturalWidth || 800, h0 = i.naturalHeight || 400, f = Math.min(1, 1400 / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * f)), h = Math.max(1, Math.round(h0 * f));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, eck = [d[0], d[1], d[2], d[3]]; let l = w, o = h, r = -1, u = -1, hell = 0, n = 0, frei = 0;
  for (let y = 0; y < h; y++) for (let z = 0; z < w; z++) {
    const k = (y * w + z) * 4, a = d[k + 3]; if (a < 40) frei++; else { hell += 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]; n++; }
    if (eck[3] < 40 ? a >= 40 : Math.abs(d[k] - eck[0]) + Math.abs(d[k + 1] - eck[1]) + Math.abs(d[k + 2] - eck[2]) > 36) { if (z < l) l = z; if (z > r) r = z; if (y < o) o = y; if (y > u) u = y; }
  }
  if (r < l || (eck[3] >= 40 && Math.min(eck[0], eck[1], eck[2]) < 235)) { l = 0; o = 0; r = w - 1; u = h - 1; }
  const dunkel = frei > w * h * 0.05 && n > 0 && hell / n > 205, bw = r - l + 1, bh = u - o + 1, g = Math.min(1, 1000 / bw, 420 / bh), a = document.createElement('canvas'); a.width = Math.max(1, Math.round(bw * g)); a.height = Math.max(1, Math.round(bh * g));
  const y = a.getContext('2d'); y.fillStyle = dunkel ? '#14022e' : '#fff'; y.fillRect(0, 0, a.width, a.height); y.imageSmoothingQuality = 'high'; y.drawImage(c, l, o, bw, bh, 0, 0, a.width, a.height);
  let q = 0.9, bild = a.toDataURL('image/jpeg', q); while (bild.length > 380000 && q > 0.4) { q -= 0.1; bild = a.toDataURL('image/jpeg', q); } return { bild, dunkel };
}
function logoKarte(zahlen) {
  const c = s.cfg, l = c.logos || []; if (!c.werbungArt) c.werbungArt = 'tanzen'; if (!c.werbungDauer) c.werbungDauer = 10; if (c.werbungPause === undefined) c.werbungPause = 30;
  const datei = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: (e) => { const x = [...e.target.files]; e.target.value = ''; if (x.length) tun(knopf, async () => { for (const y of x) { const g = await logoLesen(y); await api('logoSpeichern', { bild: g.bild, dunkel: g.dunkel, key: s.key }); } zeichnen(); meldung(x.length > 1 ? x.length + ' Logos hinzugefügt' : 'Logo hinzugefügt'); }); } });
  const knopf = b('Logo hinzufügen', 'gold', () => datei.click());
  return el('div', { class: 'karte' }, el('h2', {}, 'Werbelogos auf der Leinwand'), l.length ? sch('Logos zeigen', 'werbung') : el('p', { class: 'hell' }, 'Füge die Logos eurer Sponsoren hinzu. Sie erscheinen zwischendurch oben auf der Leinwand.'),
    el('div', { class: 'logos' }, l.map((x) => { const i = el('img', { alt: 'Logo' }); ZR.foto(x.foto).then((d) => { if (d) i.src = d; }); return el('div', { class: x.dunkel ? 'dunkel' : '' }, i, b('Weg', 'rot', () => fragen('Logo löschen?', 'Es verschwindet von der Leinwand.', 'Ja, löschen', () => api('logoLoeschen', { id: x.foto, key: s.key }), 'Gelöscht'))); })), datei, el('div', { class: 'knoepfe' }, knopf),
    l.length ? [el('h3', {}, 'Was sollen die Logos machen?'), wahlC('werbungArt', [['tanzen', 'Tanzen'], ['wandern', 'Hin und her fahren'], ['still', 'Still stehen']]), zahlen([['werbungDauer', 'So lange zu sehen (Sekunden)'], ['werbungPause', 'Pause bis zum nächsten (Sekunden)']])] : null);
}
let offen = false;
function mehr() {
  const c = s.cfg, zahlen = (l) => form(async (f) => { const n = {}; l.forEach(([k]) => { n[k] = zahl(f[k].value); }); await api('einstellungen', { cfg: n, key: s.key }); document.activeElement.blur(); zeichnen(); meldung('Gespeichert'); }, el('div', { class: 'reihe' }, l.map(([k, t]) => feld(t, k, { inputmode: 'decimal', value: komma(c[k]) })), ok('Speichern')));
  const druck = (t, d) => el('a', { class: 'b', href: '../druck/' + d + '?v=3', target: '_blank', rel: 'noopener' }, t), tnBox = el('div', { id: 'tn' });
  setz(inhalt, el('div', { class: 'breitbild' },
    el('div', { class: 'karte' }, el('h2', {}, 'Wie lange dauert eine Runde?'), zahlen([['dauer', 'Minuten']]), el('p', { class: 'hell', style: 'margin:8px 0 6px' }, 'Gilt ab der nächsten Runde oder wenn du den Timer zurücksetzt.'), sch('Nächste Runde startet von allein', 'auto')),
    el('div', { class: 'karte' }, sch('Gewinnspiel an', 'gewinnspiel'), sch('Gäste dürfen ihren Namen eintragen', 'namen'), sch('Ton auf der Leinwand', 'sound')),
    logoKarte(zahlen),
    el('div', { class: 'karte' }, el('h2', {}, 'Drucken'), el('div', { class: 'knoepfe', style: 'margin:0' }, druck('Plakat A4', 'Plakat-A4.pdf'), druck('Plakat A3', 'Plakat-A3.pdf'), druck('Flyer A5', 'Flyer-A5.pdf'), druck('Tischaufsteller', 'Tischaufsteller-A4.pdf'), druck('QR-Code', 'QR-Code-Zeitreise.pdf')))),
    el('details', { open: offen, ontoggle: (e) => { offen = e.target.open; } }, el('summary', {}, 'Weitere Einstellungen'),
      el('div', { class: 'karte' }, el('h2', {}, 'Anzeige'), sch('Name des Gewinners auf der Leinwand zeigen', 'nameZeigen'), sch('Zwischenstand auf dem Handy zeigen', 'ergebnisse'), sch('Stimmenanzahl zeigen', 'stimmenzahl'), sch('Hintergrund bewegt sich', 'animation'), el('div', { style: 'height:12px' }), zahlen([['siegDauer', 'Siegeranzeige (Sekunden)'], ['gewinnDauer', 'Gewinneranzeige (Sekunden)'], ['stichDauer', 'Stichwahl (Minuten)']])),
      el('div', { class: 'karte' }, el('h2', {}, 'Gewinnspiel'), sch('Jeder kann nur einmal gewinnen', 'ausschluss'), el('h3', {}, 'Automatische Verlosung zählt'), wahlC('zaehlung', [['gesamt', 'Alle Stimmen des Abends'], ['runde', 'Stimmen der Runde']]), el('h3', {}, 'Ausgelost wird unter'), wahlC('kreis', [['alle', 'Allen Teilnehmern'], ['runde', 'Teilnehmern der Runde']]),
        form(async (f) => { await api('einstellungen', { cfg: { abholung: f.abh.value }, key: s.key }); document.activeElement.blur(); meldung('Gespeichert'); }, el('div', { class: 'reihe' }, feld('Hinweis zur Abholung', 'abh', { value: c.abholung, maxlength: 120 }), ok('Speichern')))),
      el('div', { class: 'karte' }, el('h2', {}, 'Vergangene Runden'), el('p', { class: 'hell' }, s.teiln + ' Teilnehmer · ' + s.ges + ' Stimmen · ' + s.gew.length + ' Gewinner'), rundenTabelle(s.hist)),
      el('div', { class: 'karte' }, el('h2', {}, 'Teilnehmer'), tnBox),
      el('div', { class: 'karte' }, el('h2', {}, 'Für Excel speichern'), exportKnoepfe()),
      el('div', { class: 'karte' }, el('h2', {}, 'Veranstaltung'), form(async (f) => { await api('umbenennen', { name: f.vn.value, datum: f.vd.value, key: s.key }); document.activeElement.blur(); zeichnen(); meldung('Gespeichert'); }, feld('Name', 'vn', { value: s.name, maxlength: 60 }), el('div', { class: 'reihe' }, feld('Datum', 'vd', { type: 'date', value: s.datum }), ok('Speichern'))),
        el('div', { class: 'knoepfe' }, b('Neue Veranstaltung', '', neueVeranstaltung), b('Alte Veranstaltungen', '', (e) => tun(e.currentTarget, alleVeranstaltungen)), b('Sicherung herunterladen', '', (e) => tun(e.currentTarget, async () => { const d = await api('sicherung'); sichern(dname('Sicherung.json', s.name), JSON.stringify(d, null, 1), 'application/json'); })))),
      el('p', { style: 'text-align:center' }, b('Abmelden', '', () => { zugang.setzen(''); anmelden(); }))));
  teilnehmer(tnBox);
}
function neueVeranstaltung() {
  auf(el('h2', {}, 'Neue Veranstaltung'), el('p', {}, 'Sie startet ohne alte Teilnehmer und Stimmen. Der QR-Code führt sofort zur neuen Veranstaltung. „' + s.name + '“ bleibt gespeichert.'), form(async (f) => { await api('neueVeranstaltung', { name: f.n.value, datum: f.d.value, gewinne: f.g.checked }); zu(); ansicht = 'steuern'; zeichnen(); meldung('Los geht’s'); },
    feld('Name', 'n', { maxlength: 60, placeholder: 'z. B. Schützenfest 2028' }), feld('Datum', 'd', { type: 'date' }), el('label', { class: 'schalter' }, 'Eingetragene Gewinne übernehmen', el('input', { type: 'checkbox', name: 'g', checked: true })), el('div', { class: 'knoepfe' }, ok('Anlegen', 'gold'), schliessen())));
}
async function alleVeranstaltungen() {
  const d = await api('veranstaltungen'), neu = () => alleVeranstaltungen().catch((e) => meldung(e.message, true)), dann = (weg, daten, m) => (e) => tun(e.currentTarget, async () => { await api(weg, daten); await alleVeranstaltungen(); zeichnen(true); }, m);
  const zeile = (v) => el('div', { class: 'zeile' }, el('div', {}, el('strong', {}, v.name), ' ', v.id === d.aktiv ? el('span', { class: 'marke g' }, 'freigegeben') : v.archiv ? el('span', { class: 'marke' }, 'Archiv') : '', el('div', { class: 'hell' }, [tag(v.datum), v.teiln + ' Teilnehmer', v.ges + ' Stimmen', v.gewinner + ' Gewinner'].filter(Boolean).join(' · '))),
    b('Ergebnisse', '', (e) => tun(e.currentTarget, async () => { const x = await api('veranstaltung', { id: v.id }); auf(el('h2', {}, x.name), el('p', { class: 'hell' }, x.teiln + ' Teilnehmer · ' + x.ges + ' Stimmen'), rundenTabelle(x.hist), el('h3', {}, 'Gewinner'), x.gew.length ? x.gew.map((g) => el('div', { class: 'zeile' }, el('div', {}, el('strong', {}, 'Nr. ' + ZR.nummer(g.nr) + (g.name ? ' – ' + g.name : '')), el('div', { class: 'hell' }, g.preis + (g.abgeholt ? ' · abgeholt' : ' · nicht abgeholt'))))) : el('p', { class: 'hell' }, 'Keine Gewinner.'), el('div', { class: 'knoepfe' }, b('Ergebnisse für Excel', '', () => sichern(dname('Ergebnisse.csv', x.name), rundenCsv(x.hist), 'text/csv')), b('Gewinner für Excel', '', () => sichern(dname('Gewinner.csv', x.name), gewinnerCsv(x.gew), 'text/csv')), b('Zurück', '', neu))); })),
    v.id !== d.aktiv && b('Freigeben', '', () => fragen('„' + v.name + '“ freigeben?', 'Der QR-Code führt dann zu dieser Veranstaltung.', 'Ja, freigeben', () => api('freigeben', { id: v.id }), 'Freigegeben')), v.id !== d.aktiv && b(v.archiv ? 'Aus dem Archiv' : 'Archivieren', '', dann('archivieren', { id: v.id, ja: !v.archiv })), v.id !== d.aktiv && b('Löschen', 'rot', () => fragen('„' + v.name + '“ löschen?', 'Alle Stimmen, Teilnehmer und Gewinner dieser Veranstaltung werden endgültig gelöscht.', 'Ja, löschen', () => api('veranstaltungLoeschen', { id: v.id }), 'Gelöscht')));
  auf(el('h2', {}, 'Alle Veranstaltungen'), d.liste.filter((v) => !v.archiv).map(zeile), d.liste.some((v) => v.archiv) && [el('h3', {}, 'Archiv'), ...d.liste.filter((v) => v.archiv).map(zeile)], el('div', { class: 'knoepfe' }, schliessen('Schließen')));
}
start();
