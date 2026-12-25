import * as THREE from './lib/three.module.min.js';
import { buildMaterials, buildTable, Print, layout } from './tables.js';
import { loadDealer, Dealer } from './dealer-rig.js';
import { marble, tex, cardArt } from './textures.js';
import { store, sums, euro, time, money } from './store.js';

const $ = (i) => document.getElementById(i), V = (x, y, z) => new THREE.Vector3(x, y, z);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const NAME = { poker: 'Poker', blackjack: 'Blackjack' }, OFF = { poker: -1.75, blackjack: 1.75 };
const INK = '#ece4d2', SOFT = 'rgba(236,228,210,.72)', PLUS = '#74e6a4', MINUS = '#ff5546';
const tone = (c) => c > 0 ? PLUS : c < 0 ? MINUS : INK;
const wait = (s) => new Promise((r) => setTimeout(r, calm ? 0 : s * 1000));

/* ---------- Bewegung ---------- */
const E = { io: (t) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, out: (t) => 1 - (1 - t) ** 4, soft: (t) => t * t * (3 - 2 * t), lin: (t) => t, sine: (t) => .5 - .5 * Math.cos(Math.PI * t), glide: (t) => t === 0 ? 0 : t === 1 ? 1 : t < .5 ? 2 ** (14 * t - 7 - 1) * 1 + 0 : 1 - 2 ** (-14 * t + 7 - 1) };
const now = () => window.__clock ?? performance.now() / 1000;
let tweens = [];
function to(o, vals, dur, ease = E.soft, delay = 0) {
  if (calm) { Object.assign(o, vals); return Promise.resolve(); }
  return new Promise((done) => { for (const k in vals) tweens = tweens.filter((w) => !(w.o === o && w.k === k && w.t0 + w.dur > now() + delay && w.t0 <= now() + delay && (w.cut = 1) && w.live)); const t0 = now() + delay; const ks = Object.keys(vals); ks.forEach((k, i) => tweens.push({ o, k, b: vals[k], t0, dur, ease, done: i ? null : done })); });
}
function tick(t) {
  for (const w of [...tweens]) {
    if (t < w.t0) continue;
    if (!w.live) { w.live = 1; w.a = w.o[w.k]; }
    const u = Math.min(1, (t - w.t0) / w.dur); w.o[w.k] = w.a + (w.b - w.a) * w.ease(u);
    if (u >= 1) { tweens.splice(tweens.indexOf(w), 1); w.done?.(); }
  }
}
const kill = (o) => { tweens = tweens.filter((w) => w.o !== o || (w.done?.(), false)); };

/* ---------- Bühne ---------- */
let L, R, scene, cam, lamp, rim, aux, M, tables = {}, game = 'poker', ready = false, view = { x: OFF.poker, dolly: 0, lamp: 0, page: 0 }, ptr = { x: 0, y: 0, tx: 0, ty: 0 }, busy = 0;

// weiche Halbschatten: nah am Objekt scharf, weiter weg weich
{
  const C = THREE.ShaderChunk, s = C.shadowmap_pars_fragment, a = s.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  C.shadowmap_pars_fragment = s.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
    float ign = 6.28318 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    const float nr = .7, fr = 5.; float zr = nr*fr/(fr - shadowCoord.z*(fr-nr)), zb = 0., cb = 0.;
    for (int i = 0; i < ${touch ? 8 : 12}; i++) { float r = sqrt((float(i)+.5)/${touch ? 8 : 12}.), th = float(i)*2.39996+ign; float z = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + r*.020*vec2(cos(th),sin(th)))); if (z < shadowCoord.z - .0006 - r*.017) { zb += nr*fr/(fr - z*(fr-nr)); cb++; } }
    if (cb < .5) { shadow = 1.; } else { zb /= cb; float pen = clamp((zr-zb)/zb*.085, .0016, .024); shadow = 0.;
      for (int i = 0; i < ${touch ? 16 : 36}; i++) { float r = sqrt((float(i)+.5)/${touch ? 16 : 36}.), th = float(i)*2.39996+ign; shadow += texture2DCompare(shadowMap, shadowCoord.xy + r*pen*vec2(cos(th),sin(th)), shadowCoord.z - .0003 - r*pen*.95); } shadow = mix(1., shadow/${touch ? 16 : 36}., smoothstep(0., 4., cb)); }
  ` + s.slice(b);
}

function room() {             // Umgebungslicht: warme Lampen, kühles hohes Fenster, dunkler Raum
  const s = new THREE.Scene(), box = (w, h, d, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  box(14, 8, 14, 0, 2, 0, '#0d1a2c', .16);
  box(1.3, .1, 1.3, -1.6, 4.4, -.6, '#ffd3a0', 17); box(1.0, .1, 1.0, 2.2, 4.4, 1.6, '#ffc48a', 9); box(3.2, .1, .5, 0, 4.6, -3.4, '#ffd9b0', 5);
  box(.1, 4, 1.4, -6.6, 2.6, -2.4, '#7f9fc4', 1.3); box(.1, 4, 1.4, 6.6, 2.6, -2.4, '#6f94b8', .8);
  const g = new THREE.PMREMGenerator(R), t = g.fromScene(s, .035).texture; g.dispose(); return t;
}

async function init() {
  R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1;
  $('stage').append(R.domElement);
  scene = new THREE.Scene(); scene.background = new THREE.Color('#050a12'); scene.fog = new THREE.Fog('#040810', 3.1, 6.2);
  scene.environment = room(); scene.environmentIntensity = .42;
  cam = new THREE.PerspectiveCamera(30, 1, .1, 20);
  lamp = new THREE.SpotLight('#ffe8cf', 0, 0, .60, .95, 1.6); lamp.castShadow = true; lamp.shadow.mapSize.set(touch ? 1536 : 2048, touch ? 1536 : 2048); lamp.shadow.camera.near = .7; lamp.shadow.camera.far = 5; lamp.shadow.normalBias = .012; lamp.shadow.bias = -.0006; scene.add(lamp, lamp.target);
  rim = new THREE.SpotLight('#a9bdd6', 0, 0, .7, 1, 1.4); scene.add(rim, rim.target);
  aux = new THREE.DirectionalLight('#ffeede', 0); scene.add(aux, aux.target);

  M = buildMaterials();
  const fc = marble(), ft = tex(fc, true, [9, 9]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9.9, 9.9).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: ft, color: '#b9bcc0', roughness: .5, envMapIntensity: .4, specularIntensity: .2 })); floor.position.set(0, -.76, .8); floor.receiveShadow = true; scene.add(floor);

  await loadDealer();
  setTables();
  ready = true; fit(); addEventListener('resize', () => { if (layout(innerWidth / innerHeight).tall !== L.tall) { setTables(); fit(true); } else if (!(touch && document.body.classList.contains('open'))) fit(); }); R.domElement.addEventListener('webglcontextrestored', () => setTimeout(() => fit(true), 50));
  if (window.__hold) return;
  loop();
}

const cfg = { poker: { vest: '#0c1626', skin: '#b98f7c' }, blackjack: { vest: '#0b2a22', skin: '#a07458', mirror: true } };
function setTables() {
  const ppm = touch ? 1400 : 1800, side = layout(innerWidth / innerHeight, 'poker').tall ? 2.35 : 1.75; OFF.poker = -side; OFF.blackjack = side; view.x = OFF[game];
  for (const k in OFF) {
    L = layout(innerWidth / innerHeight, k);
    const old = tables[k], d = old?.dealer || new Dealer(cfg[k]);
    if (old) { scene.remove(old.group); old.group.remove(d.root); old.group.traverse((o) => { o.geometry?.dispose(); if (o.material && !Object.values(M).includes(o.material)) for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } }); }
    const t = tables[k] = buildTable(k, M, L); t.dealer = d; d.root.userData.live = 1; t.group.position.x = OFF[k]; t.group.add(d.root); scene.add(t.group);
    t.chair = chair(); t.chair.userData.live = 1; t.group.add(t.chair);
    t.catch = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#01060a', opacity: .74, depthWrite: false })); t.catch.position.set(0, .0008, .71); t.catch.receiveShadow = true; t.catch.userData.live = 1; t.catch.renderOrder = 1; t.group.add(t.catch);
    const pr = (w, h, x, z) => { const p = new Print(w, h, ppm, M); p.mesh.position.x = x; p.mesh.position.z = z; p.mesh.userData.live = p.mesh.userData.ink = 1; if (touch && L.tall) p.mesh.receiveShadow = false; t.group.add(p.mesh); return p; };
    t.bal = pr(.98, L.bal[1] * 1.12, 0, L.bal[0]); t.time = pr(.98, L.time[1] * 1.55, 0, L.time[0]); t.figs = pr(...{ row: [.98, .10], grid: [.98, .36], sides: [1.44, .24] }[L.figs[0]], 0, L.figs[1]);
    t.cells = t.slots.map((s) => { const p = pr(L.cw * 1.04, L.ch, s.x, s.z); p.mesh.rotation.y = s.a; return p; }); t.shown = { bal: 0 }; t.key = '';
    paint(k);
  }
  L = tables[game].L;
}

function chair() {            // Drehstuhl aus demselben Leder, fünf Rollen
  const g = new THREE.Group(), pad = (w, h, d, r) => { const s = new THREE.Shape(), a = w / 2 - .02, b = h / 2 - .02; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const o = new THREE.ExtrudeGeometry(s, { depth: d - .04, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 8, curveSegments: 20 }), uv = o.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 8); const m = new THREE.Mesh(o, M.leather); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const s = pad(.47, .45, .085, .10); s.rotation.x = -Math.PI / 2; s.position.set(0, -.405, .03); const l = pad(.44, .40, .065, .13); l.rotation.x = -.14; l.position.set(0, -.10, -.245);
  const bar = (r, h, x, y, z, rx = 0, rz = 0, m = M.black) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), m); c.position.set(x, y, z); c.rotation.set(rx, 0, rz); c.castShadow = true; g.add(c); return c; };
  bar(.028, .26, 0, -.53, 0, 0, 0, M.steel); bar(.014, .30, 0, -.27, -.235, -.14, 0, M.steel);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .3, q = bar(.016, .28, Math.sin(a) * .14, -.68, Math.cos(a) * .14); q.rotation.set(Math.PI / 2, 0, -a, 'XYZ'); const w = new THREE.Mesh(new THREE.SphereGeometry(.028, 16, 12), M.black); w.position.set(Math.sin(a) * .28, -.73, Math.cos(a) * .28); g.add(w); }
  return g;
}

/* ---------- Schrift auf dem Filz ---------- */
const BIG = '560 % Bodoni', SM = '400 % Marcellus';
function drawBal(t, c) { const L = t.L; const s = euro(Math.round(c)); t.bal.draw((x) => t.bal.text(x, s, 0, L.bal[1] * .315, L.bal[1], BIG, tone(Math.round(c)), L.bal[2])); }
function drawCell(p, s, L) {
  p.draw((x) => { if (!s) return; const v = s.buyOut - s.buyIn, [, m, d] = s.date.split('-'), q = L.ch / .108; p.text(x, euro(v), 0, (d ? .009 : .016) * q, .045 * q, BIG, tone(v), L.cw * .88); if (d) p.text(x, `${+d}.${+m}.`, 0, .040 * q, .0245 * q, SM, SOFT); });
}
function paint(k, fresh) {    // ganzen Tisch neu beschriften; "fresh" = gerade eingetragene Session
  const t = tables[k]; if (!t) return;
  const L = t.L, l = store.list(k), a = sums(l), last = l.slice(-5), key = last.map((s) => s.id).join();
  t.time.draw((x) => t.time.text(x, time(a.min) + ' Spielzeit', 0, L.time[1] * .34, L.time[1], SM, INK, L.bal[2]));
  t.figs.draw((x) => [['Buy-in', a.in, INK], ['Buy-out', a.out, INK], ['Gewinn', a.win, a.win ? PLUS : INK], ['Verlust', a.loss, a.loss ? MINUS : INK]].forEach(([n, v, c], i) => {
    const f = L.figs[2], put = (X, y, big, sm, gap, max) => { t.figs.text(x, euro(v), X, y, big, BIG, c, max); t.figs.text(x, n, X, y + gap, sm, SM, SOFT); };
    if (L.figs[0] === 'row') put((i - 1.5) * .236, .002, .043, .0285, .034, .215);
    else if (L.figs[0] === 'grid') put((i % 2 - .5) * .42, ((i >> 1) - .5) * .155 * f + .004, .076 * f, .044 * f, .050 * f, .39);
    else put(i < 2 ? -.575 : .575, (i % 2 - .5) * .108 + .004, .054, .032, .037, .27);
  }));
  const hit = last.findIndex((s) => s.id === fresh), shift = hit === last.length - 1 && t.n === 5 && t.key !== key;
  t.cells.forEach((p, i) => {
    kill(p.u.uR); kill(p.u.uA); drawCell(p, last[i], L); p.u.uA.value = 1; p.u.uR.value = 1; kill(p.mesh.position); kill(p.mesh.rotation); p.mesh.position.x = t.slots[i].x; p.mesh.position.z = t.slots[i].z; p.mesh.rotation.y = t.slots[i].a;
    if (fresh && i === hit) { p.u.uR.value = 0; to(p.u.uR, { value: 1 }, 1.25, E.sine, .62); }
    else if (shift) { const q = t.slots[i + 1], o = t.slots[i]; if (q) { p.mesh.position.set(q.x, p.mesh.position.y, q.z); p.mesh.rotation.y = q.a; to(p.mesh.position, { x: o.x, z: o.z }, .9, E.io); to(p.mesh.rotation, { y: o.a }, .9, E.io); } }
  });
  t.ink = (t.ink || 0) + 1; t.wet = fresh ? now() + 3 : 0; t.n = last.length; t.key = key; t.bin = last;
  const go = Math.abs(t.shown.bal - a.bal) > 0 && fresh && k === game;
  kill(t.shown); if (go) { t.count = true; to(t.shown, { bal: a.bal }, 1.7, E.out, .7).then(() => { t.count = false; drawBal(t, a.bal); }); } else { t.shown.bal = a.bal; t.count = false; drawBal(t, a.bal); }
  if (k === game) { say(l, a); }
}
function say(l = store.list(game), a = sums(l)) {
  $('live').textContent = `${NAME[game]}: Balance ${euro(a.bal)}, Spielzeit ${time(a.min)}, Buy-in ${euro(a.in)}, Buy-out ${euro(a.out)}, Gewinn ${euro(a.win)}, Verlust ${euro(a.loss)}`;
  $('flatBal').textContent = euro(a.bal); $('flatBal').className = a.bal > 0 ? 'plus' : a.bal < 0 ? 'minus' : ''; $('flatTxt').textContent = time(a.min) + ' Spielzeit';
}

/* ---------- Kamera ---------- */
const fr = { z: .8, d: 3, pitch: 1.1 };
function frame(k) {           // Kragen des Dealers an die Oberkante, ganzer Tisch bis zur Bande ins Bild
  if (flat.on && flat.pages[k]) return { ...flat.pages[k].fr };
  const L = tables[k].L, h = innerHeight, as = innerWidth / h, th = Math.tan(cam.fov * Math.PI / 360), nav = document.querySelector('nav').offsetTop, o = { pitch: L.tall ? 1.26 : 1.10 };
  const top = L.tall ? 1 - 2 * (nav + 34) / h : 1, end = -1 + 2 * (L.tall ? 12 / h : .055), v = V(), y = (z, py, pz) => { cam.position.set(0, Math.sin(o.pitch) * o.d, z + Math.cos(o.pitch) * o.d); cam.lookAt(0, 0, z); cam.updateMatrixWorld(); return v.set(0, py, pz).project(cam).y; };
  for (o.d = L.W / 2 / (th * as) * (as < 1.4 && !L.tall ? .80 + .20 * (as - 1.12) / .28 : 1); o.d < 9; o.d *= 1.015) { let lo = -1, hi = 3; for (let i = 0; i < 26; i++) { o.z = (lo + hi) / 2; y(o.z, .262, .135) > top ? hi = o.z : lo = o.z; } if (y(o.z, -.05, L.B + .075) > end) break; }
  return o;
}
function fit(force) {
  const w = innerWidth, h = innerHeight; if (force !== true && fit.w === w && fit.h === h) return; fit.w = w; fit.h = h; L = tables[game].L; R.setPixelRatio(Math.min(devicePixelRatio, touch && L.tall ? flat.dpr : 2)); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = 27; cam.updateProjectionMatrix();
  document.body.classList.toggle('tall', L.tall); kill(fr); flat.pages = flat.pages || {}; bake(); view.x = OFF[game]; L = tables[game].L; Object.assign(fr, frame(game)); place(true); hot();
  const [a] = scr(-.36, .1, .1), [b] = scr(.36, .1, .1); document.querySelector('nav').style.columnGap = Math.min(b - a, innerWidth - 36 - 2 * $('tab-blackjack').offsetWidth) + 'px';
}
function place(still) {
  const d = fr.d * (1 - view.dolly * .07), px = still ? 0 : ptr.x * .045, py = still ? 0 : ptr.y * .03, t = still ? 0 : now(), sw = still || calm ? 0 : Math.sin(t * .21) * .006;
  cam.position.set(view.x + px + sw, Math.sin(fr.pitch) * d + py * .4, fr.z + Math.cos(fr.pitch) * d + py); cam.lookAt(view.x + px * .2, 0, fr.z); cam.updateMatrixWorld(); scene.fog.near = fr.d + .4; scene.fog.far = fr.d + 3.4;
}
const scr = (x, y, z) => { const v = V(OFF[game] + x, y, z).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
function put(el, pts) { const p = pts.map((q) => scr(...q)), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x = Math.max(0, Math.min(...xs)), y = Math.max(0, Math.min(...ys)); Object.assign(el.style, { transform: `translate(${x}px,${y}px)`, width: Math.min(innerWidth, Math.max(...xs)) - x + 'px', height: Math.max(...ys) - y + 'px' }); }
function hot() {
  const vx = view.x, vf = { ...fr }; view.x = OFF[game]; Object.assign(fr, frame(game)); L = tables[game].L; place(true);
  put($('hotDealer'), [[-.40, .2, -.15], [.40, .2, -.15], [-.40, 0, .655], [.40, 0, .655]]); $('hotDealer').style.top = '0';
  put($('hotBal'), [-.47, .47].flatMap((x) => [[x, 0, L.bal[0] - L.bal[1] / 2], [x, 0, L.time[0] + L.time[1]]]));
  document.querySelectorAll('.cell').forEach((b) => b.remove());
  (tables[game].bin || []).forEach((s, i) => { const b = document.createElement('button'), c = tables[game].slots[i]; b.className = 'cell'; b.setAttribute('aria-label', `Session ${s.date ? 'vom ' + dayLong(s.date) : 'ohne Datum'}, ${euro(s.buyOut - s.buyIn)}, bearbeiten`); b.onclick = () => openForm(s, b); $('hot').append(b); { const C = Math.cos(c.a), S = Math.sin(c.a); put(b, [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => [c.x + i * L.cw / 2 * C + j * L.ch / 2 * S, 0, c.z - i * L.cw / 2 * S + j * L.ch / 2 * C])); } });
  view.x = vx; Object.assign(fr, vf); place();
}
function lights(L, k = view.lamp) {
  const far = L.B - 1.365; lamp.position.set(view.x - (L.tall ? .40 : .62), 2.30 + far * .25, 1.02 + far * .30); lamp.target.position.set(view.x, 0, .66 + far * .42); lamp.angle = .62; lamp.intensity = (16 + far * 5) * k;
  rim.position.set(view.x + 1.5, 1.7, -1.5); rim.target.position.set(view.x, .1, .3); rim.intensity = 1.8 * k;
  aux.position.set(view.x + .3, 2.2, 2.6); aux.target.position.set(view.x, .1, .1); aux.intensity = .42 * k; scene.environmentIntensity = .10 + .40 * k;
}
function live(T_, t) {
  T_.dealer.update(t); const q = T_.dealer.st, c = T_.ch ??= { x: 0, z: 0, a: 0, ride: 1 }; if (c.ride) { c.x = q.x; c.z = q.z; c.a = q.turn; }
  T_.chair.position.set(c.x, 0, c.z); T_.chair.rotation.y = c.a; if (T_.count) drawBal(T_, T_.shown.bal);
}
function render(t) {
  tick(t); if (flat.on) return renderFlat(t);
  ptr.x += (ptr.tx - ptr.x) * .045; ptr.y += (ptr.ty - ptr.y) * .045; place(); lights(L);
  for (const k in tables) { const T_ = tables[k], on = Math.abs(view.x - OFF[k]) < 3.3; T_.group.visible = on; if (on) live(T_, t); }
  R.render(scene, cam);
}

/* ---------- Handy: Tisch einmal in voller Qualität malen, danach pro Bild nur noch Dealer und Schrift ----------
   Ebene 0: beweglich. Ebene 1: fest (Tisch, Boden, Chips). Ebene 2: feste Teile, die den Dealer verdecken. */
const flat = { on: false, pages: {}, dpr: 2.5 }, GAP = .16, NIGHT = new THREE.Color('#050a12');
function bake() {
  flat.on = touch && L.tall; for (const k in flat.pages) { flat.pages[k].tex.dispose(); flat.pages[k].full?.dispose(); } flat.pages = {}; $('seam').hidden = !flat.on;
  for (const k in tables) tables[k].catch.visible = flat.on;
  if (!flat.on) { scene.background = NIGHT; cam.layers.enableAll(); return; }
  if (!flat.quad) {
    flat.scene = new THREE.Scene(); flat.dummy = new THREE.Camera();
    flat.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: null }, s: { value: 0 }, z: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'uniform float s, z; varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy * z + vec2(s, 0.), 0., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main() { gl_FragColor = vec4(texture2D(t, v).rgb, 1.); }' }));
    flat.quad.frustumCulled = false; flat.scene.add(flat.quad); flat.occ = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  }
  const mark = (o, l) => { o.layers.set(o.userData.ink ? 3 : l ? 1 : 0); if (l && o.userData.occ) o.layers.enable(2); for (const c of o.children) mark(c, l && !c.userData.live); };
  for (const o of scene.children) o.isLight ? o.layers.enableAll() : mark(o, true);
  shadowSize(3072); scene.background = NIGHT; cam.layers.set(1); R.autoClear = true; const vx = view.x;
  for (const k in tables) {
    for (const n in tables) tables[n].group.visible = n === k;
    view.x = OFF[k]; const f = frame(k); Object.assign(fr, f); place(true); lights(tables[k].L, 1); R.render(scene, cam);
    const tex = grab(); flat.pages[k] = { tex, fr: f }; tables[k].felt.map.dispose();
  }
  scene.background = null; shadowSize(1024); view.x = vx; view.page = game === 'poker' ? 0 : 1; view.lamp = 1;
}
function grab(old) { const c = R.domElement, t = old || new THREE.FramebufferTexture(c.width, c.height); if (!old) { t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; } R.copyFramebufferToTexture(t); return t; }
function shadowSize(n) { lamp.shadow.mapSize.set(n, n); lamp.shadow.map?.dispose(); lamp.shadow.map = null; }
const CLIP = new THREE.Matrix4();
function renderFlat(t) {
  const z = 1 + view.dolly * .07, pg = view.page; R.autoClear = false; R.clear();
  Object.keys(OFF).forEach((k, i) => {
    const s = 2 * (i - pg) * (1 + GAP), T_ = tables[k], P = flat.pages[k]; T_.group.visible = false; if (Math.abs(s) >= 2 * z) return;
    const wet = t < (T_.wet || 0), dry = !wet && P.key === T_.ink;           // Schrift bewegt sich gerade / liegt schon im Bild
    const q = flat.quad.material.uniforms; q.t.value = dry ? P.full : P.tex; q.s.value = s; q.z.value = z; R.render(flat.scene, flat.dummy);
    for (const n in tables) tables[n].group.visible = n === k; live(T_, t);
    for (const n of ['trousers', 'shoes']) T_.dealer.parts[n].visible = !!T_.sit;
    view.x = OFF[k]; Object.assign(fr, P.fr); const dl = view.dolly; view.dolly = 0; place(true); view.dolly = dl; lights(T_.L, 1);
    cam.projectionMatrix.premultiply(CLIP.set(z, 0, 0, s, 0, z, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    R.shadowMap.autoUpdate = false;
    if (!dry) { cam.layers.set(3); R.render(scene, cam); if (!wet && s === 0 && z === 1) { P.full = grab(P.full); P.key = T_.ink; } }
    cam.layers.set(2); scene.overrideMaterial = flat.occ; R.render(scene, cam); scene.overrideMaterial = null;
    R.shadowMap.autoUpdate = true; cam.layers.set(0); R.render(scene, cam); cam.updateProjectionMatrix();
  });
  if (view.x !== OFF[game]) { view.x = OFF[game]; Object.assign(fr, flat.pages[game].fr); place(true); }
  if (flat.last !== pg) { flat.last = pg; const w = innerWidth, e = $('seam').style; e.transform = `translate3d(${(1 - pg * (1 + GAP) + GAP / 2) * w - w * .5}px,0,0)`; e.opacity = Math.min(1, 5 * Math.max(0, pg * (1 - pg))); }
}
// Fällt die Bildrate trotzdem, wird die Auflösung einmal gesenkt statt zu ruckeln
const beat = { t: 0, n: 0, slow: 0 };
function pace(ms) { const d = ms - beat.t; beat.t = ms; if (!flat.on || d > 200 || busy || drag) return; beat.n++; if (d > 21) beat.slow++; if (beat.n >= 150) { if (beat.slow > 50 && flat.dpr > 1.5) { flat.dpr -= .5; fit(true); } beat.n = beat.slow = 0; } }

function loop(ms) { requestAnimationFrame(loop); if (!document.hidden) { render(now()); pace(ms || 0); } }
window.__app = { flat, bake, draw: () => R.render(scene, cam), render: (t) => { window.__clock = t; render(t); }, tables, view, get cam() { return cam; }, store };

/* ---------- Dealer ---------- */
const D = () => tables[game].dealer.st;
const REST = { x: 0, y: 0, z: 0, lean: 0, yaw: 0, turn: 0, lap: 1, Lon: 1, Ron: 1, attn: 0, Lx: 0, Ly: 0, Lz: 0, Rx: 0, Ry: 0, Rz: 0, Lcurl: 0, Rcurl: 0, Lyaw: 0, Ryaw: 0, Lroll: 0, Rroll: 0, tapL: 0, tapR: 0, FLx: .13, FLy: 0, FLz: .34, FLa: .1, FRx: -.13, FRy: 0, FRz: .28, FRa: -.1 };
async function sitDown(k, lead = .62, hold) {
  const T_ = tables[k], s = T_.dealer.st, q = Math.PI / 2, zs = -.17; kill(s); T_.sit = true;
  // Er steht seitlich vor dem Stuhl, die rechte Schulter zum Tisch
  T_.ch = { x: 0, z: zs, a: q, ride: 0 };
  Object.assign(s, REST, { x: .43, y: .418, z: zs, turn: q, lap: 0, Lon: 0, Ron: 0, lean: .03, Rx: .375, Rz: -.170, Ry: .004, Ryaw: 1.25, FLx: .43, FLz: zs - .11, FLa: q + .08, FRx: .47, FRz: zs + .10, FRa: q - .10 });
  if (hold) return;
  const step = (f, x, z, a, dur, at) => { to(s, { ['F' + f + 'x']: x, ['F' + f + 'z']: z, ['F' + f + 'a']: a }, dur, E.sine, at); to(s, { ['F' + f + 'y']: .055 }, dur * .45, E.sine, at); to(s, { ['F' + f + 'y']: 0 }, dur * .5, E.sine, at + dur * .48); };
  // 1. Hand an die Tischkante, Hüfte zurück, Oberkörper vor, dann erst absenken
  const a = lead; to(s, { Ron: 1 }, .62, E.lin, Math.max(0, a - .10)); to(s, { lean: .70 }, .62, E.sine, a); to(s, { x: .02 }, 1.02, E.sine, a + .02); to(s, { y: 0 }, .92, E.io, a + .16); to(s, { lap: 1 }, .7, E.sine, a + .55);
  to(s, { lean: -.05 }, .62, E.sine, a + .74); to(s, { y: -.012 }, .11, E.sine, a + 1.09); to(s, { y: 0, x: 0 }, .26, E.sine, a + 1.20); to(s, { lean: .02 }, .3, E.sine, a + 1.37);
  // 2. Mit dem Stuhl zum Tisch drehen, Füße setzen nach
  const b = a + 1.50; to(s, { x: 0 }, .01, E.lin, b).then(() => { if (T_.ch) T_.ch.ride = 1; }); to(s, { turn: 0 }, .95, E.sine, b); to(s, { z: -.29 }, .80, E.sine, b); to(s, { yaw: -.10 }, .35, E.sine, b); to(s, { yaw: 0 }, .6, E.sine, b + .40);
  to(s, { Rx: .02, Rz: -.135, Ryaw: .10 }, .95, E.sine, b); to(s, { Ry: .048 }, .32, E.sine, b); to(s, { Ry: .004 }, .36, E.sine, b + .56); step('R', .02, .12, .55, .36, b + .02); step('L', .22, .10, .45, .38, b + .30); step('R', -.13, .10, -.06, .34, b + .60);
  // 3. In zwei Zügen heranrollen, linke Hand kommt dazu
  const c = b + .98; to(s, { lean: .10 }, .22, E.sine, c - .04); to(s, { z: -.13 }, .42, E.out, c); to(s, { lean: -.015 }, .26, E.sine, c + .20); step('L', .13, .26, .1, .34, c + .10);
  to(s, { lean: .075 }, .2, E.sine, c + .46); to(s, { z: 0 }, .52, E.out, c + .50); to(s, { lean: 0 }, .55, E.sine, c + .70); step('R', -.13, .28, -.1, .34, c + .50); to(s, { FLz: .34 }, .4, E.sine, c + .60);
  to(s, { Rx: 0, Rz: 0, Ryaw: 0, Ry: 0 }, .62, E.sine, c + .42); await to(s, { Lon: 1 }, .86, E.lin, c + .34);
  T_.sit = false; if (k === game) tapFingers('R', .15);
}
function tapFingers(h, delay = 0) { const s = D(); s['tap' + h] = 0; to(s, { ['tap' + h]: 1 }, .8, E.lin, delay).then(() => { s['tap' + h] = 0; }); }
function flick() {            // Karte zuschieben
  const s = D(); if (tables[game].sit) return; to(s, { Lx: -.045, Lz: .045, Ly: .028, Lyaw: -.18, Lcurl: .28, lean: .05 }, .30, E.soft).then(() => to(s, { Lx: -.01, Lz: .135, Ly: .014, Lyaw: -.05, Lcurl: -.05 }, .24, E.out)).then(() => to(s, { Lx: 0, Lz: 0, Ly: 0, Lyaw: 0, Lcurl: 0, lean: 0 }, .85, E.io, .12));
}
function acknowledge() {      // offene Hand zum Feld, dann zurück
  const s = D(); if (tables[game].sit) return; to(s, { Rx: .05, Rz: .10, Ry: .030, Ryaw: -.22, Rroll: -.35, lean: .045 }, .65, E.io, .25).then(() => to(s, { Rx: 0, Rz: 0, Ry: 0, Ryaw: 0, Rroll: 0, lean: 0 }, .9, E.io, .85));
}
async function idle() {
  for (;;) { await wait(5 + Math.random() * 7); if (document.hidden || busy || tables[game].sit || document.body.classList.contains('open') || calm) continue; const s = D(), r = Math.random();
    if (r < .45) tapFingers(r < .2 ? 'L' : 'R');
    else if (r < .75) { to(s, { Lx: -.030, Rx: .036, Lz: .012, Rz: .012, Lcurl: .10, Rcurl: .10 }, .7, E.io).then(() => to(s, { Lx: 0, Rx: 0, Lz: 0, Rz: 0, Lcurl: 0, Rcurl: 0 }, .9, E.io, .5)); }   // Deck geraderücken
    else to(s, { yaw: (Math.random() - .5) * .09 }, 1.4, E.io).then(() => to(s, { yaw: 0 }, 1.8, E.io, .8)); }
}
$('hotDealer').addEventListener('pointerenter', () => ready && to(D(), { attn: 1 }, .6)); $('hotDealer').addEventListener('pointerleave', () => ready && to(D(), { attn: 0 }, .8));

/* ---------- Reiter ---------- */
async function go(k, jump, swipe) {
  if (k === game && !jump) return; const id = jump ? 0 : ++busy; game = k;
  for (const n in NAME) { $('tab-' + n).setAttribute('aria-selected', n === k); $('tab-' + n).tabIndex = n === k ? 0 : -1; } say();
  try { localStorage.setItem('spieltisch.tisch', k); } catch { /* egal */ }
  if (!ready) { busy = 0; return; } hot(); if (jump) { view.x = OFF[k]; view.page = k === 'poker' ? 0 : 1; return; }
  if (flat.on) { if (calm) Object.assign(tables[k].dealer.st, REST); else sitDown(k, swipe ? .22 : .34); kill(view); await to(view, { page: k === 'poker' ? 0 : 1 }, swipe ? .48 : .85, swipe ? E.out : E.io); if (busy === id) busy = 0; return; }
  if (calm) Object.assign(tables[k].dealer.st, REST); else sitDown(k); to(view, { lamp: .42 }, .55, E.sine); to(view, { lamp: 1 }, .9, E.sine, .75); { const v = { ...fr }, f = frame(k); Object.assign(fr, v); place(); to(fr, f, 1.5, E.io); } await to(view, { x: OFF[k] }, 1.5, E.io); if (busy === id) { busy = 0; hot(); }
}
for (const n in NAME) $('tab-' + n).onclick = () => go(n);
document.querySelector('nav').onkeydown = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = e.key === 'ArrowRight' ? 'blackjack' : 'poker'; go(n); $('tab-' + n).focus(); } };

/* Wischen: der Tisch folgt dem Finger */
let drag = null;
addEventListener('touchstart', (e) => { drag = null; if (e.touches.length > 1 || !ready || document.body.classList.contains('open') || flying) return; const p = e.touches[0]; drag = { x: p.clientX, y: p.clientY, t: e.timeStamp, lx: p.clientX, v: 0, on: false }; }, { passive: true });
addEventListener('touchmove', (e) => {
  if (!drag) return; const p = e.touches[0], dx = p.clientX - drag.x, dy = p.clientY - drag.y;
  if (!drag.on) { if (Math.abs(dx) < 9 && Math.abs(dy) < 9) return; if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; } drag.on = true; drag.x = p.clientX; drag.other = game === 'poker' ? 'blackjack' : 'poker'; if (flat.on) { kill(view); drag.base = view.page; if (!calm && !busy) sitDown(drag.other, 0, true); } return; }
  drag.v = .6 * drag.v + .4 * (p.clientX - drag.lx) / Math.max(1, e.timeStamp - drag.t); drag.lx = p.clientX; drag.t = e.timeStamp;
  if (flat.on) { let q = drag.base - dx / innerWidth / (1 + GAP); q = q < 0 ? q * .28 : q > 1 ? 1 + (q - 1) * .28 : q; view.page = q; }
}, { passive: true });
const drop = () => {
  const d = drag; drag = null; if (!d?.on) return; swiped = performance.now(); const dx = d.lx - d.x, dir = game === 'poker' ? -1 : 1, far = dx * dir > innerWidth * .24 || d.v * dir > .35;
  if (far && d.v * dir > -.15) go(d.other, false, true); else if (flat.on) to(view, { page: game === 'poker' ? 0 : 1 }, .42, E.out);
};
let swiped = -1e4; addEventListener('touchend', drop); addEventListener('touchcancel', drop);
addEventListener('click', (e) => { if (performance.now() - swiped < 350) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ---------- Karte ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, date = (s) => { const [y, m, d] = s.split('-'); return new Date(y, m - 1, d, 12); };
const dayLong = (s) => date(s).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
const dayShort = (s, month = 'long') => { const n = new Date(), y = new Date(); y.setDate(y.getDate() - 1); if (s === iso(n)) return 'Heute'; if (s === iso(y)) return 'Gestern'; const d = date(s); return d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month, ...(d.getFullYear() !== n.getFullYear() && { year: 'numeric' }) }); };
const turn = document.querySelector('#card .turn'), card = $('card');
let cur = null, touched = false, back = null, calM = null, flying = false;

function setDay(s) { if (s > iso(new Date())) return; cur.date = s; $('dayText').textContent = s ? dayShort(s, 'short') : 'Ohne Datum'; $('dayText').classList.toggle('off', !s); for (const i of ['prev', 'next', 'noDay']) $(i).hidden = !s; $('next').disabled = s >= iso(new Date()); if ($('cal').classList.contains('on')) drawCal(); }
const step = (n) => { touched = true; const d = date(cur.date); d.setDate(d.getDate() + n); calM = null; setDay(iso(d)); };
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
$('noDay').onclick = () => { touched = true; setDay(''); $('cal').classList.remove('on'); $('dayText').setAttribute('aria-expanded', false); draft(); };
$('dayText').onclick = () => { if (!cur.date) { setDay(iso(new Date())); touched = true; } const o = $('cal').classList.toggle('on'); $('dayText').setAttribute('aria-expanded', o); if (o) { calM = null; drawCal(); } };
function drawCal() {
  const m = calM || date(cur.date || iso(new Date())), y = m.getFullYear(), mo = m.getMonth(), first = (new Date(y, mo, 1).getDay() + 6) % 7, n = new Date(y, mo + 1, 0).getDate(), today = iso(new Date()), box = $('cal').firstElementChild;
  box.innerHTML = `<button type="button" data-m="-1" aria-label="Vorheriger Monat">‹</button><strong style="grid-column:2/7">${m.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</strong><button type="button" data-m="1" aria-label="Nächster Monat" ${iso(new Date(y, mo + 1, 1)) > today ? 'disabled' : ''}>›</button>` + ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => `<span>${d}</span>`).join('') + Array.from({ length: n }, (_, i) => { const s = iso(new Date(y, mo, i + 1)); return `<button type="button" data-d="${s}" ${i ? '' : `style="grid-column:${first + 1}"`} ${s > today ? 'disabled' : ''} aria-pressed="${s === cur.date}">${i + 1}</button>`; }).join('');
}
$('cal').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { const m = calM || date(cur.date); calM = new Date(m.getFullYear(), m.getMonth() + +b.dataset.m, 1, 12); drawCal(); } else { touched = true; setDay(b.dataset.d); $('cal').classList.remove('on'); $('dayText').setAttribute('aria-expanded', false); } };

const vals = () => ({ min: (parseInt($('hrs').value) || 0) * 60 + (parseInt($('mins').value) || 0), a: money($('bin').value), b: money($('bout').value) });
function result() { const { a, b } = vals(), r = $('res'), v = (b ?? 0) - (a ?? 0), none = a === null && b === null; r.textContent = none ? '0€' : euro(v); r.className = none || !v ? '' : v > 0 ? 'plus' : 'minus'; r.style.opacity = none ? .34 : 1; r.style.fontSize = r.textContent.length > 9 ? '42px' : ''; for (const i of ['bin', 'bout']) { const p = $(i).parentElement; p.style.fontSize = ''; const f = getComputedStyle($(i)); rule.font = f.font; const w = rule.measureText($(i).value || '0').width * 1.04 + 4, room = p.clientWidth - 34, q = room > 0 ? Math.min(1, room / w) : 1; p.style.fontSize = 36 * q + 'px'; $(i).style.width = Math.ceil(w * q) + 2 + 'px'; } }
const rule = document.createElement('canvas').getContext('2d');
$('form').addEventListener('input', (e) => { touched = true; if (e.target.id === 'hrs' || e.target.id === 'mins') e.target.value = e.target.value.replace(/\D/g, ''); else e.target.value = e.target.value.replace(/[^\d.,]/g, ''); result(); draft(); });

// Flug der Karte: vom Dealer zu dir und zurück auf den Filz
const fly = { x: 0, y: 0, s: 1, ry: 0, rx: 0, rz: 0, o: 1 };
const lay = () => { turn.style.transform = `translate3d(${fly.x}px,${fly.y}px,0) scale(${fly.s}) rotateX(${fly.rx}deg) rotateZ(${fly.rz}deg) rotateY(${fly.ry}deg)`; turn.style.opacity = fly.o; };
function anim(from, end, ms, ease) {
  Object.assign(fly, from); lay(); if (calm) { Object.assign(fly, end); lay(); return Promise.resolve(); }
  return new Promise((r) => { const t0 = performance.now(), a = { ...fly }; const f = (t) => { const u = Math.min(1, Math.max(0, (t - t0) / ms)); for (const k in end) fly[k] = a[k] + (end[k] - a[k]) * (ease[k] || ease.all)(u); lay(); u < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });
}
const spot = (x, z, w) => { if (!ready) return { x: 0, y: innerHeight * .4, s: .2 }; const [a, b] = scr(x, 0, z), [c] = scr(x + w, 0, z); return { x: a - innerWidth / 2, y: b - innerHeight / 2, s: (c - a) / card.offsetWidth }; };
async function show(from) {
  if (flying) return; flying = true; back = from; document.body.classList.add('open'); card.style.visibility = 'visible'; document.querySelector('.front').scrollTop = 0;
  if (ready) { flick(); to(view, { dolly: 1 }, 1.3, E.io); }
  const p = spot(.03, .60, .075);
  await anim({ ...p, ry: 180, rx: 34, rz: 8, o: ready ? 0 : 1 }, { x: 0, y: 0, s: 1, ry: 0, rx: 0, rz: 0, o: 1 }, 1050, { all: E.io, o: (t) => Math.min(1, t * 9), ry: (t) => E.io(Math.min(1, Math.max(0, (t - .12) / .88))), y: (t) => E.io(t) });
  turn.style.transform = 'none'; flying = false;
  if (!$('form').hidden && !touch) $('bin').focus({ preventScroll: true }); else (document.querySelector('.front button:not([hidden])') || card).focus?.({ preventScroll: true });
}
async function hide(toSlot) {
  if (flying) return; flying = true; document.body.classList.remove('open'); if (ready) to(view, { dolly: 0 }, 1.2, E.io);
  const p = toSlot ? spot(toSlot.x, toSlot.z, .115) : spot(.0, .56, .06);
  await anim({}, { ...p, ry: 180, rx: 30, rz: toSlot ? 0 : -7, o: 0 }, toSlot ? 950 : 780, { all: E.io, o: (t) => t > .80 ? (t - .80) / .20 : 0 });
  card.style.visibility = 'hidden'; flying = false; draft(true); hot(); (back?.isConnected ? back : $('hotDealer')).focus({ preventScroll: true }); $('hotDealer').blur();
}
function mode(form) { $('form').hidden = !form; $('ledger').hidden = form; $('ledger').style.display = form ? 'none' : ''; $('form').style.display = form ? '' : 'none'; }
function fill(s) {
  cur = s ? { ...s } : { game, date: iso(new Date()) }; touched = false; mode(true); $('cal').classList.remove('on'); $('dayText').setAttribute('aria-expanded', false);
  $('cardTitle').textContent = NAME[cur.game]; $('save').textContent = s ? 'Speichern' : 'Eintragen'; const d = $('del'); d.hidden = !s; d.style.display = s ? '' : 'none'; d.className = 'del'; d.textContent = 'Löschen';
  const f = (c) => euro(c).replace('€', ''); $('hrs').value = s ? Math.floor(s.minutes / 60) || '' : ''; $('mins').value = s ? s.minutes % 60 || '' : ''; $('bin').value = s ? f(s.buyIn) : ''; $('bout').value = s ? f(s.buyOut) : ''; setDay(cur.date); result();
}
function openForm(s, from) { if (flying) return; fill(s); show(from); }
$('hotDealer').onclick = () => { if (!busy) openForm(null, $('hotDealer')); };
$('form').onsubmit = (e) => {
  e.preventDefault(); const { min, a, b } = vals();
  if (a === null && b === null) { const m = document.querySelector('.money'); m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); $('bin').focus(); return; }
  const today = iso(new Date()), s = { game: cur.game, date: !cur.id && !touched ? today : cur.date, minutes: min, buyIn: a ?? 0, buyOut: b ?? 0, made: cur.made || Date.now() }, id = store.put(cur.id, s), l = store.list(game).slice(-5), i = l.findIndex((q) => q.id === id);
  hide(i >= 0 ? tables[game]?.slots[i] : null); if (ready) { acknowledge(); setTimeout(() => paint(game, id), calm ? 0 : 420); } else say();
};
$('del').onclick = (e) => { const d = e.currentTarget; if (!d.classList.contains('sure')) { d.classList.add('sure'); d.textContent = 'Wirklich löschen?'; return; } store.del(cur.id); hide(); if (ready) paint(game); else say(); };

$('hotBal').onclick = () => {
  if (busy || flying) return;   mode(false); $('paste').hidden = true; $('load').textContent = 'Daten einfügen'; const l = store.list(game).reverse(), all = sums(store.list()), b = $('both'); $('cardTitle').textContent = NAME[game];
  b.replaceChildren('Beide Tische zusammen', Object.assign(document.createElement('b'), { textContent: euro(all.bal), className: all.bal > 0 ? 'plus' : all.bal < 0 ? 'minus' : '' }));
  $('empty').hidden = !!l.length; $('empty').style.display = l.length ? 'none' : '';
  $('book').replaceChildren(...l.map((s) => { const li = document.createElement('li'), q = document.createElement('button'), v = s.buyOut - s.buyIn, el = (t, x, c) => Object.assign(document.createElement(t), { textContent: x, className: c || '' }); q.append(el('span', s.date ? dayShort(s.date) : 'Ohne Datum'), el('b', euro(v), v > 0 ? 'plus' : v < 0 ? 'minus' : ''), el('small', (s.minutes ? time(s.minutes) + ', ' : '') + `${euro(s.buyIn)} rein, ${euro(s.buyOut)} raus`)); q.onclick = () => flip(s); li.append(q); return li; }));
  show($('hotBal'));
};
async function flip(s) { if (flying) return; flying = true; await anim({ x: 0, y: 0, s: 1, rx: 0, rz: 0, ry: 0, o: 1 }, { ry: 90, s: .96 }, 260, { all: (t) => t * t }); fill(s); await anim({ ry: -90 }, { ry: 0, s: 1 }, 420, { all: E.out }); turn.style.transform = 'none'; flying = false; }
document.querySelector('.back').append(cardArt(640));
/* Sicherung: alles als Text kopieren, in der eigenständigen App auch wieder einfügen */
$('copy').onclick = async (e) => { const b = e.currentTarget, t = store.dump(); try { await navigator.clipboard.writeText(t); b.textContent = 'Kopiert'; } catch { $('paste').hidden = false; $('paste').value = t; $('paste').select(); b.textContent = 'Text markiert'; } setTimeout(() => { b.textContent = 'Daten kopieren'; }, 2200); };
$('load').onclick = () => { const p = $('paste'); if (p.hidden) { p.hidden = false; p.value = ''; p.focus(); $('load').textContent = 'Übernehmen'; return; } const n = store.merge(p.value); if (n === null) { p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake'); return; } p.hidden = true; $('load').textContent = 'Daten einfügen'; hide(); if (ready) { paint('poker'); paint('blackjack'); } say(); };
$('dim').onclick = () => hide(); addEventListener('keydown', (e) => {
  if (!document.body.classList.contains('open')) return; if (e.key === 'Escape') hide();
  if (e.key === 'Tab') { const f = [...card.querySelectorAll('button,input')].filter((x) => x.offsetParent && !x.disabled), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0]?.focus(); } }
});
if (!touch && !calm) addEventListener('pointermove', (e) => { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; });

/* ---------- Entwurf über einen Seiten-Neuladen retten ---------- */
let dr = null; function draft(clear) { dr = clear ? null : { game, id: cur.id, made: cur.made, date: cur.date, v: ['hrs', 'mins', 'bin', 'bout'].map((i) => $(i).value) }; }
window.claude?.hot?.snapshot?.(() => ({ dr }));
function restore(d) { if (!d?.dr || document.body.classList.contains('open')) return; const q = d.dr; go(q.game, true); const old = q.id && store.list().find((s) => s.id === q.id); openForm(old || null, $('hotDealer')); ['hrs', 'mins', 'bin', 'bout'].forEach((i, n) => { $(i).value = q.v[n]; }); setDay(q.date); touched = true; result(); draft(); }

/* ---------- Start ---------- */
(async () => {
  try { const g = localStorage.getItem('spieltisch.tisch'); if (NAME[g]) game = g; } catch { /* egal */ }
  go(game, true); await Promise.all([document.fonts.load('500 40px Bodoni', '0€'), document.fonts.load('40px Marcellus', 'aä')]);
  store.start(() => { if (ready) { paint('poker'); paint('blackjack'); hot(); } else say(); });
  try { await init(); view.x = OFF[game]; view.lamp = calm ? 1 : 0; fit(); if (!flat.on) to(view, { lamp: 1 }, 2.4, E.sine, .15); if (!window.__hold && !calm) idle(); }
  catch (e) { console.error(e); ready = false; document.body.classList.add('nogl'); Object.assign($('hotDealer').style, { width: '100%', height: '40%', top: '60px' }); $('hint').textContent = 'Der 3D-Tisch lässt sich hier nicht darstellen. Oben antippen, um eine Session einzutragen.'; say(); }
  $('curtain').classList.add('up'); setTimeout(() => $('curtain').remove(), 1800);
  window.claude?.hot?.ready?.(restore);
})();
