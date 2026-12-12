const $ = (s) => document.querySelector(s);
const app = $("#app");
const KEY = "krea-save-v1";
const fresh = () => ({ updated: 0, streak: 0, lastFed: null, pity: 0, inv: {}, flags: {}, seen: {}, day: null });
let S = fresh(), countries, flags, questions, view = "game";

const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const fmt = (n, unit) => (unit === "Jahr" || unit === "v. Chr." ? String(n) : n.toLocaleString("de-DE"));
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);

function save() {
  S.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
}

async function load() {
  try { const l = JSON.parse(localStorage.getItem(KEY)); if (l) S = { ...fresh(), ...l }; } catch (e) {}
}

function krea(mood) {
  const eyes = mood === "sleep"
    ? '<path d="M70 92q10 8 20 0M115 92q10 8 20 0" stroke="#22302a" stroke-width="4" fill="none" stroke-linecap="round"/>'
    : '<circle cx="80" cy="90" r="8" fill="#22302a"/><circle cx="125" cy="90" r="8" fill="#22302a"/><circle cx="83" cy="87" r="2.5" fill="#fff"/><circle cx="128" cy="87" r="2.5" fill="#fff"/>';
  const mouth = mood === "happy" ? '<path d="M82 112q20 28 42 0z" fill="#22302a"/>' : '<ellipse cx="103" cy="119" rx="14" ry="10" fill="#22302a"/>';
  return `<svg id="krea" viewBox="0 0 200 180" width="190" role="img" aria-label="Krea, ein weißer Pulverklecks">
  <path d="M30 150C10 115 45 95 52 68C62 30 92 45 103 22C118 45 150 38 154 75C160 100 195 118 172 150C160 170 45 170 30 150Z" fill="#fbfaf6" stroke="#9aa59f" stroke-width="3"/>
  ${eyes}${mouth}<circle cx="62" cy="108" r="8" fill="#f2a9a0" opacity=".7"/><circle cx="145" cy="108" r="8" fill="#f2a9a0" opacity=".7"/></svg>`;
}

const today = () => dayKey();
const liveStreak = () => (S.lastFed === today() || S.lastFed === addDays(today(), -1) ? S.streak : 0);

function render() {
  $("#albumBtn").textContent = view === "album" ? "Zurück" : "Album";
  if (view === "album") return renderAlbum();
  if (!S.day || S.day.date !== today()) return renderFeed();
  const d = S.day;
  if (d.step < 3) return renderQuestion();
  if (d.step === 3) return renderFlag();
  renderResult(false);
}

function renderFeed() {
  const s = liveStreak(), missed = S.lastFed && s === 0;
  app.innerHTML = `<div class="card">${krea(missed ? "sleep" : "idle")}
    <h2>${missed ? "Krea ist ganz verschlafen" : "Krea hat Hunger"}</h2>
    <p class="mute">Streak: ${s} ${s === 1 ? "Tag" : "Tage"}. Erst selbst dein Kreatin nehmen, dann den Löffel in Kreas Mund ziehen.</p>
    <div id="scoop" role="button" tabindex="0" aria-label="Messlöffel füttern">🥄</div></div>`;
  const el = $("#scoop");
  let start = null;
  el.onpointerdown = (e) => { start = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); };
  el.onpointermove = (e) => { if (start) el.style.transform = `translate(${e.clientX - start[0]}px,${e.clientY - start[1]}px)`; };
  el.onpointerup = (e) => {
    if (!start) return;
    start = null;
    const r = $("#krea").getBoundingClientRect();
    if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) feed();
    else el.style.transform = "";
  };
  el.onpointercancel = () => { start = null; el.style.transform = ""; };
  el.onkeydown = (e) => { if (e.key === "Enter") feed(); };
}

function feed() {
  const t = today();
  if (S.day && S.day.date === t) return render();
  S.streak = liveStreak() + 1;
  S.lastFed = t;
  const order = questions.map((q) => [S.seen[q[0]] || "", rnd(), q]).sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1]);
  const qs = order.slice(0, 3).map((x) => x[2]);
  qs.forEach((q) => (S.seen[q[0]] = t));
  const due = countries.filter((c) => S.flags[c.c] && S.flags[c.c].due <= t).sort((a, b) => S.flags[a.c].due.localeCompare(S.flags[b.c].due));
  const unseen = countries.filter((c) => !S.flags[c.c]);
  const flag = due[0] || (unseen.length ? pick(unseen) : pick(countries));
  S.day = { date: t, step: 0, qs, answers: [], flag: flag.c, tries: [], flagPts: 0, flagDone: false, item: null };
  save();
  render();
}

function progress(label) {
  return `<p class="mute">${label} · Glück bisher: ${luck()} von 100</p>`;
}
function luck() {
  const d = S.day;
  return d.answers.reduce((s, a) => s + a.pts, 0) + d.flagPts + streakPoints(S.streak);
}

function renderQuestion() {
  const d = S.day, q = d.qs[d.step];
  app.innerHTML = `<div class="card">${progress("Schätzfrage " + (d.step + 1) + " von 3")}
    <h2>${esc(q[0])}</h2><form id="f"><input id="in" inputmode="decimal" autocomplete="off" placeholder="Deine Schätzung in ${esc(q[2])}" aria-label="Schätzung">
    <p class="mute" id="msg"></p><button class="primary">Schätzen</button></form></div>`;
  $("#f").onsubmit = (e) => {
    e.preventDefault();
    const g = parseNumber($("#in").value);
    if (isNaN(g)) { $("#msg").textContent = "Bitte gib eine Zahl ein, z. B. 1500 oder 1,5 Mio."; return; }
    const pts = estimatePoints(g, q);
    d.answers.push({ g, pts });
    d.step++;
    save();
    app.innerHTML = `<div class="card">${progress("Auflösung")}<h2>${esc(q[0])}</h2>
      <p class="tier">${fmt(q[1], q[2])} ${esc(q[2])}</p><p>Du: ${fmt(g, q[2])} · <b>+${pts} Glück</b></p><button class="primary" id="next">Weiter</button></div>`;
    $("#next").onclick = render;
  };
}

const flagURL = (code) => URL.createObjectURL(new Blob([flags[code]], { type: "image/svg+xml" }));
const byCode = (code) => countries.find((c) => c.c === code);

function tryList(target) {
  return S.day.tries.map((code) => {
    const c = byCode(code), g = geo(c.ll, target.ll);
    return `<p class="mute">✗ ${esc(c.n)}: ${g.km.toLocaleString("de-DE")} km ${g.arrow}</p>`;
  }).join("");
}

function renderFlag(msg = "") {
  const d = S.day, target = byCode(d.flag), left = 3 - d.tries.length;
  app.innerHTML = `<div class="card">${progress("Flagge des Tages")}
    <img class="flag" alt="Gesuchte Flagge" src="${flagURL(d.flag)}">
    ${tryList(target)}
    <form id="f"><input id="in" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Welches Land?" aria-label="Land">
    <p class="mute" id="msg">${esc(msg)}</p><button class="primary">Raten (${left} ${left === 1 ? "Versuch" : "Versuche"}, ${[5, 10, 15][left - 1]} Glück)</button></form>
    <button id="skip" style="margin-top:10px">Weiß ich nicht</button></div>`;
  $("#f").onsubmit = (e) => {
    e.preventDefault();
    const m = matchCountry($("#in").value, countries);
    if (!m) { $("#msg").textContent = "Das Land kenne ich nicht. Kostet keinen Versuch."; return; }
    if (m === "ambiguous") { $("#msg").textContent = "Nicht eindeutig, schreib es genauer. Kostet keinen Versuch."; return; }
    const twin = TWINS.some((p) => p.includes(m.c) && p.includes(d.flag));
    if (m.c === d.flag || twin) return finishFlag([15, 10, 5][d.tries.length], twin && m.c !== d.flag ? m.n : null);
    if (d.tries.includes(m.c)) { $("#msg").textContent = "Das hattest du schon."; return; }
    d.tries.push(m.c);
    if (d.tries.length >= 3) return finishFlag(0);
    save();
    renderFlag();
  };
  $("#skip").onclick = () => finishFlag(0);
}

function finishFlag(pts, twinName) {
  const d = S.day, c = byCode(d.flag), old = S.flags[d.flag] || { box: 0, ok: false };
  const box = pts === 15 ? old.box + 1 : 0;
  S.flags[d.flag] = { box, ok: pts > 0 || old.ok, due: addDays(today(), pts === 15 ? 30 * box : pts > 0 ? 10 : 3) };
  d.flagPts = pts;
  d.flagDone = true;
  d.step = 4;
  draw();
  save();
  app.innerHTML = `<div class="card"><img class="flag" alt="Flagge" src="${flagURL(d.flag)}">
    <h2>${pts ? "Richtig" : "Das war"}: ${esc(c.n)}</h2>
    ${twinName ? `<p class="mute">${esc(twinName)} sieht fast genauso aus, das zählt.</p>` : ""}
    <p><b>+${pts} Glück</b></p><button class="primary" id="next">Krea hat etwas für dich</button></div>`;
  $("#next").onclick = () => renderResult(true);
}

function draw() {
  const d = S.day;
  if (d.item) return;
  const l = luck(), tier = rollTier(l, S.pity, rnd());
  const idx = Math.floor(rnd() * ITEMS[tier].length);
  const name = ITEMS[tier][idx][1];
  S.inv[name] = (S.inv[name] || 0) + 1;
  S.pity = tier >= 2 ? 0 : S.pity + 1;
  d.item = { tier, idx, luck: l, isNew: S.inv[name] === 1, count: S.inv[name] };
}

function renderResult(animate) {
  const d = S.day, it = d.item, [game, name, icon] = ITEMS[it.tier][it.idx], c = `var(--t${it.tier})`;
  app.innerHTML = `<div class="card" style="border:3px solid ${c}">${krea("happy")}
    <div class="big ${animate ? "pop" : ""}">${icon}</div>
    <div class="tier" style="color:${c}">${TIERS[it.tier]}</div><h2>${esc(name)}</h2>
    <p class="mute">${GAMES[game]} · ${it.isNew ? "Neu in deinem Album" : "Jetzt x" + it.count}</p>
    <p class="mute">Glück heute: ${it.luck} von 100 · Streak: ${S.streak}<br>Morgen wartet Krea wieder auf dich.</p></div>`;
}

function renderAlbum() {
  const have = Object.keys(S.inv).length, known = Object.values(S.flags).filter((f) => f.ok).length;
  app.innerHTML = `<div class="card"><h2>${have} von ${ITEMS.flat().length} Objekten</h2><p class="mute">Flaggen schon gewusst: ${known} von ${countries.length}</p></div>` +
    ITEMS.map((row, t) => `<h2 style="color:var(--t${t})">${TIERS[t]} · ${row.filter((r) => S.inv[r[1]]).length}/${row.length}</h2><div class="grid">` + row.map(([, name, icon]) => {
      const n = S.inv[name];
      return `<div class="slot ${n ? "" : "hidden"}" style="${n ? `border-color:var(--t${t})` : ""}"><span>${icon}</span>${n ? esc(name) + (n > 1 ? " x" + n : "") : "???"}</div>`;
    }).join("") + "</div>").join("");
}

$("#albumBtn").onclick = () => { if (!countries) return; view = view === "album" ? "game" : "album"; render(); };
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && countries && S.day && S.day.date !== today()) render();
});

(async () => {
  try {
    [countries, flags, questions] = await Promise.all(["countries.json", "flags.json", "questions.json"].map((u) => fetch(u).then((r) => r.json())));
  } catch (e) {
    app.innerHTML = '<div class="card">Krea konnte nicht geladen werden. Bitte lade die Seite neu.</div>';
    return;
  }
  await load();
  render();
})();
