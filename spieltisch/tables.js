// Zwei Tische, gebaut aus Umrisslinie + Querschnitt. Einheit: Meter, Filz liegt auf y = 0.
import * as THREE from './lib/three.module.min.js';
import * as T from './textures.js';

const V2 = THREE.Vector2, PI = Math.PI;

// Querschnitt entlang einer Linie ziehen. prof: [quer, hoch], Enden optional rund auslaufend
function sweep(path, prof, { closed = false, cap = 0, uv = 5 } = {}) {
  const n = path.length, m = prof.length, pos = [], uvs = [], idx = [];
  const len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  const L = len[n - 1] + (closed ? path[0].distanceTo(path[n - 1]) : 0);
  const pl = [0]; for (let j = 1; j < m; j++) pl.push(pl[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
  const N = closed ? n + 1 : n;
  for (let q = 0; q < N; q++) {
    const i = q % n, a = path[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty), nx = ty / l, ny = -tx / l;
    const s = q === n ? L : len[i], e = cap ? Math.min(s, L - s) : 9, k = cap && e < cap ? Math.sqrt(Math.max(0, 1 - (1 - e / cap) ** 2)) : 1;
    for (let j = 0; j < m; j++) {
      pos.push(path[i].x + nx * prof[j][0] * k, prof[j][1] * (prof[j][1] > 0 ? k : 1), path[i].y + ny * prof[j][0] * k);
      uvs.push(s * uv, pl[j] * uv);
    }
  }
  for (let q = 0; q < N - 1; q++) for (let j = 0; j < m - 1; j++) { const a = q * m + j, b = a + m; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (closed) { const N3 = g.attributes.normal; for (let j = 0; j < m; j++) { const o = (N - 1) * m + j, v = new THREE.Vector3().fromBufferAttribute(N3, j).add(new THREE.Vector3().fromBufferAttribute(N3, o)).normalize(); N3.setXYZ(j, v.x, v.y, v.z); N3.setXYZ(o, v.x, v.y, v.z); } }
  return g;
}
function resample(pts, d) {
  const out = [pts[0].clone()]; let r = d;
  for (let i = 1; i < pts.length; i++) { let a = pts[i - 1]; const b = pts[i]; let l = a.distanceTo(b); while (l >= r) { a = a.clone().lerp(b, r / l); out.push(a); l = a.distanceTo(b); r = d; } r -= l; }
  return out;
}
const offset = (p, o) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = a.distanceTo(b); return new V2(q.x + (b.y - a.y) / l * o, q.y - (b.x - a.x) / l * o); });

// Umrisse. Laufrichtung so, dass "quer > 0" nach außen zeigt.
export const Z0 = .205;                       // Tischkante am Dealer
// Maße in Metern, quer (Rechner) und hochkant (Handy)
export function layout(aspect, kind) {
  const tall = aspect < 1.12, poker = kind === 'poker', five = (f) => [-2, -1, 0, 1, 2].map(f);
  if (!tall) return poker
    ? { tall, W: 2.62, hw: 1.195, B: 1.365, fw: 2.6, fd: 1.34, spade: [.712, .098], bal: [.860, .178, .92], time: [.972, .041], figs: ['row', 1.056], cw: .156, ch: .108, cells: five((i) => ({ x: i * .182, z: 1.172, a: 0 })) }
    : { tall, W: 2.46, hw: 1.13, B: 1.62, ab: [1.13, 1.30], fw: 2.5, fd: 1.58, spade: [.700, .088], bal: [.822, .160, .74], time: [.916, .040], figs: ['sides', .770], band: { cz: -.08, R: 1.132, k: 1, half: .56 }, cw: .148, ch: .112, cells: five((i) => { const a = i * .182; return { x: Math.sin(a) * 1.440, z: -.08 + Math.cos(a) * 1.440, a }; }) };
  // Handy: dieselben klassischen Formen, im gleichen Verhältnis vergrößert. Die Seiten laufen aus dem Bild.
  const three = (f) => [[-1, 0], [0, 0], [1, 0], [-.5, 1], [.5, 1]].map(f);
  if (poker) return { tall, W: 1.0, hw: 1.782, B: 1.92, fw: 3.8, fd: 1.90, spade: [.750, .120], bal: [.940, .220, .90], time: [1.092, .058], figs: ['grid', 1.290, 1], cw: .270, ch: .145, cells: three(([i, j]) => ({ x: i * .292, z: 1.543 + j * .163, a: 0 })) };
  return { tall, W: 1.0, hw: 1.40, B: 1.95, ab: [1.394, 1.603], fw: 3.0, fd: 1.93, spade: [.708, .088], bal: [.850, .182, .90], time: [.964, .050], figs: ['grid', 1.112, .76], band: { cz: .348, R: 1.0, k: .85, half: .44 }, cw: .255, ch: .126, cells: three(([i, j]) => { const a = i * .226, q = 1.224 + j * .144; return { x: Math.sin(a) * q, z: .342 + Math.cos(a) * q, a }; }) };
}
function pokerLine(L) {
  const { hw, B } = L, T0 = Z0 + .03, r = (B - T0) / 2, p = [], gap = .455, half = [];
  { for (let x = gap; x <= hw - r; x += .01) half.push([x, T0]); for (let i = 0; i <= 90; i++) { const t = -PI / 2 + i / 90 * PI / 2; half.push([hw - r + Math.cos(t) * r, T0 + r + Math.sin(t) * r]); } }
  for (let i = 0; i <= 90; i++) { const t = i / 90 * PI / 2; half.push([hw - r + Math.cos(t) * r, B - r + Math.sin(t) * r]); }
  for (let x = hw - r - .01; x > 0; x -= .01) half.push([x, B]);
  half.forEach((q) => p.push(new V2(...q))); half.reverse().forEach((q) => p.push(new V2(-q[0], q[1]))); return p;
}
function bjLine(L) {
  const p = [], [a, b] = L.ab, z = L.B - b, s0 = Z0 + .012, e = .94, n = Math.max(6, Math.round((z - s0) / .01));
  for (let i = 0; i < n; i++) p.push(new V2(a, s0 + (z - s0) * i / n));
  for (let i = 0; i <= 260; i++) { const t = i / 260 * PI, c = Math.cos(t), s = Math.sin(t); p.push(new V2(a * Math.sign(c) * Math.abs(c) ** e, z + b * s ** e)); }
  for (let i = n - 1; i >= 0; i--) p.push(new V2(-a, s0 + (z - s0) * i / n));
  return p;
}
// Innenlinie, die am Dealerplatz sauber um das Polster herum in die Tischkante läuft
function inner(line, o, wrap) {
  const p = resample(offset(line, -o), .006); if (!wrap) return p;
  const tail = (q0, q1) => {
    const d = q0.clone().sub(q1).normalize(), out = [];
    if (Math.abs(d.y) < .3) { const r = .050 + (o - .077), sx = Math.sign(d.x), cy = q0.y - r; for (let i = 1; i <= 24; i++) { const t = i / 24 * PI / 2; out.push(new V2(q0.x + sx * Math.sin(t) * r, cy + Math.cos(t) * r)); } for (let z = cy - .004; z > Z0 + .008; z -= .004) out.push(new V2(q0.x + sx * r, z)); }
    else for (let i = 1; q0.y + d.y * i * .004 > Z0 + .008; i++) out.push(new V2(q0.x + d.x * i * .004, q0.y + d.y * i * .004));
    return out;
  };
  return [...tail(p[0], p[3]).reverse(), ...p, ...tail(p[p.length - 1], p[p.length - 4])];
}

export function buildMaterials() {
  const le = T.leather(), wd = T.wood(), ft = T.felt();
  const leather = new THREE.MeshPhysicalMaterial({ map: le.map, normalMap: le.normal, normalScale: new V2(.5, .5), roughness: .44, clearcoat: .32, clearcoatRoughness: .36, envMapIntensity: 1.5, sheen: .15, sheenRoughness: .5, sheenColor: new THREE.Color('#a05a34') });
  const walnut = new THREE.MeshPhysicalMaterial({ map: wd, roughness: .36, clearcoat: .8, clearcoatRoughness: .16 });
  const black = new THREE.MeshPhysicalMaterial({ color: '#010202', roughness: .4, specularIntensity: .22, clearcoat: .35, clearcoatRoughness: .05 });
  const thread = new THREE.MeshStandardMaterial({ color: '#8a6040', roughness: .7 });
  const steel = new THREE.MeshStandardMaterial({ color: '#4a5056', metalness: 1, roughness: .34 });
  return { leather, walnut, black, thread, steel, felt: ft.normal, fuzz: ft.fuzz };
}

const PAD = (() => {                            // Lederpolster mit zwei Nahtrillen
  const w = .062, h = .036, p = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64, a = PI * t, c = -Math.cos(a), s = Math.sin(a);
    let x = w * Math.sign(c) * Math.abs(c) ** .82, y = h * s ** .56 - .003;
    for (const g of [.205, .795]) y -= .0034 * Math.exp(-(((t - g) / .014) ** 2));
    p.push([x, y]);
  }
  p.push([.055, -.012]); p.unshift([-.056, -.012]); return p;
})();
const seamAt = (t) => { const j = Math.round(t * 64) + 1; return PAD[j]; };

let cloud = null;
function printFelt(kind, line, slots, L) {         // Grundfarbe, Lichtabfall zum Rand und feiner Aufdruck
  const S = L.tall ? 1250 : 1400, W = Math.round(L.fw * S), H = Math.round(L.fd * S), c = T.canvas(W, H), x = c.getContext('2d'), X = (v) => (v + L.fw / 2) * S, Y = (v) => (v - Z0 + .02) * S, poker = kind === 'poker';
  if (!cloud) { cloud = T.canvas(256, 256); const q = cloud.getContext('2d'), im = q.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const k = 226 + 52 * T.fbm((i % 256) / 21.3, (i >> 8) / 21.3, 12, 4); im.data.set([k, k, k, 255], i * 4); } q.putImageData(im, 0, 0); }
  x.fillStyle = poker ? '#0d5643' : '#102c57'; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'multiply'; x.imageSmoothingQuality = 'high'; const cs = Math.min(W, H); for (let i = 0; i < W; i += cs) for (let j = 0; j < H; j += cs) x.drawImage(cloud, i, j, cs, cs); x.globalCompositeOperation = 'source-over';
  const trace = (p) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(X(q.x), Y(q.y)) : x.moveTo(X(q.x), Y(q.y))); };
  x.lineJoin = x.lineCap = 'round';                       // Kontaktschatten an der Bande: Kreise statt Weichzeichner, läuft auch in Safari
  { const m = .1, q = T.canvas(W * m, H * m), y = q.getContext('2d'); y.lineJoin = y.lineCap = 'round'; y.scale(m, m); for (let i = 0; i < 26; i++) { const u = i / 25; y.beginPath(); line.forEach((p, k) => k ? y.lineTo(X(p.x), Y(p.y)) : y.moveTo(X(p.x), Y(p.y))); y.lineWidth = (.46 - .26 * u ** .6) * S; y.strokeStyle = `rgba(1,6,10,${.018 + .055 * u * u})`; y.stroke(); } x.drawImage(q, 0, 0, W, H); }
  const ink = (a) => `rgba(236,230,214,${a})`;
  x.strokeStyle = ink(.46); trace(inner(line, .110, poker)); x.lineWidth = .0024 * S; x.stroke(); trace(inner(line, .1165, poker)); x.lineWidth = .0011 * S; x.stroke();
  x.lineWidth = .0020 * S;
  for (const s of L.cells) { x.save(); x.translate(X(s.x), Y(s.z)); x.rotate(-s.a); x.beginPath(); x.roundRect(-L.cw / 2 * S, -L.ch / 2 * S, L.cw * S, L.ch * S, .011 * S); x.stroke(); x.restore(); }
  if (L.band) {                                           // klassischer Aufdruck im Bogen
    const { cz, R, k, half } = L.band, arc = (str, r, size, font, col, sp = 0, mid) => {
      const z = size * S / 40; x.save(); x.font = font; if (mid) r += x.measureText('H').actualBoundingBoxAscent * z / S / 2; /* Versalhöhe genau in die Kastenmitte */ x.fillStyle = col; x.textAlign = 'center'; const w = [...str].map((q) => (x.measureText(q).width + sp) * z / S), all = w.reduce((p, q) => p + q, 0); let t = -all / 2;
      [...str].forEach((q, i) => { const a = (t + w[i] / 2) / r; t += w[i]; x.save(); x.translate(X(Math.sin(a) * r), Y(cz + Math.cos(a) * r)); x.rotate(-a); x.scale(z, z); x.fillText(q, 0, 0); x.restore(); }); x.restore();
    };
    const rail = (r, w) => { x.beginPath(); x.arc(X(0), Y(cz), r * S, PI / 2 - half, PI / 2 + half); x.lineWidth = w * S; x.stroke(); }, r0 = R + .070 * k, r1 = R + .152 * k;
    rail(r0, .0011); rail(r0 + .006, .0022); rail(r1, .0022); rail(r1 + .006, .0011);
    for (const s of [-1, 1]) { const a = half * s; x.beginPath(); x.moveTo(X(Math.sin(a) * r0), Y(cz + Math.cos(a) * r0)); x.lineTo(X(Math.sin(a) * (r1 + .006)), Y(cz + Math.cos(a) * (r1 + .006))); x.lineWidth = .0020 * S; x.stroke(); }
    arc('BLACKJACK PAYS 3 TO 2', R, .062 * k, '700 40px Bodoni', ink(.62), 2.5);
    arc('Dealer must stand on 17 and must draw to 16', R + .048 * k, .039 * k, '500 40px Bodoni', ink(.44), .6);
    arc('INSURANCE PAYS 2 TO 1', (r0 + .006 + r1) / 2, .046 * k, '700 40px Bodoni', ink(.56), 3, true);
  }
  const t = T.tex(c); return t;
}

const FT = .44;                                  // eine Kachel Wolltuch in Metern
function nap(m, M, w, h) {                       // Härchen in zwei gegeneinander verdrehten Lagen
  m.onBeforeCompile = (s) => {
    s.uniforms.tNap = { value: M.fuzz };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tNap;').replace('#include <map_fragment>', `#include <map_fragment>
      vec2 q = vMapUv * vec2(${w.toFixed(3)}, ${h.toFixed(3)}) / ${FT.toFixed(3)}; float n1 = texture2D(tNap, q, -.9).r, n2 = texture2D(tNap, mat2(.80,.60,-.60,.80) * q * .61, -.9).r;
      float nv = (n1 - .5) * 1.25 + (n2 - .5); diffuseColor.rgb *= clamp(1. + nv * 1.15, .35, 1.9); diffuseColor.rgb += max(nv, 0.) * .030;`);
  };
  m.customProgramCacheKey = () => 'nap' + w + h;
}

export function buildTable(kind, M, L) {
  const g = new THREE.Group(), poker = kind === 'poker', raw = poker ? pokerLine(L) : bjLine(L), line = resample(raw, .008), slots = L.cells;
  const add = (geo, mat, cast = true, rec = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = rec; g.add(m); return m; };

  // Filz
  const shape = new THREE.Shape([...offset(line, -.03), new V2(poker ? -.47 : .03 - L.ab[0], Z0 - .004), new V2(poker ? .47 : L.ab[0] - .03, Z0 - .004)].map((p) => new V2(p.x, p.y)));
  const fg = new THREE.ShapeGeometry(shape); { const p = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i); p.setXYZ(i, x, 0, z); uv.setXY(i, x / L.fw + .5, 1 - (z - Z0 + .02) / L.fd); } fg.computeVertexNormals(); const n = fg.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); const ix = fg.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
  const nm = M.felt.clone(); nm.repeat.set(L.fw / FT, L.fd / FT); nm.needsUpdate = true;
  const felt = new THREE.MeshPhysicalMaterial({ map: printFelt(kind, line, slots, L), normalMap: nm, normalScale: new V2(.9, .9), roughness: 1, specularIntensity: .25, sheen: .55, sheenRoughness: .55, sheenColor: new THREE.Color(poker ? '#2f9a78' : '#3c6cb8'), side: THREE.DoubleSide });
  felt.map.anisotropy = 16; nap(felt, M, L.fw, L.fd); add(fg, felt, false);

  // Nussbaumring, Polster, Zarge
  add(sweep(inner(line, .077, poker), [[-.023, -.004], [-.0225, .0030], [-.0195, .0052], [.015, .0062], [.021, .0050], [.023, -.004]], { uv: 2.2 }), M.walnut);
  add(sweep(line, PAD, { cap: .062, uv: 8 }), M.leather);
  add(sweep(line, [[.058, -.006], [.066, -.014], [.066, -.05], [.058, -.062], [.040, -.10], [-.10, -.13]], { uv: 2.2 }), M.walnut);
  // Nähte
  const st = new THREE.CapsuleGeometry(.00085, .0052, 3, 6); st.rotateZ(PI / 2);
  for (const t of [.205, .795]) {
    const [o, y] = seamAt(t), p = resample(offset(line, o), .0092).slice(7, -7), im = new THREE.InstancedMesh(st, M.thread, p.length - 1), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < p.length - 1; i++) { q.setFromAxisAngle(up, -Math.atan2(p[i + 1].y - p[i].y, p[i + 1].x - p[i].x)); m.compose(new THREE.Vector3(p[i].x, y + .0011, p[i].y), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m); }
    im.receiveShadow = true; g.add(im);
  }
  // Holzkante am Dealerplatz
  const x0 = poker ? .47 : L.ab[0] - .024, edge = [new V2(-x0, Z0), new V2(x0, Z0)];
  const eg = sweep(resample(edge, .02), [[-.022, -.002], [-.020, .003], [-.014, .0062], [.002, .0062], [.010, .002], [.012, -.008], [.010, -.05], [-.02, -.09]], { uv: 2.2 }), edgeMesh = add(eg, M.walnut);

  // Unterbau
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.24, .34, .68, 64, 1), M.walnut); col.position.set(0, -.42, .78); g.add(col);
  const sh = T.canvas(256, 256), sx = sh.getContext('2d'), gr = sx.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.92)'); gr.addColorStop(.55, 'rgba(0,0,0,.72)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 256, 256);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(L.hw * 3.1, (L.B - .2) * 1.9).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: T.tex(sh), transparent: true, depthWrite: false })); blob.position.set(0, -.758, (L.B + .2) / 2); blob.renderOrder = -1; g.add(blob);

  // Pik, schwarzer Lack, in den Filz eingelassen
  const sp = new THREE.Shape(); T.spadePath(sp, L.spade[1]);
  const sg = new THREE.ExtrudeGeometry(sp, { depth: .0012, bevelEnabled: true, bevelThickness: .0022, bevelSize: .0024, bevelSegments: 5, curveSegments: 40 }); sg.rotateX(PI / 2);
  const spade = add(sg, M.black); spade.position.set(0, .0032, L.spade[0]);

  g.children.slice(0, 4).forEach((m) => { m.userData.occ = 1; }); g.children.forEach((m) => { if (m === edgeMesh) m.userData.occ = 1; });
  buildTray(g, M, add, poker, L.tall);
  return { group: g, slots, felt, kind, L };
}

export const cardBack = () => { const t = T.tex(T.cardArt(512)); t.anisotropy = 16; return t; };
function chipEdge(col, mark) {
  const c = T.canvas(512, 32), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 512, 32);
  for (let i = 0; i < 6; i++) { x.fillStyle = mark; x.fillRect(i * 85.33 + 20, 0, 34, 32); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(i * 85.33 + 36, 0, 2, 32); }
  const g = x.createLinearGradient(0, 0, 0, 32); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.18, 'rgba(255,255,255,.10)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(.84, 'rgba(0,0,0,.05)'); g.addColorStop(1, 'rgba(0,0,0,.70)'); x.fillStyle = g; x.fillRect(0, 0, 512, 32); return T.tex(c);
}
function chipFace(col, mark, val) {
  const c = T.canvas(256, 256), x = c.getContext('2d'), C = 128; x.fillStyle = col; x.fillRect(0, 0, 256, 256);
  x.fillStyle = mark; for (let i = 0; i < 6; i++) { x.beginPath(); const a = i / 6 * 6.28318 + .245; x.arc(C, C, 128, a, a + .417); x.arc(C, C, 98, a + .417, a, true); x.fill(); }
  x.strokeStyle = mark; x.lineWidth = 2.5; x.beginPath(); x.arc(C, C, 94, 0, 7); x.stroke();
  x.fillStyle = '#efe9dc'; x.beginPath(); x.arc(C, C, 84, 0, 7); x.fill(); x.lineWidth = 3; x.strokeStyle = col === '#e6decb' ? mark : col; x.beginPath(); x.arc(C, C, 77, 0, 7); x.stroke();
  x.fillStyle = '#0a1420'; x.textAlign = 'center'; x.font = `700 ${val.length > 3 ? 62 : val.length > 2 ? 78 : 96}px Bodoni`; x.fillText(val, C, C + 24); x.beginPath(); T.spadePath(x, 24, C, C + 50); x.fill(); return T.tex(c);
}
function roundedCard(w, h, r) { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; }

function buildTray(g, M, add, poker, tall) {
  // Chiptablett: Nussbaumwanne, gefräste Rinnen, einzelne Chips, jeder etwas anders gedreht
  const n = 7, R = .0192, P = .0412, H = .0033, W = n * P, D = .122, zc = .303, j = (v) => (T.rnd() - .5) * 2 * v;
  const fr = roundedCard(W + .026, D + .026, .010), hole = new THREE.Path(), a = W / 2, b = D / 2; hole.moveTo(-a, -b); hole.lineTo(-a, b); hole.lineTo(a, b); hole.lineTo(a, -b); hole.closePath(); fr.holes.push(hole);
  const fg = new THREE.ExtrudeGeometry(fr, { depth: .013, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 6, curveSegments: 16 }).rotateX(PI / 2), fu = fg.attributes.uv; for (let i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) * 3, fu.getY(i) * 3);
  { const f = add(fg, M.walnut); f.position.set(0, .0155, zc); f.userData.occ = 1; }
  const groove = []; for (let i = 0; i <= 18; i++) { const t = i / 18 * PI; groove.push([-Math.cos(t) * (P / 2 - .0006), .0135 - Math.sin(t) * .0125]); }
  const gm = new THREE.MeshPhysicalMaterial({ color: '#0a1016', roughness: .55, clearcoat: .3, side: THREE.DoubleSide });
  const kinds = [['#e6decb', '#1b3a5c', '1'], ['#93281f', '#ece4d2', '5'], ['#0f5f49', '#ece4d2', '25'], ['#14335f', '#ece4d2', '50'], ['#15181d', '#ece4d2', '100'], ['#5a2350', '#ece4d2', '500'], ['#6b3f24', '#ece4d2', '1000']];
  const cg = new THREE.CylinderGeometry(R, R, H, 48, 1).rotateX(PI / 2), m4 = new THREE.Matrix4(), eu = new THREE.Euler(), q4 = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const uvc = cg.attributes.uv, nc = cg.attributes.normal, pc = cg.attributes.position; for (let i = 0; i < uvc.count; i++) if (Math.abs(nc.getZ(i)) > .9) uvc.setXY(i, .5 + pc.getX(i) / R / 2 * Math.sign(nc.getZ(i)), .5 + pc.getY(i) / R / 2);
  kinds.forEach(([col, mark, val], i) => {
    const X = (i - (n - 1) / 2) * P, e = new THREE.MeshPhysicalMaterial({ map: chipEdge(col, mark), roughness: .46, clearcoat: .3, clearcoatRoughness: .35 }), f = new THREE.MeshPhysicalMaterial({ map: chipFace(col, mark, val), roughness: .42, clearcoat: .35, clearcoatRoughness: .3 }), N = 19 + Math.floor(T.rnd() * 9), im = new THREE.InstancedMesh(cg, [e, f, f], N);
    add(sweep([new V2(X, zc - D / 2), new V2(X, zc + D / 2)], groove), gm, false);
    let z = zc - D / 2 + .0035;
    for (let c = 0; c < N; c++) {
      const last = c === N - 1, late = c > N - 4, tilt = last ? -.66 : late ? -.10 * (c - N + 4) + j(.05) : j(.022);   // die vordersten kippen nach hinten an den Stapel
      z += last ? .0135 : H + T.rnd() * .00045 + (late ? .0008 : 0) + (T.rnd() < .06 ? .0012 : 0);
      eu.set(tilt, j(last ? .10 : .03), last ? j(.16) : T.rnd() * 6.28, 'YXZ'); q4.setFromEuler(eu); m4.compose(new THREE.Vector3(X + j(.0007), last ? .0195 : .0215 + j(.0005), z), q4, one); im.setMatrixAt(c, m4);
    }
    im.castShadow = im.receiveShadow = true; g.add(im);
  });
  // Kartendecks aus kleinen Päckchen, minimal verrutscht
  const back = new THREE.MeshPhysicalMaterial({ map: cardBack(), roughness: .40, clearcoat: .45, clearcoatRoughness: .28 }), edge = new THREE.MeshStandardMaterial({ color: '#cfc8b8', roughness: .85 });
  const deck = (x, z, r, h, parts = 1) => {
    const d = new THREE.Group(), s = roundedCard(.0635, .0889, .0042);
    for (let i = 0; i < parts; i++) { const geo = new THREE.ExtrudeGeometry(s, { depth: h / parts * .94, bevelEnabled: false, curveSegments: 8 }).rotateX(-PI / 2), p = geo.attributes.position, uv = geo.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / .0635 + .5, .5 - p.getZ(k) / .0889); const m = new THREE.Mesh(geo, [back, edge]); m.castShadow = m.receiveShadow = true; m.position.set(j(.0006), .0003 + i * h / parts, j(.0006)); m.rotation.y = j(.012); d.add(m); }
    d.position.set(x, 0, z); d.rotation.y = r; g.add(d); return d;
  };
  if (poker) {
    deck(0, .505, .03, .0155, 9); if (tall) { deck(-.335, .60, .45, .0009); deck(-.332, .602, .30, .0009).position.y = .001; } else { deck(-.47, .43, .35, .0009); deck(-.468, .432, .22, .0009).position.y = .001; }
    const bt = T.canvas(256, 256), x = bt.getContext('2d'); x.fillStyle = '#e4dccb'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#0b1b30'; x.lineWidth = 5; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.stroke(); x.fillStyle = '#0b1b30'; x.font = '46px Marcellus'; x.textAlign = 'center'; x.fillText('Dealer', 128, 143);
    const mt = new THREE.MeshPhysicalMaterial({ color: '#e4dccb', roughness: .38, clearcoat: .5 }), d = add(new THREE.CylinderGeometry(.031, .031, .008, 64), [mt, new THREE.MeshPhysicalMaterial({ map: T.tex(bt), roughness: .38, clearcoat: .5 }), mt]); d.position.set(tall ? .345 : .50, .0042, tall ? .60 : .47); d.rotation.y = PI / 2 + .15;
  } else {
    // Kartenschlitten rechts, Ablage links
    const s = new THREE.Group(), box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedCard(w, d, .006), { depth: h, bevelEnabled: true, bevelThickness: .0015, bevelSize: .0015, bevelSegments: 3 }).rotateX(-PI / 2), m); b.castShadow = b.receiveShadow = true; b.position.set(x, y, z); s.add(b); return b; };
    box(.092, .008, .25, M.walnut, 0, .002, 0); box(.010, .062, .25, M.black, -.042, .006, 0); box(.010, .062, .25, M.black, .042, .006, 0); box(.074, .058, .010, M.black, 0, .006, -.116);
    const cg = new THREE.BoxGeometry(.066, .088, .15); cg.translate(0, .03, 0); const cards = new THREE.Mesh(cg, edge); cards.position.set(0, .010, -.028); cards.rotation.x = -.42; cards.scale.y = .62; cards.castShadow = cards.receiveShadow = true; s.add(cards);
    const lid = box(.072, .004, .085, M.black, 0, .063, -.070); lid.rotation.x = 0;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.0635, .0889), back); face.rotation.x = -.92; face.position.set(0, .037, .072); face.castShadow = true; s.add(face);
    s.position.set(tall ? .375 : .56, 0, tall ? .56 : .43); s.rotation.y = tall ? -.10 : -.34; if (tall) s.scale.setScalar(.92); g.add(s);
    const q = new THREE.Group(); const b2 = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.black); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; q.add(b); };
    b2(.086, .006, .112, 0, .003, 0); b2(.005, .05, .112, -.0405, .026, 0); b2(.005, .05, .112, .0405, .026, 0); b2(.086, .05, .005, 0, .026, -.0535); q.position.set(tall ? -.365 : -.56, 0, tall ? .56 : .42); q.rotation.y = tall ? .12 : .3; g.add(q);
    const dk = deck(tall ? -.365 : -.56, tall ? .56 : .42, tall ? .12 : .3, .013, 7); dk.position.y = .0062;
    deck(0, .505, -.04, .0012);
  }
}

// Text, der wie aufgedruckt im Filz liegt; "reveal" schreibt ihn von links nach rechts
export class Print {
  constructor(w, h, ppm, M) {
    this.w = w; this.h = h; this.s = ppm; this.c = T.canvas(Math.round(w * ppm), Math.round(h * ppm)); this.x = this.c.getContext('2d');
    this.t = T.tex(this.c); this.t.generateMipmaps = true; this.u = { uR: { value: 1 }, uA: { value: 1 }, tNap: { value: M.fuzz }, uS: { value: new V2(w / FT, h / FT) } };
    const nm = M.felt.clone(); nm.repeat.set(w / FT, h / FT); nm.needsUpdate = true;
    this.m = new THREE.MeshStandardMaterial({ map: this.t, normalMap: nm, normalScale: new V2(.45, .45), emissiveMap: this.t, emissive: '#ffffff', emissiveIntensity: .26, transparent: true, roughness: .92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uR; uniform float uA; uniform sampler2D tNap; uniform vec2 uS;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n diffuseColor.a *= clamp(.80 + (texture2D(tNap, vMapUv * uS, -.6).r - .5) * .75, .6, 1.) * uA * (1. - smoothstep(uR * 1.25 - .25, uR * 1.25, vMapUv.x + normal.x * .05));')
        .replace('#include <emissivemap_fragment>', 'vec4 ec = texture2D(emissiveMap, vEmissiveMapUv); totalEmissiveRadiance *= ec.rgb;');
    };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-PI / 2), this.m); this.mesh.receiveShadow = true; this.mesh.position.y = .0004; this.mesh.renderOrder = 2;
  }
  draw(fn) { const { x, c, s } = this; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(s, 0, 0, s, c.width / 2, c.height / 2); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; fn(x); this.t.needsUpdate = true; }
  text(x, str, px, py, size, font, col, max) { // Meter → stabile Schriftgröße
    x.save(); x.translate(px, py); const b = 17, k = size / b; x.font = font.replace('%', b + 'px'); const w = x.measureText(str).width * k, q = max && w > max ? max / w : 1; x.scale(k * q, k * q) /* kleine Grundgröße = kräftiger Schnitt der Bodoni */; x.fillStyle = col;
    if (str[0] === '-') { const r = str.slice(1), a = x.measureText(r).width, m = b * .30; x.fillRect(-(a + m) / 2 - b * .03, -b * .27, m - b * .05, b * .052); x.fillText(r, m / 2, 0); } else x.fillText(str, 0, 0);
    x.restore();
  }
}
