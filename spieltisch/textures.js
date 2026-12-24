// Alle Oberflächen entstehen hier im Code: Leder, Filz, Nussbaum, Marmor.
import * as THREE from './lib/three.module.min.js';

let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const G = new Float32Array(65536).map(() => rnd());

// kachelbares Wertrauschen
function noise(x, y, p) {
  let xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const m = (a) => ((a % p) + p) % p, x0 = m(xi), x1 = m(xi + 1), y0 = m(yi) * 211, y1 = m(yi + 1) * 211;
  const g = (a, b) => G[(a * 157 + b) & 65535];
  const a = g(x0, y0), b = g(x1, y0), c = g(x0, y1), d = g(x1, y1);
  return a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
}
export function fbm(x, y, p, o) {
  let s = 0, a = .5;
  for (let i = 0; i < o; i++) { s += a * noise(x, y, p); x *= 2; y *= 2; p *= 2; a *= .5; }
  return s;
}
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function tex(c, srgb = true, rep) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function normalFrom(H, n, k) {
  const c = canvas(n, n), x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const l = H[j * n + (i + n - 1) % n], r = H[j * n + (i + 1) % n], u = H[((j + n - 1) % n) * n + i], v = H[((j + 1) % n) * n + i];
    const nx = (l - r) * k, ny = (v - u) * k, q = 1 / Math.hypot(nx, ny, 1), o = (j * n + i) * 4;
    d[o] = (nx * q * .5 + .5) * 255; d[o + 1] = (ny * q * .5 + .5) * 255; d[o + 2] = (q * .5 + .5) * 255; d[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}

export function leather() {
  const n = 512, cells = 34, H = new Float32Array(n * n), px = [], c = canvas(n, n), x = c.getContext('2d'), im = x.createImageData(n, n);
  for (let i = 0; i < cells * cells; i++) px.push(rnd(), rnd());
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i / n * cells + fbm(i / 64, j / 64, 8, 2) * .8, v = j / n * cells + fbm(i / 64 + 3, j / 64, 8, 2) * .8, cu = Math.floor(u), cv = Math.floor(v);
    let a = 9, b = 9;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) {
      const k = (((cv + q + cells) % cells) * cells + (cu + p + cells) % cells) * 2, dx = cu + p + px[k] - u, dy = cv + q + px[k + 1] - v, d = dx * dx + dy * dy;
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    const e = Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) * 2.6), h = Math.sqrt(e) * .8 + fbm(i / 16, j / 16, 32, 3) * .25;
    H[j * n + i] = h;
    // Patina: in den Poren dunkler, großflächig wolkig
    const cl = fbm(i / 128, j / 128, 4, 4), t = (.72 + .28 * e) * (.86 + .28 * cl), o = (j * n + i) * 4;
    im.data[o] = 68 * t; im.data[o + 1] = 39 * t; im.data[o + 2] = 26 * t; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  return { map: tex(c, true, [1, 1]), normal: tex(normalFrom(H, n, 2.1), false, [1, 1]) };
}
// Wolltuch: zehntausende kurze Härchen, kachelbar. Helligkeit und Relief kommen aus demselben Bild.
export function felt() {
  const n = 1024, c = canvas(n, n), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#808080'; x.fillRect(0, 0, n, n); x.lineCap = 'round';
  for (let k = 0; k < 46000; k++) {
    const px = rnd() * n, py = rnd() * n, a = rnd() * 6.283, l = 5 + rnd() * 15, b = (rnd() - .5) * 9, up = rnd() < .52 + k / 460000;
    x.strokeStyle = up ? `rgba(255,255,255,${.10 + rnd() * .30})` : `rgba(0,0,0,${.12 + rnd() * .34})`; x.lineWidth = .8 + rnd() * 1.5;
    const dx = Math.cos(a) * l, dy = Math.sin(a) * l;
    for (const ox of px < 24 ? [0, n] : px > n - 24 ? [0, -n] : [0]) for (const oy of py < 24 ? [0, n] : py > n - 24 ? [0, -n] : [0]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo(px + ox + dx / 2 - dy / l * b, py + oy + dy / 2 + dx / l * b, px + ox + dx, py + oy + dy); x.stroke(); }
  }
  const d = x.getImageData(0, 0, n, n).data, H = new Float32Array(n * n); for (let i = 0; i < H.length; i++) H[i] = d[i * 4] / 255;
  const fuzz = tex(c, false, [1, 1]), normal = tex(normalFrom(H, n, 1.7), false, [1, 1]); fuzz.anisotropy = normal.anisotropy = 16; return { fuzz, normal };
}
export function wood() {
  const w = 1024, h = 256, c = canvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / w * 4, v = j / h * 4, wa = fbm(u, v, 4, 3) * 2.2, g = .5 + .5 * Math.sin((v * 5 + wa * 3.6) * 6.283 / 2.0), f = fbm(u * 4, v * 32, 16, 3), t = .36 + .34 * g * .7 + .5 * f, o = (j * w + i) * 4;
    im.data[o] = 104 * t; im.data[o + 1] = 60 * t; im.data[o + 2] = 36 * t; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); return tex(c, true, [1, 1]);
}
// Marmorboden: Verde di Prato, Nachtblau und schmale Travertinbänder, wie in toskanischen Kirchen gelegt
export function marble() {
  const n = 1024, m = canvas(n, n), x = m.getContext('2d');
  x.fillStyle = '#00f'; x.fillRect(0, 0, n, n);                    // Kanal als Materialkennung
  const C = n / 2, poly = (r, k, off, f) => { x.beginPath(); for (let i = 0; i < k; i++) { const a = off + i / k * 6.28318; x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r); } x.closePath(); x.fillStyle = f; x.fill(); };
  const T = '#f00', V = '#0f0', N = '#00f', R = '#ff0';
  x.fillStyle = T; x.fillRect(0, 0, n, 13); x.fillRect(0, 0, 13, n); x.fillRect(n - 13, 0, 13, n); x.fillRect(0, n - 13, n, 13);
  poly(C * .985, 4, 0, T); poly(C * .945, 4, 0, V);
  x.beginPath(); x.arc(C, C, C * .605, 0, 7); x.fillStyle = T; x.fill();
  x.beginPath(); x.arc(C, C, C * .578, 0, 7); x.fillStyle = N; x.fill();
  poly(C * .572, 8, Math.PI / 8, T); poly(C * .545, 8, Math.PI / 8, V);
  for (let i = 0; i < 8; i++) { x.save(); x.translate(C, C); x.rotate(i * Math.PI / 4); x.beginPath(); x.moveTo(0, 0); x.lineTo(C * .19, -C * .075); x.lineTo(C * .47, 0); x.lineTo(C * .19, C * .075); x.closePath(); x.fillStyle = i % 2 ? N : R; x.fill(); x.lineWidth = 5; x.strokeStyle = T; x.stroke(); x.restore(); }
  for (const [a, b] of [[0, 0], [n, 0], [0, n], [n, n]]) { x.beginPath(); x.arc(a, b, C * .26, 0, 7); x.fillStyle = T; x.fill(); x.beginPath(); x.arc(a, b, C * .235, 0, 7); x.fillStyle = R; x.fill(); }
  const im = x.getImageData(0, 0, n, n), d = im.data;
  const pal = { t: [92, 91, 86], v: [20, 56, 46], n: [18, 32, 54], r: [58, 34, 27] };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const o = (j * n + i) * 4, r = d[o], g = d[o + 1], k = r > 127 ? (g > 127 ? pal.r : pal.t) : g > 127 ? pal.v : pal.n;
    const u = i / 128, v = j / 128, w = fbm(u, v, 8, 4), ve = 1 - Math.abs(fbm(u + w * 2.4, v + w * 1.7, 8, 5) * 2 - .97), s = .42 + .8 * w, q = (k === pal.t ? .12 : .34) * Math.pow(Math.max(0, ve), 14);
    d[o] = k[0] * s + 88 * q; d[o + 1] = k[1] * s + 100 * q; d[o + 2] = k[2] * s + 98 * q;
  }
  x.putImageData(im, 0, 0); return m;
}
export function linen() {
  const n = 256, H = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = ((i >> 1) + (j >> 1)) % 2 * .5 + rnd() * .4;
  return tex(normalFrom(H, n, .5), false, [1, 1]);
}
export function spadePath(x, s = 1, cx = 0, cy = 0) {   // Einheitsquadrat 100×100
  const p = (a, b) => [cx + (a - 50) * s / 100, cy + (b - 50) * s / 100], c = (...q) => x.bezierCurveTo(...p(q[0], q[1]), ...p(q[2], q[3]), ...p(q[4], q[5]));
  x.moveTo(...p(50, 4)); c(57, 23, 90, 38, 90, 60); c(90, 74, 80, 81, 70, 81); c(62, 81, 56, 77, 52.5, 71); c(53, 82, 57, 90, 64, 94);
  x.lineTo(...p(36, 94)); c(43, 90, 47, 82, 47.5, 71); c(44, 77, 38, 81, 30, 81); c(20, 81, 10, 74, 10, 60); c(10, 38, 43, 23, 50, 4);
}

// Kartenrücken: gestochenes Ornament in Silberblau auf Nachtblau, punktsymmetrisch wie bei echten Karten
export function cardArt(W = 512) {
  const H = Math.round(W * 1.4), c = canvas(W, H), x = c.getContext('2d'), k = W / 512; x.scale(k, k); const w = 512, h = 716.8, cx = 256, cy = h / 2;
  const line = '#9db4c6', dim = '#4d7189', deep = '#0a1a30';
  x.fillStyle = '#ece6d8'; x.fillRect(0, 0, w, h);
  const rr = (m, r) => { x.beginPath(); x.roundRect(m, m, w - 2 * m, h - 2 * m, r); };
  const g = x.createRadialGradient(cx, cy, 30, cx, cy, 430); g.addColorStop(0, '#14365a'); g.addColorStop(1, deep); rr(24, 14); x.fillStyle = g; x.fill();
  x.save(); rr(24, 14); x.clip();
  // Guilloche-Grund
  x.lineWidth = .8; x.strokeStyle = 'rgba(120,160,190,.34)';
  for (let f = 0; f < 34; f++) { x.beginPath(); for (let y = 0; y <= h; y += 5) x.lineTo(cx + (f - 16.5) * 16 + Math.sin(y / 27 + f * .9) * 11, y); x.stroke(); x.beginPath(); for (let y = 0; y <= h; y += 5) x.lineTo(cx + (f - 16.5) * 16 - Math.sin(y / 27 + f * .9) * 11, y); x.stroke(); }
  x.restore();
  // Rahmen mit Perlstab
  x.strokeStyle = line; x.lineWidth = 2.4; rr(34, 9); x.stroke(); x.lineWidth = 1; rr(40, 7); x.stroke(); rr(62, 5); x.fillStyle = 'rgba(8,22,42,.0)'; x.stroke(); x.lineWidth = 2; rr(66, 4); x.stroke();
  x.save(); rr(40, 7); x.rect(62, 62, w - 124, h - 124); x.fillStyle = '#0a1c33'; x.fill('evenodd'); x.restore(); x.lineWidth = 1; x.strokeStyle = line; rr(40, 7); x.stroke(); x.lineWidth = 2; rr(63, 4); x.stroke();
  x.fillStyle = line; for (let i = 0; i < 27; i++) for (const y of [51, h - 51]) { x.beginPath(); x.arc(64 + i * 14.77, y, i % 2 ? 2 : 4, 0, 7); x.fill(); } for (let i = 1; i < 41; i++) for (const X of [51, w - 51]) { x.beginPath(); x.arc(X, 51 + i * 15, i % 2 ? 2 : 4, 0, 7); x.fill(); }
  // Ranken, viermal gespiegelt
  const vine = () => {
    const curl = (px, py, r, a, t, lw) => { x.beginPath(); for (let i = 0; i <= 46; i++) { const u = i / 46, q = a + t * u * 8.4, R = r * (1 - u * .9); x.lineTo(px + Math.cos(q) * R, py + Math.sin(q) * R); } x.lineWidth = lw; x.stroke(); };
    const leaf = (px, py, a, l) => { x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .45, -l * .34, l, 0); x.quadraticCurveTo(l * .45, l * .34, 0, 0); x.fill(); x.restore(); };
    x.strokeStyle = line; x.fillStyle = line; x.lineWidth = 3;
    x.beginPath(); x.moveTo(0, -158); x.bezierCurveTo(30, -196, 92, -176, 104, -222); x.bezierCurveTo(112, -262, 60, -262, 66, -226); x.stroke(); curl(87, -231, 21, 0, 1, 2.4);
    x.lineWidth = 2.6; x.beginPath(); x.moveTo(104, -222); x.bezierCurveTo(122, -190, 164, -206, 160, -248); x.stroke(); curl(141, -251, 19, 0, -1, 2.2);
    x.beginPath(); x.moveTo(158, -230); x.bezierCurveTo(176, -170, 150, -120, 166, -74); x.stroke(); curl(148, -74, 18, 0, 1, 2.2); x.beginPath(); x.moveTo(160, -140); x.bezierCurveTo(130, -150, 118, -120, 134, -106); x.stroke(); curl(124, -120, 14, 1, 1, 2);
    x.beginPath(); x.moveTo(166, -74); x.bezierCurveTo(178, -40, 164, -18, 172, 0); x.stroke();
    for (const [a, b, r, l] of [[28, -180, -.9, 26], [56, -186, .5, 24], [92, -186, -1.3, 22], [112, -198, .5, 24], [140, -204, -1, 20], [167, -200, -.2, 18], [168, -170, 2.7, 24], [160, -110, .2, 18], [158, -100, 3.0, 20], [170, -50, 2.6, 22], [172, -26, .3, 14], [30, -262, -1.2, 26], [12, -240, -1.5, 30], [44, -246, .3, 16]]) leaf(a, b, r, l);
    x.lineWidth = 2; x.beginPath(); x.moveTo(0, -210); x.lineTo(0, -268); x.stroke(); curl(20, -226, 12, 2.6, 1, 1.8);
  };
  for (const sx of [1, -1]) for (const sy of [1, -1]) { x.save(); x.translate(cx, cy); x.scale(sx, sy); vine(); x.restore(); }
  // Medaillon
  const disc = (r, f, s, lw) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = lw; x.stroke(); } };
  disc(136, '#0a1c33', line, 2.4); disc(129, null, line, 1);
  x.strokeStyle = 'rgba(157,180,198,.62)'; x.lineWidth = .9; for (let j = 0; j < 9; j++) { x.beginPath(); for (let i = 0; i <= 360; i++) { const t = i / 360 * 6.28318, R = 103 + Math.sin(t * 12 + j * .7) * 20; x.lineTo(cx + Math.cos(t) * R, cy + Math.sin(t) * R); } x.closePath(); x.stroke(); }
  disc(80, '#0c2440', line, 2.4); disc(74, null, dim, 1.2); for (let i = 0; i < 36; i++) { const t = i / 36 * 6.28318; x.fillStyle = line; x.beginPath(); x.arc(cx + Math.cos(t) * 87, cy + Math.sin(t) * 87, 2.4, 0, 7); x.fill(); }
  x.beginPath(); spadePath(x, 104, cx, cy); x.fillStyle = '#020305'; x.fill(); x.strokeStyle = line; x.lineWidth = 1.8; x.stroke();
  return c;
}
