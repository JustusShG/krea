// Dealer: Geometrie laden, Knochen aufbauen, Arme per IK führen
import * as THREE from './lib/three.module.min.js';
import { meta, data } from './dealer.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), Zz = V(0, 0, 1);
let geos = null;
export async function loadDealer() {
  const bin = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const buf = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  geos = {};
  for (const p of meta.parts) {
    const g = new THREE.BufferGeometry(), q = new Uint16Array(buf, p.pos, p.v * 4), pos = new Float32Array(p.v * 3);
    for (let i = 0; i < p.v; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = p.mn[k] + q[i * 4 + k] / 65535 * p.sz[k];
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, p.si, p.v * 4), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, p.sw, p.v * 4), 4, true));
    g.setAttribute('info', new THREE.BufferAttribute(new Uint8Array(buf, p.c, p.v * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, p.ix, p.t), 1)); g.computeVertexNormals(); geos[p.n] = g;
  }
}
// gebackene Verschattung + Hauttöne aus den Vertexdaten
function dress(m, skin) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 info; varying vec4 vInfo; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo = info; vRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vInfo; varying vec3 vRest;
      float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', skin ? `
        float bl = n3(vRest*46.)*.6 + n3(vRest*130.)*.4;
        diffuseColor.rgb *= mix(vec3(1.), vec3(1.10,.80,.74), vInfo.g*.75);
        diffuseColor.rgb *= .90 + .20*bl; diffuseColor.r *= 1. + .05*bl;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.16,1.06,1.06)+vec3(.03,.012,.012), vInfo.b);` : `
        diffuseColor.rgb *= .95 + .10*n3(vRest*vec3(900.,900.,900.));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (skin ? '\nroughnessFactor = mix(roughnessFactor*(.9+.25*bl), .26, vInfo.b);' : ''))
      .replace('#include <aomap_fragment>', `
        float oc = mix(.16, 1., pow(vInfo.r, .85));
        reflectedLight.indirectDiffuse *= oc; reflectedLight.indirectSpecular *= oc; reflectedLight.directDiffuse *= mix(.55, 1., vInfo.r);
        ${skin ? 'reflectedLight.directDiffuse += diffuseColor.rgb*vec3(.10,.028,.016)*(1.-oc)*.8;' : ''}`);
  };
  return m;
}

const smooth = (t) => t * t * (3 - 2 * t), clamp = (t) => Math.min(1, Math.max(0, t));
const frame = (a, h) => { const x = a.clone().normalize(), z = h.clone().addScaledVector(x, -h.dot(x)).normalize(), y = z.clone().cross(x); return new THREE.Matrix4().makeBasis(x, y, z); };

export class Dealer {
  constructor({ vest, skin, mirror = false }) {
    this.root = new THREE.Group(); this.st = { x: 0, y: 0, z: 0, lean: 0, yaw: 0, Lon: 1, Ron: 1, Lx: 0, Ly: 0, Lz: 0, Lyaw: 0, Lroll: 0, Lcurl: 0, Rx: 0, Ry: 0, Rz: 0, Ryaw: 0, Rroll: 0, Rcurl: 0, tapL: 0, tapR: 0, attn: 0, turn: 0, lap: 1, FLx: .13, FLy: 0, FLz: .34, FLa: .1, FRx: -.13, FRy: 0, FRz: .28, FRa: -.1 };
    const B = this.B = {}, list = meta.bones.map((b) => { const o = new THREE.Bone(); o.name = b.n; const h = V(...b.h); B[b.n] = { o, h, p: b.p < 0 ? null : meta.bones[b.p].n, G: Q(), P: h.clone() }; return o; });
    meta.bones.forEach((b, i) => { const me = B[b.n]; if (b.p < 0) { this.root.add(list[i]); list[i].position.copy(me.h); } else { const pr = B[me.p]; pr.o.add(list[i]); list[i].position.copy(me.h).sub(pr.h); } });
    const inv = meta.bones.map((b) => new THREE.Matrix4().makeTranslation(-b.h[0], -b.h[1], -b.h[2])), sk = new THREE.Skeleton(list, inv);
    const P = (o) => new THREE.MeshPhysicalMaterial(o), cloth = dress(P({ color: '#ece6da', roughness: .82, sheen: .25, sheenRoughness: .5, sheenColor: new THREE.Color('#fff2dd'), side: THREE.DoubleSide })), stiff = dress(P({ color: '#ece6da', roughness: .7, side: THREE.DoubleSide }));
    const mat = { hands: dress(P({ color: skin, roughness: .52, sheen: .3, sheenRoughness: .5, sheenColor: new THREE.Color('#a04a34'), specularIntensity: .7 }), true), shirt: cloth, cuffs: stiff, collar: stiff, links: P({ color: '#030405', roughness: .2, clearcoat: 1 }), buttons: P({ color: '#07090c', roughness: .3, clearcoat: .8 }), vest: dress(P({ color: vest, roughness: .72, sheen: .6, sheenRoughness: .42, sheenColor: new THREE.Color(vest).lerp(new THREE.Color('#8a93a0'), .25), side: THREE.DoubleSide })), bow: dress(P({ color: '#07080b', roughness: .42, sheen: .6, sheenRoughness: .3, sheenColor: new THREE.Color('#3a4250'), side: THREE.DoubleSide })) };
    mat.trousers = dress(P({ color: '#0a0c11', roughness: .85, sheen: .5, sheenRoughness: .5, sheenColor: new THREE.Color('#2c3440'), side: THREE.DoubleSide })); mat.shoes = P({ color: '#050506', roughness: .28, clearcoat: .8, clearcoatRoughness: .2 }); mat.neck = mat.hands; mat.eyes = P({ color: '#241c18', roughness: .2 }); mat.hair = dress(P({ color: '#1b120d', roughness: .46, sheen: .5, sheenRoughness: .35, sheenColor: new THREE.Color('#6a4a34'), side: THREE.DoubleSide })); this.parts = {};
    for (const [n, g] of Object.entries(geos)) { const m = new THREE.SkinnedMesh(g, mat[n]); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; this.root.add(m); this.parts[n] = m; }
    this.arm = {};
    for (const s of ['L', 'R']) {
      const S = B['up1.' + s].h, E = B['lo1.' + s].h, W = B['hand.' + s].h, u = E.clone().sub(S), f = W.clone().sub(E), hinge = u.clone().cross(f).normalize(), sw = W.clone().sub(S), pole = u.clone().addScaledVector(sw, -u.dot(sw) / sw.lengthSq()).normalize();
      this.arm[s] = { u, f, hinge, sw, pole, L1: u.length(), L2: f.length(), iu: frame(u, hinge).invert(), if: frame(f, hinge).invert(), W, lat: B['f21.' + s].h.clone().sub(B['f51.' + s].h).normalize().multiplyScalar(s === 'L' ? 1 : -1) };
    }
    this.leg = {}; for (const s of ['L', 'R']) { const h = B['th.' + s].h, k = B['sh.' + s].h, f = B['ft.' + s].h, u = k.clone().sub(h), l = f.clone().sub(k); this.leg[s] = { L1: u.length(), L2: l.length(), iu: frame(u, X).invert(), il: frame(l, X).invert(), y: f.y + 1.195 }; }
    if (mirror) this.phase = 2.7; else this.phase = 0;
  }
  update(t) {
    const { B, st } = this, ph = t + this.phase, br = Math.sin(ph * 1.45), sway = Math.sin(ph * .37) + .5 * Math.sin(ph * .83 + 1);
    const set = (n, G) => { const b = B[n]; b.G.copy(G); if (b.p) { const p = B[b.p]; b.P.copy(b.h).sub(p.h).applyQuaternion(p.G).add(p.P); b.o.quaternion.copy(p.G).invert().multiply(G); } else b.o.quaternion.copy(G); };
    this.root.position.set(st.x, st.y, st.z); this.root.rotation.y = st.turn; const back = Q().setFromAxisAngle(Y, -st.turn), hang = 1 - st.lap;
    const lean = st.lean + st.attn * .045 + br * .006, yaw = st.yaw + sway * .010;
    B.hips.P.copy(B.hips.h);
    set('hips', Q().setFromAxisAngle(X, lean * .6));
    const chest = Q().setFromAxisAngle(Y, yaw).multiply(Q().setFromAxisAngle(X, lean)).multiply(Q().setFromAxisAngle(Zz, sway * .005)); set('chest', chest); set('neck', chest.clone().multiply(Q().setFromAxisAngle(X, .10 + .02 * Math.sin(ph * .29) + st.attn * -.05)).multiply(Q().setFromAxisAngle(Y, .07 * Math.sin(ph * .21))));
    for (const s of ['L', 'R']) {
      const a = this.arm[s], sg = s === 'L' ? 1 : -1, on = clamp(st[s + 'on']), e = smooth(on), n = (k) => n + '.' + s;
      const clav = Q().setFromAxisAngle(Zz, sg * (br * .010 + st.attn * .02)).multiply(chest); set('clav.' + s, clav);
      const Sh = B['up1.' + s].h.clone().sub(B['clav.' + s].h).applyQuaternion(clav).add(B['clav.' + s].P);
      // Zielpunkt: Tisch (Weltkoordinaten) oder neben dem Körper
      const drift = V(Math.sin(ph * .31 + sg) * .0022, 0, Math.sin(ph * .23 + sg * 2) * .0022);
      const tab = a.W.clone().add(V(st[s + 'x'], st[s + 'y'], st[s + 'z'])).add(drift).sub(this.root.position).applyQuaternion(back), low = V(sg * (.285 * hang + .135 * st.lap), -.235 * hang - .115 * st.lap, .075 * hang + .30 * st.lap), T = low.clone().lerp(tab, e); T.y += Math.sin(Math.PI * e) * .19 * (on < 1 ? 1 : 0);
      const sw = T.clone().sub(Sh); let D = sw.length(); const mx = (a.L1 + a.L2) * .996; if (D > mx) { sw.multiplyScalar(mx / D); D = mx; T.copy(Sh).add(sw); }
      const un = sw.clone().normalize(), d1 = (a.L1 ** 2 - a.L2 ** 2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, a.L1 ** 2 - d1 * d1));
      const pole = a.pole.clone().applyQuaternion(Q().setFromUnitVectors(a.sw.clone().normalize(), un)); pole.addScaledVector(un, -pole.dot(un)).normalize();
      const El = Sh.clone().addScaledVector(un, d1).addScaledVector(pole, h), u1 = El.clone().sub(Sh), f1 = T.clone().sub(El), hg = u1.clone().cross(f1).normalize();
      const Gu = Q().setFromRotationMatrix(frame(u1, hg).multiply(a.iu)), Gf = Q().setFromRotationMatrix(frame(f1, hg).multiply(a.if));
      const Gt = back.clone().multiply(Q().setFromEuler(new THREE.Euler(0, st[s + 'yaw'], st[s + 'roll'], 'YXZ'))), Gh = Q().setFromEuler(new THREE.Euler(.95 * hang + .12 * st.lap, -sg * .5 * hang + sg * .25 * st.lap, sg * .9 * hang, 'YXZ')).slerp(Gt, e);
      const rel = Gf.clone().invert().multiply(Gh), ax = a.f.clone().normalize(), pr = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z; let tw = 2 * Math.atan2(pr, rel.w); if (tw > Math.PI) tw -= 2 * Math.PI; if (tw < -Math.PI) tw += 2 * Math.PI;
      set('up1.' + s, Gu); set('up2.' + s, Gu); set('lo1.' + s, Gf.clone().multiply(Q().setFromAxisAngle(ax, tw * .3))); set('lo2.' + s, Gf.clone().multiply(Q().setFromAxisAngle(ax, tw * .8))); set('hand.' + s, Gh);
      const cu = st[s + 'curl'] + (1 - e) * .5, tap = st['tap' + s];
      for (let f = 1; f < 6; f++) for (let j = 1; j < 4; j++) {
        const nm = `f${f}${j}.${s}`; let c = cu * (f === 1 ? .35 : j === 1 ? .55 : .8) + (f > 1 ? Math.sin(ph * .5 + f * .9 + sg) * .012 : 0);
        if (tap && f > 1 && j === 1) c -= Math.max(0, Math.sin(clamp(tap * 1.9 - (5 - f) * .2) * Math.PI)) * .34;
        B[nm].o.quaternion.setFromAxisAngle(a.lat, -c);
      }
    }
    // Beine: Füße stehen auf dem Boden, die Knie ergeben sich
    for (const s of ['L', 'R']) {
      const g = this.leg[s], Hp = B['th.' + s].h.clone().sub(B.hips.h).applyQuaternion(B.hips.G).add(B.hips.P);
      const T = V(st['F' + s + 'x'], -.76 + g.y + st['F' + s + 'y'], st['F' + s + 'z']).sub(this.root.position).applyQuaternion(back), sw = T.clone().sub(Hp); let D = sw.length(); const mx = (g.L1 + g.L2) * .9985; if (D > mx) { sw.multiplyScalar(mx / D); D = mx; }
      const un = sw.clone().normalize(), d1 = (g.L1 ** 2 - g.L2 ** 2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, g.L1 ** 2 - d1 * d1)), pole = V(s === 'L' ? .12 : -.12, .12, 1); pole.addScaledVector(un, -pole.dot(un)).normalize();
      const Kn = un.clone().multiplyScalar(d1).addScaledVector(pole, h), hg = pole.clone().cross(un), Gu = Q().setFromRotationMatrix(frame(Kn, hg).multiply(g.iu)), Gl = Q().setFromRotationMatrix(frame(sw.clone().sub(Kn), hg).multiply(g.il));
      set('th.' + s, Gu); set('sh.' + s, Gl); set('ft.' + s, back.clone().multiply(Q().setFromAxisAngle(Y, st['F' + s + 'a'])));
    }
  }
}
