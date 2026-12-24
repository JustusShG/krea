// Sessions: online in der Datenbank der Seite, sonst nur in diesem Browser. Beträge in Cent.
const KEY = 'spieltisch.v1', OUT = 'spieltisch.offen.v1';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privat */ } };
let map = read(KEY, {}), out = read(OUT, {}), db = null, cb = () => {};
const clean = (d) => d && ['poker', 'blackjack'].includes(d.game) && /^(\d{4}-\d\d-\d\d)?$/.test(d.date ?? '') ? { game: d.game, date: d.date || '', minutes: +d.minutes || 0, buyIn: Math.round(+d.buyIn) || 0, buyOut: Math.round(+d.buyOut) || 0, made: +d.made || 0 } : null;
const keep = () => { write(KEY, map); write(OUT, out); };
async function push(id) {
  if (!db) return;
  const v = out[id];
  try { if (v) await db.doc('sessions/' + id).set(v); else await db.doc('sessions/' + id).delete(); if (out[id] === v) { delete out[id]; keep(); } } catch (e) { console.warn('Speichern wird nachgeholt', e); }
}
const day = (s) => s.date || new Date(s.made || 0).toLocaleDateString('sv');
export const store = {
  dump: () => 'SPIELTISCH ' + JSON.stringify(map),
  merge(t) { try { const m = JSON.parse(t.slice(t.indexOf('{'))); let n = 0; for (const [id, v] of Object.entries(m)) { const s = clean(v); if (s && /^[\w-]{1,40}$/.test(id)) { this.put(id, s); n++; } } return n; } catch { return null; } },
  list: (g) => Object.entries(map).filter(([, s]) => !g || s.game === g).map(([id, s]) => ({ id, ...s })).sort((a, b) => { const p = day(a), q = day(b); return p < q ? -1 : p > q ? 1 : a.made - b.made; }),
  put(id, s) { id ??= 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); map[id] = clean(s); out[id] = map[id]; keep(); push(id); return id; },
  del(id) { delete map[id]; out[id] = null; keep(); push(id); },
  async start(onRemote) {
    cb = onRemote;
    try { db = await window.claude?.use?.('db'); } catch { /* ohne Datenbank weiter */ } if (!db) return;
    db.collection('sessions').onSnapshot((snap) => {
      if (snap.metadata?.fromCache && !snap.docs.length) return;
      const m = {}; for (const d of snap.docs) { const s = clean(d.data()); if (s) m[d.id] = s; }
      for (const [id, v] of Object.entries(out)) if (v) m[id] = v; else delete m[id];
      const same = JSON.stringify(Object.entries(m).sort()) === JSON.stringify(Object.entries(map).sort());
      map = m; keep(); if (!same) cb();
    }, (e) => console.warn(e));
    for (const id of Object.keys(out)) push(id);
  },
};
export const sums = (l) => l.reduce((a, s) => { const p = s.buyOut - s.buyIn; a.bal += p; a.min += s.minutes; a.in += s.buyIn; a.out += s.buyOut; if (p > 0) a.win += p; else a.loss += p; return a; }, { bal: 0, min: 0, in: 0, out: 0, win: 0, loss: 0 });
export const euro = (c) => { const n = Math.abs(c), w = Math.floor(n / 100).toString().replace(/\B(?=(\d{3})+$)/g, '.'), r = n % 100; return (c < 0 ? '-' : '') + w + (r ? ',' + String(r).padStart(2, '0') : '') + '€'; };
export const time = (m) => { const h = Math.floor(m / 60), r = m % 60; return h && r ? `${h} Std ${r} Min` : h ? `${h} Std` : `${r} Min`; };
export const money = (s) => { s = s.replace(/[^\d.,]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); const v = parseFloat(s); return isFinite(v) ? Math.round(v * 100) : null; };
