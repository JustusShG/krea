/* Rahmen. Bühne 480 x 400, Bildfenster x 60..420, y 70..340 */
const FRAME_STEPS = [0, 3, 7, 14, 30, 60, 100];
const frameIndex = (streak) => FRAME_STEPS.reduce((best, from, i) => (streak >= from ? i : best), 0);

const P = (d, fill, stroke = "#1d0f05", w = 2, extra = "") => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const C = (x, y, r, fill, stroke = "#1d0f05", w = 1.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const at = (x, y, rot, s, body, flip = false) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})">${body}</g>`;
const both = (body) => body + `<g transform="translate(480 0) scale(-1 1)">${body}</g>`;
const metal = (id, a, b, c) => `<linearGradient id="${id}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".25" stop-color="${b}"/><stop offset=".45" stop-color="${a}"/><stop offset=".7" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
/* Rechteckiger Ring mit Innenfase um das Bildfenster */
const ring = (t, fill, edge, light) => `<path d="M${60 - t} ${70 - t}H${420 + t}V${340 + t}H${60 - t}ZM60 70V340H420V70Z" fill="${fill}" fill-rule="evenodd" stroke="${edge}" stroke-width="3"/>
  <rect x="${60 - t + 6}" y="${70 - t + 6}" width="${348 + 2 * t}" height="${258 + 2 * t}" fill="none" stroke="${light}" stroke-width="2" opacity=".8"/>
  <rect x="55" y="65" width="370" height="280" fill="none" stroke="${light}" stroke-width="4"/><rect x="60" y="70" width="360" height="270" fill="none" stroke="${edge}" stroke-width="4"/>`;

/* ----- Holz und Natur ----- */
const log = (x, y, len, th, vertical) => {
  const body = `<rect x="0" y="0" width="${len}" height="${th}" rx="${th / 2}" fill="url(#bark)" stroke="#1d0f05" stroke-width="2.500"/>
    ${Array.from({ length: Math.floor(len / 26) }, (_, i) => `<path d="M${14 + i * 26} ${th * (0.28 + (i % 3) * 0.2)}q8 ${i % 2 ? 4 : -4} 18 0" stroke="#2a1608" stroke-width="1.6" fill="none"/>`).join("")}
    <path d="M14 6H${len - 14}" stroke="#c4915a" stroke-width="2" opacity=".6"/>
    <ellipse cx="${len - 7}" cy="${th / 2}" rx="9" ry="${th / 2 - 1}" fill="#d9ae72" stroke="#1d0f05" stroke-width="2"/><ellipse cx="${len - 7}" cy="${th / 2}" rx="5" ry="${th / 3.200}" fill="none" stroke="#8a5a2c" stroke-width="1.500"/><ellipse cx="${len - 7}" cy="${th / 2}" rx="1.800" ry="${th / 9}" fill="#8a5a2c"/>`;
  return vertical ? `<g transform="translate(${x + th} ${y}) rotate(90)">${body}</g>` : `<g transform="translate(${x} ${y})">${body}</g>`;
};
const leaf = (x, y, rot, s = 1, fill = "#5f8a34") => at(x, y, rot, s, P("M0 0Q10 -12 26 -4Q14 10 0 0Z", fill, "#22340f", 1.5) + P("M2 0L21 -3", "none", "#a9c77a", 1));
const branch = (x, y, rot, s, flip) => at(x, y, rot, s,
  P("M0 6C18 2 28 -10 36 -28L42 -26C38 -14 38 -8 44 -6C54 -8 60 -14 66 -20L69 -16C62 -6 52 2 38 4C28 10 16 14 0 16Z", "url(#bark)") +
  leaf(38, -28, -70) + leaf(36, -24, -140, 0.8, "#7aa043") + leaf(67, -19, -25) + leaf(62, -12, 40, 0.8, "#7aa043"), flip);
const fungus = (x, y, s, flip) => at(x, y, 0, s, [[0, 0, 30], [3, 13, 23], [1, 25, 16]].map(([dx, dy, w]) =>
  P(`M${dx} ${dy}q${w} -13 ${w} 3q-${w / 2} 7 -${w} 4Z`, "#d89a52") + P(`M${dx + 4} ${dy}q${w - 10} -6 ${w - 8} 2`, "none", "#f4d7a0", 2)).join(""), flip);
const moss = (x, y, w) => Array.from({ length: Math.floor(w / 7) }, (_, i) => C(x + i * 7, y + ((i * 5) % 7), 5 + (i % 3), i % 2 ? "#6f8f2e" : "#557322", "none", 0)).join("");
const flower = (x, y, s, col) => at(x, y, 0, s, [0, 72, 144, 216, 288].map((r) => `<ellipse cx="0" cy="-9" rx="6" ry="9" transform="rotate(${r})" fill="${col}" stroke="#5a1420" stroke-width="1.200"/>`).join("") + C(0, 0, 5, "#ffd45a"));
const vine = (d) => P(d, "none", "#1d2b0c", 7) + P(d, "none", "#648a2f", 4);

/* ----- Schmuck ----- */
const horn = (x, y, rot, s, fill, flip) => at(x, y, rot, s,
  P("M0 8C24 14 52 4 62 -22C68 -40 62 -56 50 -62C58 -44 50 -26 34 -18C22 -12 10 -12 0 -12Z", fill, "#3a2405", 2.5) +
  P("M6 -6C28 -6 48 -20 55 -38", "none", "#fffbe0", 2, 'opacity=".75"') +
  [8, 17, 26].map((k) => P(`M${k} -12q5 10 1 ${22 - k / 3}`, "none", "#3a2405", 2)).join(""), flip);
const curl = (x, y, rot, s, col, flip) => at(x, y, rot, s,
  P("M0 0C10 -30 44 -34 52 -14C58 2 42 16 31 8C23 2 28 -10 38 -7", "none", "#3a2405", 10) + P("M0 0C10 -30 44 -34 52 -14C58 2 42 16 31 8C23 2 28 -10 38 -7", "none", col, 6) + C(38, -7, 5, col, "#3a2405"), flip);
const acanthus = (x, y, rot, s, fill, flip) => at(x, y, rot, s,
  P("M0 0C6 -16 18 -24 34 -24C30 -18 30 -15 33 -13C42 -16 50 -14 56 -8C47 -9 44 -6 45 -2C52 0 55 5 55 12C49 5 43 5 40 8C40 16 33 20 25 19C32 13 29 9 24 8C16 14 6 12 0 0Z", fill, "#3a2405", 2) + P("M6 0Q24 -6 46 -9", "none", "#3a2405", 1.5), flip);
const gem = (x, y, r, col) => at(x, y, 0, r / 10, P("M-10 -3L-5 -10H5L10 -3L0 12Z", col, "#22070c", 1.5) + P("M-10 -3H10M-5 -10L-3 -3L0 12L3 -3L5 -10", "none", "#ffffff", 0.9, 'opacity=".7"') + C(-3, -6, 1.8, "#fff", "none", 0));
const wing = (fill, edge, shade) => [0, 1, 2, 3, 4, 5, 6].map((i) =>
  at(64 - i * 2, 96 + i * 25, -34 + i * 9, 1.1 - i * 0.075,
    P("M0 0C-22 -20 -52 -30 -76 -26C-66 -20 -66 -16 -70 -12C-54 -4 -24 8 0 14Z", i % 2 ? shade : fill, edge, 2) + P("M-4 4Q-36 -10 -66 -20", "none", edge, 1.3))).join("");
const star = (x, y, r, fill, edge = "#3a2405") => P(Array.from({ length: 10 }, (_, i) => {
  const a = (i * Math.PI) / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
  return `${i ? "L" : "M"}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`;
}).join("") + "Z", fill, edge, 2);
const glint = (x, y, s, delay) => `<path class="glint" style="animation-delay:${delay}s" d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" fill="#fff"/>`;

/* ----- Die sieben Stufen ----- */
const FRAMES_ART = [
  /* 0 */ () => `${log(18, 40, 444, 34)}${log(18, 334, 444, 36)}${log(30, 14, 372, 34, true)}${log(416, 14, 372, 34, true)}
    <rect x="60" y="70" width="360" height="270" fill="none" stroke="#1d0f05" stroke-width="5"/>
    ${branch(34, 150, 200, 0.75)}${branch(448, 122, -12, 0.9)}${branch(450, 290, 22, 0.6)}${branch(96, 46, -28, 0.65)}
    ${fungus(449, 208, 0.9)}${fungus(31, 262, 0.8, true)}${moss(70, 42, 80)}${moss(322, 368, 74)}
    ${leaf(30, 366, 150, 1.1, "#8a9a3a")}${leaf(455, 368, 20, 1.1)}`,
  /* 1 */ () => `${log(14, 34, 452, 40)}${log(14, 336, 452, 40)}${log(22, 10, 384, 40, true)}${log(418, 10, 384, 40, true)}
    <rect x="60" y="70" width="360" height="270" fill="none" stroke="#1d0f05" stroke-width="5"/>
    ${vine("M40 372C10 320 60 290 36 240S14 150 46 112S60 40 120 52S200 28 240 46")}${vine("M440 30C470 90 424 130 446 182S466 280 436 318S420 376 340 360S270 384 236 368")}
    ${[[46, 112, 0], [36, 240, 40], [120, 52, -40], [446, 182, 180], [436, 318, 120], [340, 360, 80], [34, 320, 200], [380, 40, -60], [18, 176, 170], [462, 96, -10]].map(([x, y, r]) => leaf(x, y, r, 1.15) + leaf(x, y, r + 70, 0.85, "#86ad4a")).join("")}
    ${flower(52, 56, 1.4, "#e2556b")}${flower(84, 42, 0.85, "#f08a9a")}${flower(432, 352, 1.4, "#e2556b")}${flower(456, 320, 0.85, "#f08a9a")}${flower(30, 206, 0.9, "#f5b35a")}${flower(452, 148, 0.9, "#f5b35a")}
    ${branch(456, 76, -40, 1)}${branch(24, 320, 150, 0.9)}${fungus(452, 236, 1)}${moss(170, 370, 90)}
    <path d="M398 40v30" stroke="#2a1608" stroke-width="3"/>${at(398, 70, 0, 1, P("M-13 8L-8 0H8L13 8Z", "#4a4c50") + P("M-11 8H11L9 38H-9Z", "#ffd772") + P("M0 8V38M-10 23H10", "none", "#4a4c50", 2) + P("M-13 38H13L10 46H-10Z", "#4a4c50") + C(0, 24, 26, "#ffcf5a", "none", 0).replace("/>", ' opacity=".22"/>'))}`,
  /* 2 */ () => {
    const wheel = (x, y) => at(x, y, 0, 1, C(0, 0, 37, "none", "#1d0f05", 13) + C(0, 0, 37, "none", "#8a5a30", 8) + [0, 45, 90, 135].map((r) => `<g transform="rotate(${r})">${P("M-34 0H34", "none", "#1d0f05", 8)}${P("M-34 0H34", "none", "#a8713d", 4.5)}</g>`).join("") + C(0, 0, 10, "url(#iron)") + C(0, 0, 3, "#1d0f05"));
    const shoe = (x, y, r) => at(x, y, r, 1, P("M-14 16C-24 -2 -16 -20 0 -20S24 -2 14 16L6 14C12 0 10 -11 0 -11S-12 0 -6 14Z", "url(#iron)") + [[-13, 6], [-13, -7], [13, 6], [13, -7], [0, -16]].map(([a, b]) => C(a, b, 1.8, "#1d0f05")).join(""));
    const chain = (x, y, n) => Array.from({ length: n }, (_, i) => `<ellipse cx="${x}" cy="${y + i * 11}" rx="${i % 2 ? 2 : 5}" ry="8" fill="none" stroke="#9aa0a6" stroke-width="3"/>`).join("");
    return `${ring(30, "url(#leather)", "#1d0f05", "#d9a35e")}
    <rect x="42" y="52" width="396" height="306" fill="none" stroke="#e8c58c" stroke-width="2" stroke-dasharray="7 6"/>
    ${chain(22, 92, 20)}${chain(458, 92, 20)}
    ${wheel(42, 54)}${wheel(438, 54)}${wheel(42, 356)}${wheel(438, 356)}
    ${shoe(34, 205, -90)}${shoe(446, 205, 90)}${shoe(160, 364, 180)}${shoe(320, 364, 180)}
    ${both(P("M222 36C190 40 150 34 128 6C152 18 188 18 222 22Z", "#efe3c4", "#4a3818", 2.5) + P("M214 30C190 30 164 24 146 14", "none", "#fffaf0", 2))}
    ${P("M214 20C220 6 260 6 266 20L258 52L250 66H230L222 52Z", "#efe3c4", "#4a3818", 2.5)}${P("M224 30l12 6l-8 8ZM256 30l-12 6l8 8Z", "#2a1c0a")}${P("M235 56l3 6M245 56l-3 6M240 12v16", "none", "#4a3818", 2)}`;
  },
  /* 3 */ () => `${both(wing("url(#silver)", "#343d47", "#9aa6b2"))}
    ${ring(26, "url(#silver)", "#343d47", "#ffffff")}
    ${P("M120 44C140 40 168 40 182 24C200 4 222 -2 240 2C258 -2 280 4 298 24C312 40 340 40 360 44Z", "url(#silver)", "#343d47", 3)}
    ${acanthus(184, 38, 184, 1, "url(#silver)")}${acanthus(296, 38, -4, 1, "url(#silver)")}
    ${C(240, 28, 17, "url(#silver)", "#343d47", 3)}${C(240, 28, 11, "#2fb8b0", "#0d4a47", 2)}${C(236, 24, 3, "#d9fffb", "none", 0)}
    ${both(curl(60, 368, 195, 1, "#dfe6ee") + curl(70, 56, 160, 0.9, "#dfe6ee") + acanthus(120, 362, 185, 0.9, "url(#silver)"))}
    ${[[47, 57], [433, 57], [47, 353], [433, 353], [240, 357], [47, 205], [433, 205]].map(([x, y]) => C(x, y, 12, "url(#silver)", "#343d47", 2) + C(x, y, 7, "#2fb8b0", "#0d4a47")).join("")}
    ${[150, 180, 210, 270, 300, 330].map((x) => C(x, 57, 3.5, "#fff", "#343d47", 1) + C(x, 353, 3.5, "#fff", "#343d47", 1)).join("")}
    ${[200, 240, 280].map((x, i) => P(`M${x} 368v10`, "none", "#c8ced6", 3) + P(`M${x - 7} 378h14l${i === 1 ? "-3" : "-2"} ${i === 1 ? 20 : 15}h-8Z`, "#b9423a", "#4a0f0b", 1.5)).join("")}`,
  /* 4 */ () => `${both(horn(74, 52, -62, 1.35, "url(#gold)", true) + horn(36, 190, 196, 0.9, "url(#gold)") + horn(56, 354, 150, 1, "url(#gold)") + curl(34, 130, -105, 1, "#f2c640"))}
    ${ring(32, "url(#gold)", "#3a2405", "#fff3b0")}
    ${Array.from({ length: 19 }, (_, i) => C(60 + i * 20, 54, 4.5, "#ffe78a", "#6e4a06") + C(60 + i * 20, 356, 4.5, "#ffe78a", "#6e4a06")).join("")}
    ${Array.from({ length: 12 }, (_, i) => C(44, 90 + i * 21, 4.5, "#ffe78a", "#6e4a06") + C(436, 90 + i * 21, 4.5, "#ffe78a", "#6e4a06")).join("")}
    ${both(acanthus(30, 40, 0, 1.25, "url(#gold)") + acanthus(30, 40, 90, 1.25, "url(#gold)", false) + acanthus(30, 370, -90, 1.25, "url(#gold)") + acanthus(30, 370, 0, 1.25, "url(#gold)") + curl(150, 40, 160, 1, "#f2c640") + curl(190, 372, 190, 0.9, "#f2c640"))}
    ${P("M186 42L180 6L206 22L222 -2L240 18L258 -2L274 22L300 6L294 42Z", "url(#gold)", "#3a2405", 3)}${[[180, 6], [222, -2], [258, -2], [300, 6]].map(([x, y]) => C(x, y, 5, "#fff3b0", "#6e4a06")).join("")}
    ${star(240, 30, 15, "#fff1a0")}${acanthus(240, 368, 0, 0.9, "url(#gold)")}${acanthus(240, 368, 0, 0.9, "url(#gold)", true)}${gem(240, 368, 12, "#e8913a")}
    ${glint(46, 52, 10, 0)}${glint(428, 340, 9, 1.1)}${glint(258, 8, 8, 0.6)}`,
  /* 5 */ () => {
    const drape = P("M40 34C92 52 100 84 66 122C52 140 56 170 70 196C40 186 22 196 10 224C18 170 4 130 10 90C14 56 24 40 40 34Z", "url(#velvet)", "#3b0510", 2.5) + P("M24 70C40 80 48 100 42 128M14 120C30 134 32 160 26 184", "none", "#e8586a", 2.5, 'opacity=".6"') + P("M10 224l-2 26M17 213l1 28M27 204l4 26", "none", "#f2c640", 3) + C(58, 126, 9, "url(#gold)", "#3a2405", 2);
    const revolver = P("M0 -5H44V3H24L20 8H14L12 20C4 26 -8 22 -6 14L0 3Z", "url(#silver)", "#22282e", 2) + C(16, 1, 6, "url(#silver)", "#22282e", 1.5) + P("M-4 15L8 10", "none", "#6e3a18", 7) + P("M14 8q4 8 10 0", "none", "#22282e", 2);
    return `${both(horn(72, 46, -58, 1.5, "url(#gold)", true) + horn(30, 252, 182, 1.15, "url(#gold)") + horn(48, 344, 140, 1.25, "url(#gold)") + curl(30, 160, -110, 1.1, "#f2c640"))}
    ${ring(34, "url(#gold)", "#3a2405", "#fff3b0")}
    <path d="M36 46H444V364H36ZM50 60V350H430V60Z" fill="url(#velvet)" fill-rule="evenodd" stroke="#6e4a06" stroke-width="2"/>
    ${both(drape)}
    ${both(acanthus(28, 372, -20, 1.35, "url(#gold)") + acanthus(28, 372, -100, 1.2, "url(#gold)") + curl(122, 36, 165, 1.1, "#f2c640") + curl(180, 30, 150, 0.8, "#f2c640"))}
    ${P("M176 38C170 18 184 8 196 14C196 -2 222 -8 228 6C232 -8 248 -8 252 6C258 -8 284 -2 284 14C296 8 310 18 304 38Z", "url(#gold)", "#3a2405", 3)}${gem(240, 24, 19, "#d3122e")}${gem(202, 28, 9, "#d3122e")}${gem(278, 28, 9, "#d3122e")}
    ${at(214, 368, 24, 1.15, revolver)}${at(266, 368, -24, 1.15, revolver, true)}${gem(240, 374, 13, "#d3122e")}
    ${[[43, 205], [437, 205], [120, 53], [360, 53], [120, 357], [360, 357], [43, 290], [437, 290]].map(([x, y]) => gem(x, y, 10, "#d3122e")).join("")}
    ${glint(30, 40, 12, 0)}${glint(450, 300, 11, 0.9)}${glint(240, -2, 10, 1.6)}${glint(352, 360, 8, 0.4)}`;
  },
  /* 6 */ () => {
    const crystal = (x, y, r, h) => at(x, y, r, 1, P(`M-8 0L-10 ${-h * 0.7}L0 ${-h}L10 ${-h * 0.7}L8 0Z`, "url(#ice)", "#1c5f80", 1.8) + P(`M0 0V${-h}M-10 ${-h * 0.7}L0 ${-h * 0.55}L10 ${-h * 0.7}`, "none", "#fff", 1.2, 'opacity=".85"'));
    const rays = Array.from({ length: 36 }, (_, i) => `<path d="M240 205L${(240 + Math.cos((i * Math.PI) / 18 - 0.03) * 290).toFixed(0)} ${(205 + Math.sin((i * Math.PI) / 18 - 0.03) * 250).toFixed(0)}L${(240 + Math.cos((i * Math.PI) / 18 + 0.05) * 290).toFixed(0)} ${(205 + Math.sin((i * Math.PI) / 18 + 0.05) * 250).toFixed(0)}Z" fill="${i % 2 ? "#ffe27a" : "#bdf3ff"}" opacity="${i % 2 ? 0.5 : 0.35}"/>`).join("");
    return `<path class="rayfield" fill-rule="evenodd" d="M0 0" />${`<g mask="url(#hole)">${rays}</g>`}
    ${both(wing("url(#gold)", "#6e4a06", "#fff3c0") + horn(78, 44, -54, 1.6, "url(#gold)", true) + horn(52, 346, 138, 1.35, "url(#gold)"))}
    ${ring(34, "url(#gold)", "#3a2405", "#ffffff")}
    <path d="M40 50H440V360H40ZM50 60V350H430V60Z" fill="url(#ice)" fill-rule="evenodd" stroke="#1c5f80" stroke-width="1.500"/>
    ${both(acanthus(26, 374, -20, 1.5, "url(#gold)") + acanthus(26, 374, -100, 1.3, "url(#gold)") + acanthus(26, 36, 20, 1.3, "url(#gold)") + curl(124, 34, 165, 1.15, "#ffe27a") + curl(128, 376, 195, 1, "#ffe27a") + crystal(30, 205, -90, 34) + crystal(30, 190, -62, 24) + crystal(30, 220, -118, 24) + crystal(52, 48, -45, 38) + crystal(56, 362, -135, 30))}
    ${P("M172 40L162 -2L196 18L208 -10L228 14L240 -16L252 14L272 -10L284 18L318 -2L308 40Z", "url(#gold)", "#3a2405", 3)}
    ${gem(240, 20, 21, "#8fe9ff")}${gem(204, 28, 11, "#ff6fae")}${gem(276, 28, 11, "#7dffb0")}${gem(240, -13, 9, "#8fe9ff")}
    ${star(240, 376, 27, "url(#gold)")}${gem(240, 376, 13, "#8fe9ff")}
    ${[[43, 120], [437, 120], [43, 290], [437, 290], [110, 53], [370, 53], [110, 357], [370, 357], [170, 357], [310, 357]].map(([x, y]) => gem(x, y, 11, "#8fe9ff")).join("")}
    ${glint(20, 24, 16, 0)}${glint(460, 40, 13, 0.5)}${glint(452, 372, 15, 1)}${glint(26, 320, 12, 1.5)}${glint(240, 20, 14, 0.8)}${glint(330, 57, 10, 1.9)}`;
  },
];

function frameSVG(streak) {
  return `<svg class="frame" viewBox="0 0 480 400" aria-hidden="true"><defs>
    <linearGradient id="bark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a683a"/><stop offset=".45" stop-color="#6b4222"/><stop offset="1" stop-color="#33200f"/></linearGradient>
    <linearGradient id="leather" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a4f28"/><stop offset=".5" stop-color="#5a2e14"/><stop offset="1" stop-color="#2f1608"/></linearGradient>
    <linearGradient id="velvet" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c01c38"/><stop offset=".5" stop-color="#76081f"/><stop offset="1" stop-color="#3b0510"/></linearGradient>
    ${metal("iron", "#c3c7cc", "#63686f", "#2c2f33")}${metal("silver", "#ffffff", "#9fabb8", "#56626e")}${metal("gold", "#fff3b0", "#d9a017", "#7a5008")}${metal("ice", "#ffffff", "#7fd6f5", "#2f7fb0")}
    <mask id="hole" maskUnits="userSpaceOnUse" x="-60" y="-60" width="600" height="520"><rect x="-60" y="-60" width="600" height="520" fill="#fff"/><rect x="60" y="70" width="360" height="270" fill="#000"/></mask>
  </defs>${FRAMES_ART[frameIndex(streak)]()}</svg>`;
}

/* Steckbrief-Rahmen: Sheriffstern, Seil, Patronengurt, Messer */
function flagFrameSVG() {
  const hole = (x, y) => P(`M${x} ${y - 10}l3 6l8 -2l-4 7l6 5l-8 2l1 9l-6 -6l-7 5l1 -9l-7 -2l6 -5l-3 -8l7 3z`, "#c9a777", "#3b2a14", 1) + C(x, y, 4.5, "#120a04");
  const plank = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="url(#plank)" stroke="#1d0f05" stroke-width="3"/><path d="${w > h ? `M${x + 14} ${y + h * 0.35}q${w / 4} 6 ${w / 2} 0t${w / 2 - 30} 0` : `M${x + w * 0.4} ${y + 14}q6 ${h / 4} 0 ${h / 2}t0 ${h / 2 - 30}`}" stroke="#241306" stroke-width="1.500" fill="none"/>`;
  const rope = (d) => P(d, "none", "#3f2a10", 11) + P(d, "none", "#c9a15f", 7) + P(d, "none", "#8a6a34", 7, 'stroke-dasharray="2 7"');
  const bullet = (x, y, r) => at(x, y, r, 1, P("M-5 14V-4H5V14Z", "#d9a63a", "#4a3005", 1.5) + P("M-5 -4Q-5 -16 0 -18Q5 -16 5 -4Z", "#b8673a", "#4a2008", 1.5));
  return `<svg class="frame" viewBox="0 0 480 390" aria-hidden="true">
    <defs><linearGradient id="plank" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5f37"/><stop offset=".5" stop-color="#55341b"/><stop offset="1" stop-color="#2b180a"/></linearGradient>${metal("badge", "#fff3b0", "#c99212", "#6e4a06")}${metal("steel", "#ffffff", "#9aa4ae", "#4b535b")}</defs>
    ${rope("M70 52Q150 8 240 12Q330 8 410 52")}${C(240, 13, 9, "url(#steel)")}
    ${plank(22, 40, 436, 36)}${plank(22, 314, 436, 36)}${plank(30, 30, 36, 330)}${plank(414, 30, 36, 330)}
    <rect x="66" y="76" width="348" height="238" fill="none" stroke="#1d0f05" stroke-width="6"/>
    ${rope("M36 30C10 100 46 150 26 210S16 310 40 352")}${rope("M444 30C470 100 434 150 454 210S464 310 440 352")}
    <rect x="96" y="342" width="288" height="30" rx="6" fill="#4a2410" stroke="#1d0f05" stroke-width="3"/><rect x="102" y="348" width="276" height="18" fill="none" stroke="#c9975a" stroke-width="1.500" stroke-dasharray="5 4"/>
    ${[124, 147, 170, 193, 287, 310, 333, 356].map((x) => bullet(x, 357, 0)).join("")}
    ${star(240, 356, 33, "url(#badge)")}${[0, 72, 144, 216, 288].map((a) => C(240 + Math.sin((a * Math.PI) / 180) * 33, 356 - Math.cos((a * Math.PI) / 180) * 33, 4, "#ffe27a", "#6e4a06")).join("")}${C(240, 356, 10, "url(#badge)", "#3a2405", 2)}
    ${[[48, 58], [432, 58], [48, 332], [432, 332]].map(([x, y]) => `<rect x="${x - 26}" y="${y - 26}" width="52" height="52" rx="7" fill="#3f4144" stroke="#141516" stroke-width="3"/>` + C(x, y, 13, "url(#steel)", "#141516", 2) + C(x, y, 4, "#2a2c2f")).join("")}
    ${at(432, 126, 38, 1.1, P("M0 0L6 -40Q4 -54 -2 -60Q-10 -40 -8 0Z", "url(#steel)", "#22282e", 2) + P("M-14 0H14V7H-14Z", "#c99212") + P("M-6 7H6V30H-6Z", "#3b1d0a") + C(0, 33, 6, "#c99212"), false)}
    ${hole(150, 58)}${hole(49, 190)}${hole(344, 330)}</svg>`;
}
