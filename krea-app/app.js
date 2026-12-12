const $ = (s) => document.querySelector(s);
const app = $("#app");
const KEY = "krea-save-v1";
const fresh = () => ({ updated: 0, streak: 0, lastFed: null, pity: 0, inv: {}, flags: {}, seen: {}, day: null });
let S = fresh(), countries, flags, questions, view = "game", detail = null, albumScroll = 0;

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

const today = () => dayKey();
const liveStreak = () => (S.lastFed === today() || S.lastFed === addDays(today(), -1) ? S.streak : 0);

function render() {
  $("#albumBtn").hidden = view !== "game";
  $("#closeBtn").hidden = view === "game";
  if (view === "album") return renderAlbum();
  if (view === "detail") return renderDetail();
  if (!S.day || S.day.date !== today()) return renderFeed();
  const d = S.day;
  if (d.step < 3) return renderQuestion();
  if (d.step === 3) return renderFlag();
  renderResult(false);
}

function renderFeed() {
  const s = liveStreak(), missed = S.lastFed && s === 0;
  const sc = kreaDay(today(), s, 0).kind;
  app.innerHTML = `<div class="card">${stage(sc, missed ? "sleep" : "hungry", s)}
    <h2>${missed ? "Krea ist ganz verschlafen" : "Krea hat Hunger"}</h2>
    <p class="mute">Streak: ${s} ${s === 1 ? "Tag" : "Tage"}. Erst selbst dein Kreatin nehmen, dann den Löffel in Kreas Mund ziehen.</p>
    <div id="scoop" role="button" tabindex="0" aria-label="Messlöffel füttern">${SCOOP}</div></div>`;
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
    <div class="poster"><div class="wanted">Gesucht</div><div class="flagbox"><img class="flag" alt="Gesuchte Flagge" src="${flagURL(d.flag)}">${flagFrameSVG()}</div><div class="reward">Belohnung: bis zu 15 Glück</div></div>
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
  app.innerHTML = `<div class="card"><div class="flagbox"><img class="flag" alt="Flagge" src="${flagURL(d.flag)}">${flagFrameSVG()}</div>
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

function stage(kind, mood, streak) {
  return `<div class="stage"><div class="inner">${sceneSVG(kind, today())}${kreaSVG(mood, streak)}</div>${frameSVG(streak)}</div>`;
}

function renderResult() {
  const d = S.day;
  if (d.diary) return renderDiary();
  if (d.revealed) return renderItem(false);
  app.innerHTML = `<div class="card"><h2>Krea hat etwas gefunden</h2>
    <button id="chest" class="chest" aria-label="Kiste öffnen">${CHEST}</button>
    <p class="mute">Tippe auf die Kiste</p></div>`;
  $("#chest").onclick = () => {
    const chest = $("#chest");
    chest.onclick = null;
    chest.classList.add("shake", "glow" + d.item.tier);
    if (navigator.vibrate) navigator.vibrate([30, 60, 30]);
    setTimeout(() => {
      d.revealed = true;
      save();
      if (view === "game") renderItem(true);
    }, 1100 + d.item.tier * 250);
  };
}

function renderItem(animate) {
  const d = S.day, it = d.item, [game, name, icon] = ITEMS[it.tier][it.idx], t = it.tier;
  let sparks = "";
  if (animate) for (let i = 0; i < 10 + t * 14; i++) {
    const ang = Math.random() * 6.283, far = 70 + Math.random() * 130;
    sparks += `<i style="--x:${Math.round(Math.cos(ang) * far)}px;--y:${Math.round(Math.sin(ang) * far)}px;animation-delay:${(Math.random() * 0.25).toFixed(2)}s"></i>`;
  }
  app.innerHTML = `<div class="card find t${t} ${animate ? "enter" : ""}">
    <div class="tier">${TIERS[t]}</div>
    <div class="medal"><div class="rays"></div><div class="coin"><span>${icon}</span></div><div class="sparks">${sparks}</div></div>
    <h2>${esc(name)}</h2>
    <p class="mute">${GAMES[game]} · ${it.isNew ? "Neu in deinem Album" : "Jetzt x" + it.count}</p>
    <p class="mute">Glück heute: ${it.luck} von 100</p>
    ${story(name)}
    <button class="primary" id="next">Weiter</button></div>`;
  $("#next").onclick = () => { d.diary = true; save(); renderDiary(); window.scrollTo(0, 0); };
}

function renderDiary() {
  const d = S.day, k = kreaDay(d.date, S.streak, d.item.tier);
  app.innerHTML = `<div class="card">${stage(k.kind, k.kind === "nacht" ? "idle" : "happy", S.streak)}
    <h2>Kreas Tag</h2>
    <dl class="diary">
      <div><dt>Befinden</dt><dd>${k.mood}</dd></div>
      <div><dt>Wetter</dt><dd>${k.weather}, ${k.temp} °C</dd></div>
      <div><dt>Heute</dt><dd>Krea ${k.activity}.</dd></div>
      <div><dt>Gedanken</dt><dd class="thought">„${k.thought}“</dd></div>
      <div><dt>Rahmen</dt><dd>${FRAMES[frameIndex(S.streak)].name}${FRAMES[frameIndex(S.streak) + 1] ? `<br><span class="mute">${FRAMES[frameIndex(S.streak) + 1].name} ab ${FRAMES[frameIndex(S.streak) + 1].from} Tagen Streak</span>` : ""}</dd></div>
      <div><dt>Statur</dt><dd>${k.condition}${k.next ? `<br><span class="mute">Nächste Stufe in ${k.next} ${k.next === 1 ? "Tag" : "Tagen"}</span>` : ""}</dd></div>
    </dl>
    <p class="streak">Streak: ${S.streak} ${S.streak === 1 ? "Tag" : "Tage"}</p>
    <button id="back" style="margin-top:8px">Fund ansehen</button></div>`;
  $("#back").onclick = () => { d.diary = false; save(); renderItem(false); };
}

function renderAlbum() {
  const have = Object.keys(S.inv).length, known = Object.values(S.flags).filter((f) => f.ok).length;
  app.innerHTML = `<div class="card"><h2>${have} von ${ITEMS.flat().length} Funden</h2><p class="mute">Flaggen schon gewusst: ${known} von ${countries.length}</p></div>` +
    ITEMS.map((row, t) => `<h3 class="t${t}">${TIERS[t]} · ${row.filter((r) => S.inv[r[1]]).length}/${row.length}</h3><div class="grid">` + row.map(([, name, icon]) => {
      const n = S.inv[name];
      return `<div class="slot t${t} ${n ? "" : "hidden"}" ${n ? `data-item="${esc(name)}" role="button" tabindex="0"` : ""}><span>${icon}</span>${n ? esc(name) + (n > 1 ? " x" + n : "") : "???"}</div>`;
    }).join("") + "</div>").join("");
  app.querySelectorAll("[data-item]").forEach((el) => (el.onclick = () => openDetail(el.dataset.item)));
}

const story = (name) => `<div class="story">${TEXTS[name].split("\n\n").map((p) => `<p>${esc(p)}</p>`).join("")}</div>`;

function openDetail(name) {
  albumScroll = window.scrollY;
  detail = name;
  view = "detail";
  render();
  window.scrollTo(0, 0);
}

function renderDetail() {
  const t = ITEMS.findIndex((row) => row.some((r) => r[1] === detail));
  const [game, name, icon] = ITEMS[t].find((r) => r[1] === detail);
  app.innerHTML = `<div class="card find t${t}"><div class="tier">${TIERS[t]}</div>
    <div class="medal">${t >= 4 ? '<div class="rays"></div>' : ""}<div class="coin"><span>${icon}</span></div></div>
    <h2>${esc(name)}</h2><p class="mute">${GAMES[game]} · ${S.inv[name] || 1}x gefunden</p>
    ${story(name)}
    <button class="primary" id="done">Zurück</button></div>`;
  $("#done").onclick = closeDetail;
}

function closeDetail() {
  view = "album";
  render();
  window.scrollTo(0, albumScroll);
}

const SCOOP = `<svg viewBox="0 0 110 70" width="120" aria-hidden="true"><path d="M52 40L104 14" stroke="#3b200f" stroke-width="13" stroke-linecap="round"/><path d="M52 40L104 14" stroke="#9a6436" stroke-width="8" stroke-linecap="round"/><path d="M6 36Q10 66 34 66T62 36Z" fill="#8d959b" stroke="#3b4045" stroke-width="2.5"/><ellipse cx="34" cy="36" rx="28" ry="9" fill="#c3cacf" stroke="#3b4045" stroke-width="2.5"/><path d="M11 35Q20 12 34 18Q50 10 57 35Q34 46 11 35Z" fill="#fbf6ea" stroke="#b7a586" stroke-width="1.5"/></svg>`;
const CHEST = `<svg viewBox="0 0 200 160" width="210" aria-hidden="true"><ellipse cx="100" cy="148" rx="84" ry="9" fill="#000" opacity=".3"/><path d="M26 68Q28 24 100 24T174 68Z" fill="#8a532a" stroke="#2a1608" stroke-width="4"/><rect x="26" y="68" width="148" height="76" rx="6" fill="#6e4123" stroke="#2a1608" stroke-width="4"/><path d="M28 92H172M28 118H172" stroke="#3b200f" stroke-width="3"/><g fill="#4a4a4c" stroke="#1d1d1f" stroke-width="2"><path d="M48 33h15v111H48zM137 33h15v111h-15z"/><path d="M24 64h152v11H24z"/></g><rect x="86" y="62" width="28" height="34" rx="5" fill="#e8bc58" stroke="#7a5410" stroke-width="3"/><circle cx="100" cy="75" r="5" fill="#3b200f"/><path d="M100 77v9" stroke="#3b200f" stroke-width="4"/><g fill="#d8d8d8"><circle cx="55" cy="44" r="2.5"/><circle cx="55" cy="132" r="2.5"/><circle cx="144" cy="44" r="2.5"/><circle cx="144" cy="132" r="2.5"/></g></svg>`;

$("#albumBtn").onclick = () => { if (!countries) return; view = "album"; render(); window.scrollTo(0, 0); };
$("#closeBtn").onclick = () => { view = "game"; render(); window.scrollTo(0, 0); };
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
