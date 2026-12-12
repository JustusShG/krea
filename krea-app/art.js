/* Zeichnungen: Krea, Landschaft, Kreas Tag */

/* kleiner fester Zufall, damit ein Tag immer gleich aussieht */
function seeded(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function kreaSVG(mood, streak = 0, id = "krea") {
  const stage = streak >= 100 ? 3 : streak >= 30 ? 2 : streak >= 7 ? 1 : 0;
  const w = [10, 15, 21, 28][stage];
  const r = seeded("pulver");
  let grain = "";
  for (let i = 0; i < 90; i++) {
    const x = 62 + r() * 116, y = 92 + r() * 106;
    grain += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + r() * 1.3).toFixed(1)}" fill="${r() > 0.5 ? "#fff" : "#b9a88c"}" opacity="${(0.35 + r() * 0.5).toFixed(2)}"/>`;
  }
  const eye = (cx) => mood === "sleep"
    ? `<path d="M${cx - 12} 134q12 9 24 0" stroke="#2b1a10" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="${cx}" cy="133" rx="12" ry="14" fill="#fffdf6" stroke="#5a3c25" stroke-width="1.5"/>
       <circle cx="${cx}" cy="135" r="9" fill="#5b3418"/><circle cx="${cx}" cy="136" r="5.5" fill="#1a0d05"/>
       <circle cx="${cx + 3.5}" cy="131" r="3" fill="#fff"/><circle cx="${cx - 3}" cy="140" r="1.4" fill="#fff" opacity=".8"/>
       <path d="M${cx - 13} 126q13 -9 26 0" stroke="#3a2414" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  const mouth = mood === "happy"
    ? `<path d="M103 160q17 24 34 0q-17 6 -34 0z" fill="#3a140c"/><path d="M112 172q8 -6 16 0q-8 7 -16 0z" fill="#d9675c"/>`
    : mood === "sleep" ? `<ellipse cx="120" cy="166" rx="6" ry="5" fill="#3a140c"/>`
    : mood === "hungry" ? `<ellipse cx="120" cy="167" rx="13" ry="11" fill="#3a140c"/><ellipse cx="120" cy="172" rx="8" ry="4" fill="#d9675c"/>`
    : `<path d="M107 164q13 10 26 0" stroke="#3a140c" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  const arm = (side) => {
    const s = side, x = 120 + s * 56;
    return `<path d="M${x} 158q${s * (20 + w / 3)} ${-4 - stage * 4} ${s * 26} ${18 - stage * 6}" stroke="#8a7356" stroke-width="${w + 4}" fill="none" stroke-linecap="round"/>
      <path d="M${x} 158q${s * (20 + w / 3)} ${-4 - stage * 4} ${s * 26} ${18 - stage * 6}" stroke="#efe6d2" stroke-width="${w}" fill="none" stroke-linecap="round"/>
      <circle cx="${x + s * 27}" cy="${177 - stage * 6}" r="${8 + stage * 2}" fill="#7a4a28" stroke="#3d2312" stroke-width="2"/>`;
  };
  return `<svg id="${id}" class="krea" viewBox="0 0 240 232" role="img" aria-label="Krea, ein Pulverklecks mit Cowboyhut">
  <defs>
    <radialGradient id="${id}body" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fffefa"/><stop offset=".62" stop-color="#efe6d2"/><stop offset="1" stop-color="#bda98a"/></radialGradient>
    <linearGradient id="${id}hat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a26a3c"/><stop offset=".5" stop-color="#6e4123"/><stop offset="1" stop-color="#3b200f"/></linearGradient>
    <linearGradient id="${id}scarf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8322a"/><stop offset="1" stop-color="#6c1410"/></linearGradient>
  </defs>
  <ellipse cx="120" cy="212" rx="82" ry="11" fill="#000" opacity=".28"/>
  ${arm(-1)}${arm(1)}
  <path d="M55 204C34 182 46 160 62 140C70 108 84 92 104 82C112 72 112 66 120 60C128 72 138 76 144 86C166 96 172 116 178 140C196 162 206 186 184 204C164 218 76 218 55 204Z" fill="url(#${id}body)" stroke="#7d6749" stroke-width="3"/>
  ${grain}
  <path d="M70 150q6 -40 36 -58" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".7"/>
  <ellipse cx="84" cy="158" rx="11" ry="7" fill="#e58a72" opacity=".5"/><ellipse cx="156" cy="158" rx="11" ry="7" fill="#e58a72" opacity=".5"/>
  ${eye(98)}${eye(142)}${mouth}
  <path d="M66 180Q120 196 174 180L150 196L122 216L94 197Z" fill="url(#${id}scarf)" stroke="#4a0d0a" stroke-width="2" stroke-linejoin="round"/>
  <path d="M72 183Q120 198 168 183" stroke="#f1c9a0" stroke-width="1.5" stroke-dasharray="3 5" fill="none"/>
  <g fill="#f1c9a0" opacity=".85"><circle cx="107" cy="196" r="2"/><circle cx="122" cy="203" r="2"/><circle cx="137" cy="196" r="2"/></g>
  <g transform="rotate(-5 120 88)">
    <path d="M38 92C52 78 76 96 120 96C164 96 188 78 204 90C198 112 164 116 120 116C76 116 44 112 38 92Z" fill="url(#${id}hat)" stroke="#2a1608" stroke-width="2.5"/>
    <path d="M76 98C74 66 82 34 100 34C108 34 112 44 122 44C132 44 138 32 146 36C164 44 166 70 166 98C140 108 100 108 76 98Z" fill="url(#${id}hat)" stroke="#2a1608" stroke-width="2.5"/>
    <path d="M76 86C100 96 142 96 166 86L166 99C140 109 100 109 76 99Z" fill="#241206"/>
    <path d="M120 89l3 6h7l-5.5 4.5l2 7l-6.500-4l-6.500 4l2-7l-5.500-4.5h7z" fill="#e8bc58" stroke="#7a5410"/>
    <path d="M90 46q-7 18 -6 34" stroke="#d9a06a" stroke-width="3" fill="none" opacity=".55" stroke-linecap="round"/>
  </g>
  ${mood === "sleep" ? '<g fill="#fff4d8" font-family="Rye,serif"><text x="190" y="66" font-size="24">Z</text><text x="208" y="42" font-size="17">z</text></g>' : ""}
  </svg>`;
}

const WEATHERS = {
  sonne: { name: "Sonnig und heiß", temp: [24, 36], sky: ["#f6b35a", "#f8dc9a"], sun: "#fff3c4", ground: ["#b06a35", "#6d3a1c"] },
  abend: { name: "Goldener Abendhimmel", temp: [16, 26], sky: ["#5b2a4e", "#f08a3c"], sun: "#ffd27a", ground: ["#8a4526", "#432012"] },
  regen: { name: "Regen über der Prärie", temp: [7, 15], sky: ["#3f4b57", "#8d9793"], sun: null, ground: ["#5d4a33", "#30261a"] },
  sturm: { name: "Sandsturm", temp: [20, 31], sky: ["#a5652c", "#d9a25c"], sun: "#e8b96a", ground: ["#9a6330", "#5a3717"] },
  nebel: { name: "Nebel am Morgen", temp: [4, 12], sky: ["#8f9a97", "#d8d2c0"], sun: "#f2eddc", ground: ["#7c6c50", "#433a2a"] },
  schnee: { name: "Schnee in den Bergen", temp: [-9, 1], sky: ["#5d718a", "#cbd6de"], sun: null, ground: ["#e7ecee", "#9aa7b0"] },
  nacht: { name: "Sternenklare Nacht", temp: [3, 13], sky: ["#0d1530", "#35406b"], sun: "#eef0ff", ground: ["#2e2a35", "#141119"] },
};

function sceneSVG(kind, key) {
  const w = WEATHERS[kind], r = seeded(key + kind), id = "s" + kind;
  const many = (n, f) => Array.from({ length: n }, f).join("");
  let fx = "";
  if (kind === "regen") fx = many(70, () => { const x = r() * 380, y = r() * 270; return `<path d="M${x} ${y}l-7 18" stroke="#d5e2ea" stroke-width="1.3" opacity=".6"/>`; });
  if (kind === "schnee") fx = many(80, () => `<circle cx="${r() * 360}" cy="${r() * 270}" r="${1 + r() * 2.2}" fill="#fff" opacity="${0.5 + r() * 0.5}"/>`);
  if (kind === "nacht") fx = many(60, () => `<circle cx="${r() * 360}" cy="${r() * 150}" r="${0.5 + r() * 1.4}" fill="#fff" opacity="${0.4 + r() * 0.6}"/>`);
  if (kind === "sturm") fx = many(16, () => { const y = r() * 270; return `<path d="M-20 ${y}q100 -22 190 0t220 -8" stroke="#f0cd92" stroke-width="${2 + r() * 7}" fill="none" opacity="${0.15 + r() * 0.3}"/>`; });
  if (kind === "nebel") fx = many(7, () => `<ellipse cx="${r() * 360}" cy="${130 + r() * 120}" rx="${90 + r() * 90}" ry="${10 + r() * 14}" fill="#f4efe2" opacity=".4"/>`);
  const cactus = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#2f4a2c" fill="none" stroke-linecap="round"><path d="M0 0V-62" stroke-width="13"/><path d="M0 -28H-15V-46" stroke-width="9"/><path d="M0 -38H16V-58" stroke-width="9"/><path d="M-2 -4V-58" stroke="#6f8a4e" stroke-width="2"/></g>`;
  return `<svg class="scene" viewBox="0 0 360 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${w.sky[0]}"/><stop offset="1" stop-color="${w.sky[1]}"/></linearGradient>
  <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${w.ground[0]}"/><stop offset="1" stop-color="${w.ground[1]}"/></linearGradient></defs>
  <rect width="360" height="270" fill="url(#${id}a)"/>
  ${w.sun ? `<circle cx="272" cy="68" r="46" fill="${w.sun}" opacity=".22"/><circle cx="272" cy="68" r="27" fill="${w.sun}"/>` : ""}
  <path d="M0 190L0 132L34 130L44 104L92 104L104 138L138 146L168 172L214 168L232 128L246 126L252 100L290 100L300 130L332 134L360 156V190Z" fill="${w.ground[0]}" opacity=".55"/>
  <path d="M0 200Q70 156 150 188T360 178V270H0Z" fill="url(#${id}b)"/>
  <path d="M0 232Q110 206 210 228T360 222V270H0Z" fill="#000" opacity=".16"/>
  ${cactus(36, 214, 1)}${cactus(322, 208, 0.75)}
  <g stroke="#3a2110" stroke-width="5" stroke-linecap="round"><path d="M262 232v-30M300 236v-30M258 210l48 6M258 222l48 6"/></g>
  <g fill="#000" opacity=".25">${many(26, () => `<ellipse cx="${r() * 360}" cy="${222 + r() * 46}" rx="${1 + r() * 4}" ry="${1 + r() * 2}"/>`)}</g>
  ${fx}</svg>`;
}

const ACTIVITIES = [
  "hat am Fluss geangelt und genau einen alten Stiefel gefangen", "hat sein Pferd gestriegelt, bis es beleidigt war", "hat hinter dem Saloon Dosen vom Zaun geschossen (mit Kieselsteinen)",
  "hat eine Stunde lang versucht, ein Lasso zu werfen, und sich selbst gefangen", "hat Kaffee über dem Lagerfeuer gekocht", "hat eine Schatzkarte studiert, die sich als Speisekarte entpuppt hat",
  "hat Liegestütze auf der Veranda gemacht", "ist bis zum Canyon geritten, nur wegen der Aussicht", "hat seinen Hut geputzt, zweimal",
  "hat im General Store über den Preis von Bohnen verhandelt", "hat ein Nickerchen im Heuhaufen gemacht", "hat einem Kojoten erklärt, dass es kein Kreatin abgibt",
  "hat beim Pokern drei Knöpfe verloren", "hat Holz gehackt und nach jedem Schlag den Bizeps geprüft", "hat einen Brief geschrieben, aber die Adresse vergessen",
  "hat den Sonnenaufgang vom Wasserturm aus angeschaut",
];
const THOUGHTS = [
  "Ein Tag nach dem anderen. So füllt man Muskeln und Alben.", "Ob Kakteen auch Muskelkater haben?", "Heute fühle ich mich mindestens drei Gramm stärker.",
  "Wenn mein Hut noch größer wird, brauche ich ein zweites Pferd.", "Der Kojote hat mich Mehlsack genannt. Ich bin eindeutig ein Pulversack.", "Ich habe von einem Mythical geträumt. Es hat mich nicht angeschaut.",
  "Wasser trinken nicht vergessen. Sage ich dir, sage ich mir.", "Manchmal reicht es, einfach wiederzukommen.", "Ich glaube, mein Pferd versteht Schätzfragen besser als ich.",
  "Irgendwo da draußen liegt ein Drachenei. Bestimmt hinter dem dritten Felsen.", "Flaggen sind auch nur Halstücher für Länder.", "Bohnen zum Frühstück, Bohnen zum Mittag. Ein gutes Leben.",
  "Wer zuletzt blinzelt, hat das Duell gewonnen. Ich übe mit dem Kaktus.", "Meine Arme werden jeden Tag ein bisschen ernster zu nehmen.", "Der Mond sieht heute aus wie ein voller Messlöffel.",
  "Du bist gekommen. Das war schon der beste Teil.", "Ich habe die Sterne gezählt und bei zwölf den Faden verloren.", "Ein Cowboy ohne Geduld ist nur ein Mann mit Hut.",
  "Morgen baue ich eine Kiste für die doppelten Sachen.", "Staub im Gesicht, Wind im Hut, Kreatin im Bauch.",
];
const MOODS = {
  happy: ["Bestens gelaunt", "Stolz wie ein Sheriff", "Voller Tatendrang"],
  calm: ["Zufrieden", "Gemütlich", "Nachdenklich"],
  sleepy: ["Satt und ein bisschen müde", "Verträumt", "Tiefenentspannt"],
};

function kreaDay(date, streak, tier) {
  const r = seeded(date + "tag");
  const one = (a) => a[Math.floor(r() * a.length)];
  const kind = one(Object.keys(WEATHERS)), w = WEATHERS[kind];
  const group = tier >= 2 || streak >= 7 ? "happy" : r() > 0.4 ? "calm" : "sleepy";
  return {
    kind, weather: w.name, temp: Math.round(w.temp[0] + r() * (w.temp[1] - w.temp[0])),
    mood: one(MOODS[group]), activity: one(ACTIVITIES), thought: one(THOUGHTS),
    condition: streak >= 100 ? "Legende des Westens" : streak >= 30 ? "Stark wie ein Ochse" : streak >= 7 ? "Sichtbar kräftiger" : "Noch ein Greenhorn",
    next: streak >= 100 ? null : (streak >= 30 ? 100 : streak >= 7 ? 30 : 7) - streak,
  };
}

/* ---------- Rahmen ---------- */
const FRAMES = [
  { from: 0, name: "Rohes Holz", c: ["#9b6a3c", "#6b4222", "#3d2210"] },
  { from: 3, name: "Poliertes Nussholz", c: ["#a85f32", "#63300f", "#2c1206"], corner: "#6d6f73" },
  { from: 7, name: "Kupfer", c: ["#ffc59a", "#b8673a", "#5e2c14"], corner: "#d98b57", beads: "#ffd3b0" },
  { from: 14, name: "Silber", c: ["#ffffff", "#aeb8c2", "#4f5964"], corner: "#dfe6ee", beads: "#ffffff", scroll: true },
  { from: 30, name: "Gold", c: ["#fff3b0", "#d9a520", "#6e4a06"], corner: "#ffd44d", beads: "#fff0a8", scroll: true },
  { from: 60, name: "Gold mit Rubinen", c: ["#fff3b0", "#d9a520", "#6e4a06"], corner: "#ffd44d", beads: "#fff0a8", scroll: true, gem: "#d3122e" },
  { from: 100, name: "Diamantrahmen", c: ["#ffffff", "#f3cf5a", "#7a5608"], corner: "#fff1a8", beads: "#e9fbff", scroll: true, gem: "#8fe9ff", shine: true },
];
const frameIndex = (streak) => FRAMES.reduce((best, f, i) => (streak >= f.from ? i : best), 0);

function frameSVG(streak) {
  const i = frameIndex(streak), f = FRAMES[i], id = "fr" + i;
  const ring = "M0 0H400V300H0ZM24 24V276H376V24Z";
  let deco = "";
  if (i < 2) for (let k = 0; k < 9; k++) deco += `<path d="M${20 + k * 42} ${6 + (k % 3) * 4}q18 3 34 0M${28 + k * 40} ${284 + (k % 2) * 6}q16 -3 30 0" stroke="${f.c[2]}" stroke-width="1.5" fill="none" opacity=".8"/>`;
  if (f.beads) {
    for (let x = 52; x <= 348; x += 18) deco += `<circle cx="${x}" cy="12" r="3.6" fill="${f.beads}" stroke="${f.c[2]}"/><circle cx="${x}" cy="288" r="3.6" fill="${f.beads}" stroke="${f.c[2]}"/>`;
    for (let y = 52; y <= 248; y += 18) deco += `<circle cx="12" cy="${y}" r="3.6" fill="${f.beads}" stroke="${f.c[2]}"/><circle cx="388" cy="${y}" r="3.6" fill="${f.beads}" stroke="${f.c[2]}"/>`;
  }
  const gem = (x, y, r) => `<g transform="translate(${x} ${y})"><path d="M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z" fill="${f.gem}" stroke="#3b200f" stroke-width="1.5"/><path d="M0 ${-r}L${r * 0.4} 0L0 ${r * 0.3}L${-r * 0.4} 0Z" fill="#fff" opacity=".65"/></g>`;
  if (f.corner) for (const [x, y, sx, sy] of [[0, 0, 1, 1], [400, 0, -1, 1], [0, 300, 1, -1], [400, 300, -1, -1]]) {
    deco += `<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path d="M0 0H66Q58 14 42 16Q50 28 34 30Q30 30 30 34Q28 50 16 42Q14 58 0 66Z" fill="${f.corner}" stroke="${f.c[2]}" stroke-width="2"/>
      ${f.scroll ? `<path d="M34 8q22 -4 30 6q-2 10 -12 6M8 34q-4 22 6 30q10 -2 6 -12" stroke="${f.c[2]}" stroke-width="2" fill="none" stroke-linecap="round"/>` : ""}
      <circle cx="14" cy="14" r="6" fill="${f.c[0]}" stroke="${f.c[2]}" stroke-width="2"/></g>`;
    if (f.gem) deco += gem(x + sx * 17, y + sy * 17, 11);
  }
  if (f.gem) deco += gem(200, 13, 14) + gem(200, 287, 14) + gem(12, 150, 11) + gem(388, 150, 11);
  if (i >= 4) deco += `<path d="M172 0Q200 -2 228 0L214 25L200 18L186 25Z" fill="${f.corner}" stroke="${f.c[2]}" stroke-width="2"/><path d="M200 2l3.500 7h7.500l-6 5l2 8l-7-4.500l-7 4.500l2-8l-6-5h7.500z" fill="#fff6c8" stroke="${f.c[2]}"/>`;
  return `<svg class="frame ${f.shine ? "shine" : ""}" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${f.c[0]}"/><stop offset=".3" stop-color="${f.c[1]}"/><stop offset=".5" stop-color="${f.c[0]}"/><stop offset=".72" stop-color="${f.c[1]}"/><stop offset="1" stop-color="${f.c[2]}"/></linearGradient></defs>
    <path d="${ring}" fill="url(#${id})" fill-rule="evenodd"/>
    <rect x="1.500" y="1.500" width="397" height="297" fill="none" stroke="${f.c[2]}" stroke-width="3"/>
    <rect x="21" y="21" width="358" height="258" fill="none" stroke="${f.c[0]}" stroke-width="2"/>
    <rect x="24" y="24" width="352" height="252" fill="none" stroke="#1d0f05" stroke-width="3"/>
    ${deco}</svg>`;
}

/* Steckbrief: schwere Planken, Eisenbeschläge, Seil und Einschusslöcher */
function flagFrameSVG() {
  const plank = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="url(#plank)" stroke="#1d0f05" stroke-width="3"/>`;
  const nail = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#8b8d90" stroke="#232425" stroke-width="2"/><circle cx="${x - 2}" cy="${y - 2}" r="1.800" fill="#fff" opacity=".7"/>`;
  const hole = (x, y) => `<path d="M${x} ${y - 9}l3 5l7 -2l-3 7l5 4l-7 2l1 8l-6 -5l-6 5l1 -8l-6 -2l5 -5l-3 -7l6 3z" fill="#c9a777"/><circle cx="${x}" cy="${y}" r="4.500" fill="#120a04"/>`;
  return `<svg class="frame" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="plank" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7d5531"/><stop offset=".5" stop-color="#4f3019"/><stop offset="1" stop-color="#2e1a0c"/></linearGradient></defs>
    ${plank(0, 2, 400, 26)}${plank(0, 272, 400, 26)}${plank(4, 0, 26, 300)}${plank(370, 0, 26, 300)}
    <rect x="31" y="29" width="338" height="242" fill="none" stroke="#c9a15f" stroke-width="7" stroke-dasharray="9 4"/>
    <rect x="31" y="29" width="338" height="242" fill="none" stroke="#6b4a20" stroke-width="2" stroke-dasharray="2 11"/>
    ${[[0, 0], [356, 0], [0, 256], [356, 256]].map(([x, y]) => `<rect x="${x}" y="${y}" width="44" height="44" rx="5" fill="#3f4144" stroke="#141516" stroke-width="3"/>${nail(x + 12, y + 12)}${nail(x + 32, y + 32)}`).join("")}
    ${hole(96, 15)}${hole(385, 112)}${hole(290, 286)}</svg>`;
}
