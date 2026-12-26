/**
 * First-person training scenes: what an engineer would see through the glasses.
 *
 * Every frame is a pure function of time, `draw(t)`, so the same code records
 * the library videos and runs live, where the viewer can look around.
 * The hangar, engine and lights are the ones from the VR experience. Model
 * numbers come from live.js; damage, tools and the loose connector are staged.
 */
import * as T from 'three';
import { AssetManager } from './engine/AssetManager.js';
import { Hangar } from './objects/Hangar.js';
import { AircraftEngine } from './objects/AircraftEngine.js';
import { LightRig } from './objects/LightRig.js';
import { LIVE } from './live.js';

const Q = new URLSearchParams(location.search), CLIP = window.AEROMIND_CLIPS.find((c) => c.id === Q.get('clip')) ?? window.AEROMIND_CLIPS[0], REC = Q.has('rec');
const V = (x, y, z) => new T.Vector3(x, y, z), sat = (v) => Math.min(1, Math.max(0, v)), ss = (a, b, t) => { const k = sat((t - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const $ = (q) => document.querySelector(q), C = { cy: '#6fe0ff', ok: '#5fe0a0', warn: '#ffc35c', bad: '#ff8379', ink: '#ffffff', dim: '#b9cde4' };

const gl = $('#gl'), hud = $('#hud'), g = hud.getContext('2d');
const R = new T.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance' });
R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 0.98; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 16 / 9, 0.03, 200), look = { x: 0, y: 0 }; scene.background = new T.Color(0x101c2b); scene.fog = new T.FogExp2(0x16273a, 0.012); scene.add(cam);

await Promise.all(['500', '700'].map((w) => document.fonts.load(`${w} 30px "IBM Plex Sans Arabic"`, 'صيانة')));
const assets = new AssetManager(R); await assets.load(() => {});
const env = assets.get('env.default'), hangar = new Hangar(assets), engine = new AircraftEngine(assets), rig = new LightRig({ focus: V(0, 2.6, 0), shaftCount: 4, shadows: true, shadowMapSize: 2048 });
engine.group.position.set(0, 2.6, 0); scene.add(hangar.group, engine.group, rig.group); rig.setPreset('working'); rig.shafts.visible = false; for (let i = 0; i < 40; i++) rig.update(0.3); rig.shafts.visible = false;

/* ------------------------------------------------------------- hands, tools */
const std = (o) => new T.MeshStandardMaterial({ envMap: env, envMapIntensity: 0.7, ...o });
const M = { glove: std({ color: 0x2b3f5c, roughness: 0.82 }), grip: std({ color: 0xd9722a, roughness: 0.75 }), sleeve: std({ color: 0xe87a24, roughness: 0.9 }), band: std({ color: 0xe9eef2, roughness: 0.35, metalness: 0.3 }), steel: std({ color: 0xaeb8c4, roughness: 0.28, metalness: 0.95 }), dark: std({ color: 0x1d242e, roughness: 0.6, metalness: 0.2 }), red: std({ color: 0xc92a22, roughness: 0.55 }), yellow: std({ color: 0xe8b528, roughness: 0.55 }), foam: std({ color: 0x27313d, roughness: 1 }) };
const mesh = (geo, mat, p = [0, 0, 0], r = [0, 0, 0], parent) => { const m = new T.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.castShadow = true; m.receiveShadow = true; parent?.add(m); return m; };
/** A gloved hand reaching along -Z, palm down. side: 1 right, -1 left. */
function makeHand(side) {
  const h = new T.Group(), joints = [];
  const palm = mesh(new T.CapsuleGeometry(0.036, 0.042, 8, 18), M.glove, [0, 0, -0.045], [Math.PI / 2, 0, 0], h); palm.scale.set(1.28, 1, 0.52);
  mesh(new T.CapsuleGeometry(0.026, 0.05, 6, 14), M.grip, [0, 0.012, -0.045], [Math.PI / 2, 0, 0], h).scale.set(1.3, 1, 0.42);
  for (let i = 0; i < 4; i++) {
    const L = [0.042, 0.047, 0.044, 0.035][i], r = 0.0118 - (i === 3 ? 0.0014 : 0); let at = new T.Group(); at.position.set(side * (-0.034 + i * 0.0225), 0.002, -0.088 + Math.abs(i - 1.3) * 0.004); at.rotation.y = side * (0.09 - i * 0.055); h.add(at); const chain = [];
    for (let k = 0; k < 3; k++) { const len = L * [1, 0.72, 0.55][k]; chain.push(at); mesh(new T.CapsuleGeometry(r * (1 - k * 0.07), len * 0.8, 5, 12), k === 2 ? M.grip : M.glove, [0, 0, -len / 2], [Math.PI / 2, 0, 0], at); const n = new T.Group(); n.position.z = -len; at.add(n); at = n; }
    joints.push(chain);
  }
  const th = new T.Group(); th.position.set(-side * 0.036, -0.004, -0.018); h.add(th); const t2 = new T.Group(); t2.position.z = -0.044; mesh(new T.CapsuleGeometry(0.0145, 0.036, 5, 12), M.glove, [0, 0, -0.022], [Math.PI / 2, 0, 0], th); th.add(t2); mesh(new T.CapsuleGeometry(0.0128, 0.024, 5, 12), M.grip, [0, 0, -0.016], [Math.PI / 2, 0, 0], t2);
  mesh(new T.CylinderGeometry(0.037, 0.033, 0.05, 20), M.grip, [0, 0, 0.018], [Math.PI / 2, 0, 0], h).scale.x = 1.12;
  mesh(new T.CylinderGeometry(0.082, 0.042, 0.95, 24), M.sleeve, [0, -0.004, 0.505], [Math.PI / 2, 0, 0], h); mesh(new T.CylinderGeometry(0.0505, 0.0485, 0.045, 22), M.band, [0, -0.004, 0.13], [Math.PI / 2, 0, 0], h);
  /** f: curl per finger 0..1 (one number or four), thumb 0..1 */
  h.curl = (f, thumb = 0.4) => { joints.forEach((c, i) => { const v = Array.isArray(f) ? f[i] : f; c[0].rotation.x = -v * 1.25; c[1].rotation.x = -v * 1.55; c[2].rotation.x = -v * 1.0; }); th.rotation.set(-0.25 - thumb * 0.55, side * (0.95 - thumb * 0.75), 0); t2.rotation.set(-thumb * 0.35, -side * thumb * 0.5, 0); };
  h.curl(0.25); h.visible = false; cam.add(h); return h;
}
const right = makeHand(1), left = makeHand(-1);
const REST = { r: { p: V(0.3, -0.42, -0.42), e: [0.5, 0.35, 0] }, l: { p: V(-0.3, -0.42, -0.42), e: [0.5, -0.35, 0] } }, tv = V(0, 0, 0), dirv = V(0, 0, 0), FWD = V(0, 0, -1), SHOULDER = { r: V(0.26, -0.36, 0.12), l: V(-0.26, -0.36, 0.12) }, aim = new T.Quaternion(), eq = new T.Quaternion(), eu = new T.Euler();
/** Moves a hand from rest to a world point. k: 0 rest, 1 there. off: wrist offset in camera space. */
function reach(h, k, world, { e = [0.1, 0, 0], off = [0, 0, 0.13], sway = 0 } = {}) {
  const r = h === right ? REST.r : REST.l; h.visible = k > 0.002; cam.updateMatrixWorld(true); cam.worldToLocal(tv.copy(world)); tv.x += off[0]; tv.y += off[1]; tv.z += off[2];
  h.position.lerpVectors(r.p, tv, k); h.position.y += Math.sin(sway * 1.7) * 0.003; h.position.x += Math.sin(sway * 1.1) * 0.003; aim.setFromUnitVectors(FWD, dirv.copy(tv).sub(h === right ? SHOULDER.r : SHOULDER.l).normalize()).multiply(eq.setFromEuler(eu.set(...e))); h.quaternion.setFromEuler(eu.set(...r.e)).slerp(aim, k);
}
const hold = (h, p, e, t) => { h.visible = true; h.position.set(p[0] + Math.sin(t * 1.1) * 0.004, p[1] + Math.sin(t * 1.7) * 0.004, p[2]); h.rotation.set(...e); };
const texture = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.direction = 'rtl'; x.textAlign = 'center'; paint(x, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const F = (s, w = 500) => `${w} ${s}px "IBM Plex Sans Arabic"`;

/* ------------------------------------------------------------------- glasses */
const box = (x, y, w, h, fill = 'rgba(8,22,42,.78)', line = 'rgba(111,224,255,.45)') => { g.beginPath(); g.roundRect(x, y, w, h, 12); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 1.5; g.stroke(); } };
const text = (s, x, y, size = 20, color = C.ink, w = 500, align = 'right') => { g.font = F(size, w); g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); };
const alpha = (k, f) => { if (k <= 0.01) return; g.save(); g.globalAlpha = k; f(); g.restore(); };
const pv = V(0, 0, 0), proj = (p) => { pv.copy(p).project(cam); return pv.z < 1 ? [(pv.x + 1) * 640, (1 - pv.y) * 360] : null; };
/** A label joined by a line to a point in the world. */
function pin(world, label, k, { dx = 110, dy = -70, color = C.cy, sub, ring = 9 } = {}) {
  const p = proj(world); if (!p || k <= 0) return; alpha(k, () => { g.strokeStyle = color; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], ring + 5 * (1 - k), 0, 7); g.stroke(); if (ring < 12) { g.beginPath(); g.arc(p[0], p[1], 3, 0, 7); g.fillStyle = color; g.fill(); }
    g.font = F(20, 700); const w = Math.max(g.measureText(label).width, sub ? (g.font = F(16), g.measureText(sub).width) : 0) + 34, h = sub ? 66 : 42; let x = Math.min(1260 - w, Math.max(20, p[0] + dx - (dx < 0 ? w : 0))), y = Math.min(560, Math.max(84, p[1] + dy)); g.strokeStyle = color; g.beginPath(); const ex = dx < 0 ? x + w : x, ey = y + h / 2, el = Math.hypot(ex - p[0], ey - p[1]) || 1; g.moveTo(p[0] + ((ex - p[0]) / el) * ring, p[1] + ((ey - p[1]) / el) * ring); g.lineTo(ex, ey); g.stroke();
    box(x, y, w, h, 'rgba(8,22,42,.84)', color); text(label, x + w - 17, y + 28, 20, C.ink, 700); if (sub) text(sub, x + w - 17, y + 53, 16, C.dim); });
}
function checks(list, t, x = 1260, y = 84, w = 262) {
  box(x - w, y, w, 22 + list.length * 36); list.forEach(([s, at, bad], i) => { const on = t >= at, yy = y + 36 + i * 36, k = ss(at, at + 0.4, t); g.beginPath(); g.arc(x - 26, yy - 6, 10, 0, 7); g.strokeStyle = on ? C.ok : bad ? C.bad : '#7e97b5'; g.lineWidth = 2; g.stroke(); if (on) { g.globalAlpha = k; g.fillStyle = C.ok; g.fill(); g.strokeStyle = '#08162a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - 31, yy - 6); g.lineTo(x - 27, yy - 2); g.lineTo(x - 21, yy - 11); g.stroke(); g.globalAlpha = 1; } text(s, x - 46, yy, 18, on ? C.ink : C.dim, on ? 700 : 500); });
}
function frameHud(step) {
  const v = g.createRadialGradient(640, 360, 420, 640, 360, 760); v.addColorStop(0, 'rgba(4,12,24,0)'); v.addColorStop(1, 'rgba(4,12,24,.55)'); g.fillStyle = v; g.fillRect(0, 0, 1280, 720);
  g.strokeStyle = 'rgba(111,224,255,.55)'; g.lineWidth = 2; for (const [x, y, a, b] of [[22, 22, 1, 1], [1258, 22, -1, 1], [22, 698, 1, -1], [1258, 698, -1, -1]]) { g.beginPath(); g.moveTo(x + a * 34, y); g.lineTo(x, y); g.lineTo(x, y + b * 34); g.stroke(); }
  text(CLIP.title, 1236, 58, 22, C.ink, 700); text('محاكاة ثلاثية الأبعاد', 44, 56, 16, C.dim, 500, 'left'); if (step) text(step, 640, 56, 18, C.cy, 700, 'center');
}
const flash = (t, at) => { const k = t >= at ? Math.max(0, 1 - (t - at) / 0.45) : 0; if (k > 0) { g.fillStyle = `rgba(255,255,255,${k * 0.75})`; g.fillRect(0, 0, 1280, 720); } };

/** Camera path. keys: [time, position, look-at]. A small breathing motion is added. */
function path(keys, t) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const [t0, p0, l0] = keys[i], [t1, p1, l1] = keys[Math.min(i + 1, keys.length - 1)], k = ss(t0, t1, t);
  const speed = V(...p0).distanceTo(V(...p1)) / Math.max(0.1, t1 - t0), step = Math.min(1, speed * 1.2) * Math.sin(Math.PI * sat((t - t0) / (t1 - t0)));
  cam.position.lerpVectors(V(...p0), V(...p1), k); cam.position.y += Math.abs(Math.sin(t * 5.2)) * 0.022 * step + Math.sin(t * 1.3) * 0.004; cam.position.x += Math.sin(t * 0.9) * 0.005;
  cam.up.set(0, 1, 0); cam.lookAt(new T.Vector3().lerpVectors(V(...l0), V(...l1), k)); cam.rotateZ(Math.sin(t * 2.6) * 0.006 * step); cam.rotateY(look.x); cam.rotateX(look.y); cam.updateMatrixWorld(true);
}
const rotor = (a) => { engine.rotor.rotation.z = a; };
const torch = new T.SpotLight(0xfff2d8, 0, 9, 0.3, 0.55, 1.2); cam.add(torch, torch.target);

/* --------------------------------------------------------------- the 6 scenes */
const SCENES = {
  safe() {
    const spot = V(1.02, 1.42, 2.56), tag = new T.Group(); const tex = texture(256, 384, (x, w, h) => { x.fillStyle = '#c92a22'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(16, 120, w - 32, 190); x.beginPath(); x.arc(w / 2, 52, 18, 0, 7); x.fillStyle = '#5b120e'; x.fill(); x.fillStyle = '#b11f18'; x.font = F(56, 700); x.fillText('ممنوع', w / 2, 200); x.fillText('التشغيل', w / 2, 270); x.fillStyle = '#fff'; x.font = F(28, 700); x.fillText('فحص جارٍ', w / 2, 356); });
    mesh(new T.BoxGeometry(0.15, 0.225, 0.006), [M.red, M.red, M.red, M.red, new T.MeshStandardMaterial({ map: tex, roughness: 0.5 }), M.red], [0, -0.17, 0], [0, 0, 0], tag); mesh(new T.TorusGeometry(0.045, 0.006, 8, 24), M.steel, [0, -0.02, 0], [0, 0.5, 0], tag);
    scene.add(tag); const inv = new T.Vector3();
    return (t) => {
      path([[0, [3.4, 1.7, 9.4], [0.3, 2.2, 0]], [5.4, [1.7, 1.7, 5.4], [0, 2.4, 1]], [8.5, [1.4, 1.7, 4.4], [0, 2.6, 1]], [11.5, [1.12, 1.66, 3.3], [0.98, 1.36, 2.4]], [15.5, [1.12, 1.66, 3.3], [0.98, 1.36, 2.4]], [19, [1.3, 1.7, 4.8], [0, 2.4, 1]], [24, [1.0, 1.7, 5.2], [0, 2.5, 1]]], t);
      rotor(-14 * (1 - Math.exp(-t * 0.55)) + 1.2 * Math.min(1, t / 9)); const k = ss(11, 13.6, t) * (1 - ss(14.6, 16, t)); right.curl([0.62, 0.7, 0.8, 0.85], 0.75);
      reach(right, k, spot, { e: [0.25, 0.05, 0.1], off: [0.025, 0.0, 0.12], sway: t }); tag.visible = t > 11.1;
      if (t < 14.3) { right.updateWorldMatrix(true, false); inv.set(-0.025, -0.02, -0.1).applyMatrix4(right.matrixWorld); tag.position.copy(inv); tag.rotation.set(0, 0.1, Math.sin(t * 5) * 0.08); } else { tag.position.copy(spot); tag.rotation.set(0.05, 0.1, Math.sin((t - 14.3) * 5) * 0.18 * Math.exp(-(t - 14.3) * 1.4)); }
      frameHud(); checks([['المنطقة خالية', 4.6], ['المروحة متوقفة', 9], ['علامة المنع معلّقة', 14.4], ['المحرك معزول', 18]], t);
      pin(V(0, 2.6, 1.9), t < 8.6 ? 'المروحة ما زالت تدور' : 'المروحة متوقفة', ss(5.4, 6, t) * (1 - ss(10.6, 11.2, t)), { color: t < 8.6 ? C.warn : C.ok, dx: -120, dy: -120 }); pin(spot, 'علّق العلامة هنا', ss(10.9, 11.6, t) * (1 - ss(13.6, 14.2, t)), { dx: -110, dy: -140 });
      alpha(ss(20.2, 20.9, t), () => { box(470, 560, 340, 62, 'rgba(14,74,48,.88)', C.ok); text('آمن. يمكنك بدء الفحص', 640, 599, 24, C.ink, 700, 'center'); });
    };
  },
  read() {
    const mx = Math.max(...LIVE.top.map((e) => Math.abs(e.cycles))), col = { alert: C.bad, watch: C.warn, normal: C.ok }[LIVE.level], AT = { s4: V(0, 2.95, -2.9), s11: V(0, 3.15, -0.6), s15: V(0, 3.75, 0.9), s8: V(0, 3.75, 0.9), s13: V(0, 3.75, 0.9), s12: V(0, 3.1, -1.5), s2: V(0, 3.05, 0.1), s3: V(0, 3.15, -0.6), s7: V(0, 3.15, -0.6), s17: V(0, 3.15, -0.6), s9: V(0, 2.6, -1), s14: V(0, 2.6, -1), s20: V(0, 3, -2), s21: V(0, 2.95, -2.9) };
    const cow = engine.cowlMaterial, rings = LIVE.top.slice(0, 3).map((e) => { const p = AT[e.f], m = new T.Mesh(new T.TorusGeometry(Math.abs(p.y - 2.6) + 0.06, 0.035, 10, 60), new T.MeshBasicMaterial({ color: 0xffb04a, transparent: true, depthTest: false })); m.position.set(0, 2.6, p.z); m.renderOrder = 30; scene.add(m); return m; });
    return (t) => {
      path([[0, [2.2, 1.7, 7.6], [0, 2.4, 0]], [5, [0.9, 1.7, 6.2], [0, 2.5, 0]], [12.4, [0.6, 1.7, 6.0], [0, 2.5, 0]], [14.8, [4.5, 1.95, 4.4], [0.2, 2.5, -0.7]], [18.6, [4.7, 1.95, 4.2], [0.2, 2.5, -0.7]], [20.2, [1.2, 1.7, 5.7], [-0.1, 2.5, 0]], [25, [1.0, 1.7, 5.5], [-0.1, 2.45, 0]]], t); rotor(0.2);
      const see = ss(13.2, 14.6, t) * (1 - ss(18.8, 19.8, t)); if (cow.transparent !== see > 0.01) { cow.transparent = see > 0.01; cow.needsUpdate = true; } cow.opacity = 1 - see * 0.86; cow.depthWrite = see < 0.01; rings.forEach((m, i) => { m.visible = see > 0.01; m.material.opacity = see * (0.6 + 0.3 * Math.sin(t * 4 + i)); });
      frameHud(); const s = ss(0.8, 3.2, t); if (s < 1) alpha(1 - ss(3, 3.4, t), () => { const p = proj(V(0, 2.6, 1.6)); if (p) { g.strokeStyle = C.cy; g.lineWidth = 3; g.beginPath(); g.arc(p[0], p[1], 190, -1.57, -1.57 + 6.283 * s); g.stroke(); text('جارٍ التعرف على المحرك', p[0], p[1] + 240, 20, C.ink, 700, 'center'); } });
      alpha(ss(3.4, 4, t), () => { box(958, 84, 302, 196); text(`المحرك ${LIVE.id}`, 1238, 120, 20, C.dim, 700); const n = Math.round(mix(LIVE.cap, LIVE.rul, ss(3.8, 6, t))); text(String(n), 1238, 194, 68, col, 700); g.font = F(68, 700); const w = g.measureText(String(n)).width; text('دورة متبقية', 1226 - w, 188, 20); text(`المدى المرجح: من ${LIVE.low} إلى ${LIVE.high}`, 1238, 232, 18, C.dim); text('توقع النموذج الحقيقي', 1238, 262, 16, C.cy); });
      alpha(ss(8.6, 9.2, t), () => { box(958, 294, 302, 210); text('ما الذي خفّض التوقع؟', 1238, 328, 19, C.ink, 700); LIVE.top.forEach((e, i) => { const y = 358 + i * 36, k = ss(9 + i * 0.5, 9.8 + i * 0.5, t); text(e.name, 1238, y, 16, C.dim); g.fillStyle = '#ffa24d'; g.beginPath(); g.roundRect(978, y + 6, (Math.abs(e.cycles) / mx) * 200 * k, 7, 3); g.fill(); text(`−${Math.abs(e.cycles).toFixed(1)}`, 978, y, 16, C.ink, 700, 'left'); }); });
      LIVE.top.slice(0, 3).forEach((e, i) => pin(AT[e.f], e.name, ss(14.4 + i * 0.6, 15 + i * 0.6, t) * (1 - ss(18.6, 19.1, t)), { dx: [40, -30, -90][i], dy: [-120, -190, -60][i], color: C.warn }));
      alpha(ss(19, 19.6, t), () => { const dn = t > 21.9; box(400, 392, 330, 66, dn ? 'rgba(14,74,48,.92)' : 'rgba(22,104,199,.9)', dn ? C.ok : C.cy); text(dn ? 'بدأ أمر الفحص' : 'ابدأ الفحص بالمنظار', 565, 433, 24, C.ink, 700, 'center'); });
      const k = ss(20, 21.6, t) * (1 - ss(22.6, 23.8, t)); right.curl([0.05, 0.85, 0.95, 1], 0.8); right.visible = k > 0; right.position.set(mix(0.3, 0.02, k), mix(-0.42, -0.095, k), mix(-0.36, -0.44 - 0.03 * ss(21.6, 21.9, t) * (1 - ss(21.9, 22.3, t)), k)); right.rotation.set(0.42, 0.18, 0.1);
    };
  },
  fan() {
    const grip = mesh(new T.CylinderGeometry(0.0155, 0.0155, 0.15, 18), M.dark, [0, -0.026, -0.07], [Math.PI / 2, 0, 0], right), head = mesh(new T.CylinderGeometry(0.026, 0.018, 0.05, 20), M.steel, [0, -0.026, -0.165], [-Math.PI / 2, 0, 0], right); mesh(new T.CircleGeometry(0.022, 20), new T.MeshBasicMaterial({ color: 0xfff6df }), [0, -0.026, -0.1915], [0, Math.PI, 0], right); grip.castShadow = head.castShadow = false;
    const S = 15 * Math.PI / 180, mark = V(-0.028, 3.52, 1.02), ray = new T.Raycaster();
    /* a painted nick, placed on the real surface of blade 7 */
    rotor(-6 * S); scene.updateMatrixWorld(true); let nick = null; const from = V(0.08, 3.2, 2.05); let hit; for (let x = -0.05; x < 0.05 && !hit; x += 0.004) { ray.set(from, V(x, 3.52, 1.02).sub(from).normalize()); hit = ray.intersectObject(engine.blades, false).find((h) => h.instanceId === 6 && h.distance < 1.36); }
    if (hit) { nick = new T.Mesh(new T.PlaneGeometry(0.12, 0.075), new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthTest: false, map: texture(256, 160, (x) => { x.lineCap = 'round'; for (const [w, c] of [[26, 'rgba(20,14,10,.35)'], [13, 'rgba(18,12,8,.95)'], [3, 'rgba(255,236,205,.9)']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(28, 118); x.lineTo(84, 82); x.lineTo(118, 92); x.lineTo(172, 52); x.lineTo(230, 38); x.stroke(); } }) })); mark.copy(hit.point); nick.position.copy(hit.point).lerp(from, 0.006); nick.lookAt(from); scene.add(nick); engine.rotor.attach(nick); nick.renderOrder = 5; }
    const at = (t) => (t < 4 ? 0 : t < 9.4 ? ((t - 4) / 5.4) * 6 : t < 16 ? 6 : Math.min(23, 6 + ((t - 16) / 8.6) * 17));
    return (t) => {
      path([[0, [0.25, 2.55, 4.6], [0, 2.75, 0.9]], [4, [0.1, 2.95, 2.75], [0, 3.15, 0.9]], [9.4, [0.1, 2.98, 2.7], [0, 3.2, 0.9]], [11, [0.05, 3.3, 1.86], [0.0, 3.46, 0.9]], [15, [0.05, 3.3, 1.86], [0.0, 3.46, 0.9]], [17, [0.1, 2.98, 2.7], [0, 3.2, 0.9]], [28, [0.12, 2.95, 2.85], [0, 3.1, 0.9]]], t);
      const a = at(t), i = Math.floor(a + 1e-6), f = a - i, step = i + ss(0.55, 1, f); rotor(-step * S); const n = Math.round(step);
      for (let b = 0; b < 24; b++) { const on = b === n && t > 3.4 && t < 25; engine.bladeHighlight[b] = on ? 0.13 : b === 6 && n > 6 ? 0.06 : 0; engine.highlightAttr.setX(b, engine.bladeHighlight[b]); engine.stressAttr.setX(b, b === 6 && t > 9.6 ? 0.62 : 0); } engine.highlightAttr.needsUpdate = engine.stressAttr.needsUpdate = true;
      if (nick) nick.visible = t > 7.5 && t < 17.4; right.curl([0.86, 0.9, 0.93, 0.95], 0.85); hold(right, [0.2 + Math.sin(t * 0.8) * 0.02, -0.17, -0.44], [0.32 + Math.sin(t * 1.3) * 0.05, 0.3 + Math.sin(t * 0.8) * 0.1, 0.25], t);
      torch.intensity = 52; torch.position.set(0.2, -0.14, -0.5); torch.target.position.set(Math.sin(t * 0.8) * 0.12, 0.1 + Math.sin(t * 1.3) * 0.08, -2.2);
      const push = (t > 4 && t < 9.4) || (t > 16 && t < 24.6) ? 1 : 0, w = push * ss(0, 1, Math.min(1, t < 9.4 ? (t - 4) / 0.8 : (t - 16) / 0.8)) * (1 - ss(24, 24.6, t)) * (t < 9.4 ? 1 - ss(8.8, 9.4, t) : 1); left.curl([0.12, 0.14, 0.2, 0.3], 0.25); reach(left, w, V(-0.62, 2.92, 1.75), { e: [0.35, -0.15 - ss(0.55, 1, f) * 0.14, -0.35], off: [ss(0.55, 1, f) * 0.05, 0, 0], sway: t });
      frameHud(); box(1010, 84, 250, 118); text('الريشة', 1238, 120, 19, C.dim, 700); text(`${t < 3.4 ? 0 : Math.min(24, n + 1)} من 24`, 1238, 176, 40, C.ink, 700); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 3; for (let b = 0; b < 24; b++) { const q = -1.57 + (b / 24) * 6.283; g.strokeStyle = b === 6 && t > 10 ? C.warn : b < n || t > 25 ? C.ok : b === n && t > 3.4 ? C.cy : 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(140 + Math.cos(q) * 26, 150 + Math.sin(q) * 26); g.lineTo(140 + Math.cos(q) * 56, 150 + Math.sin(q) * 56); g.lineWidth = 5; g.stroke(); }
      pin(mark, 'علامة على الحافة', ss(9.8, 10.5, t) * (1 - ss(15.4, 16, t)), { dx: -120, dy: -40, color: C.warn, sub: 'الريشة 7، سيناريو للتدريب', ring: 52 }); alpha(ss(14.3, 14.8, t) * (1 - ss(16, 16.6, t)), () => { box(500, 540, 280, 54, 'rgba(14,74,48,.88)', C.ok); text('حُفظت الصورة مع الأمر', 640, 575, 20, C.ink, 700, 'center'); }); flash(t, 14.2);
      alpha(ss(25, 25.6, t), () => { box(450, 540, 380, 58, 'rgba(14,74,48,.88)', C.ok); text('اكتمل فحص المروحة: 24 من 24', 640, 577, 22, C.ink, 700, 'center'); });
    };
  },
  scope() {
    const port = V(1.93, 2.12, 0.55), P = new T.Group(); P.position.copy(port); scene.add(P); mesh(new T.CylinderGeometry(0.05, 0.058, 0.05, 24), M.steel, [0, 0, 0], [0, 0, Math.PI / 2], P); mesh(new T.CylinderGeometry(0.028, 0.028, 0.054, 20), M.dark, [0.002, 0, 0], [0, 0, Math.PI / 2], P);
    const probe = new T.Group(); mesh(new T.CylinderGeometry(0.013, 0.018, 0.13, 16), M.dark, [0, -0.024, -0.06], [Math.PI / 2, 0, 0], probe); mesh(new T.CylinderGeometry(0.006, 0.006, 0.34, 12), M.steel, [0, -0.024, -0.28], [Math.PI / 2, 0, 0], probe); right.add(probe);
    const tab = new T.Group(), scr = new T.MeshBasicMaterial({ toneMapped: false, map: texture(640, 400, (x, w, h) => { x.fillStyle = '#071426'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6fe0ff'; x.lineWidth = 5; x.beginPath(); x.arc(w / 2, 170, 118, 0, 7); x.stroke(); x.fillStyle = '#b9cde4'; x.font = F(40, 700); x.fillText('المنظار', w / 2, 184); x.font = F(34); x.fillText('جاهز للإدخال', w / 2, 352); }) }); mesh(new T.BoxGeometry(0.25, 0.165, 0.014), M.dark, [0, 0, 0], [0, 0, 0], tab); mesh(new T.PlaneGeometry(0.225, 0.14), scr, [0, 0, 0.0075], [0, 0, 0], tab); cam.add(tab);
    /* inside the compressor */
    const tube = new T.Scene(); tube.background = new T.Color(0x05080c); tube.fog = new T.FogExp2(0x05080c, 0.55); const lamp = new T.PointLight(0xfff1dc, 0.62, 7, 1.15), eye = new T.PerspectiveCamera(78, 16 / 9, 0.01, 20); tube.add(eye, new T.AmbientLight(0x9fb4cc, 0.35)); eye.add(lamp); lamp.position.set(0.05, 0.06, 0.02);
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const grime = (dirty) => texture(512, 512, (x, w, h) => { x.fillStyle = '#b7bfc9'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '60,70,84'},${0.03 + rnd() * 0.07})`; x.fillRect(0, rnd() * h, w, 1 + rnd() * 2.5); } if (dirty) for (const u of [0, 1]) for (let i = 0; i < 900; i++) { const d = Math.abs(rnd() * rnd()) * 0.24, X = u ? 1 - d : d; x.beginPath(); x.arc(X * w, rnd() * h, 2 + rnd() * 9 * (1 - d * 3), 0, 7); x.fillStyle = `rgba(${70 + rnd() * 50},${46 + rnd() * 30},${24 + rnd() * 16},${0.25 + rnd() * 0.45})`; x.fill(); } });
    const clean = std({ map: grime(false), roughness: 0.42, metalness: 0.7, side: T.DoubleSide }), dirty = std({ map: grime(true), roughness: 0.75, metalness: 0.35, side: T.DoubleSide }), wall = std({ color: 0x77828f, roughness: 0.5, metalness: 0.8, side: T.DoubleSide });
    for (let k = 0; k < 9; k++) { mesh(new T.CylinderGeometry(1.52, 1.52, 0.5, 90, 1, true), k % 2 ? wall : std({ color: 0x65707d, roughness: 0.6, metalness: 0.8, side: T.DoubleSide }), [0, 0, 1 - k * 0.55], [Math.PI / 2, 0, 0], tube); mesh(new T.CylinderGeometry(1, 1, 0.5, 90), wall, [0, 0, 1 - k * 0.55], [Math.PI / 2, 0, 0], tube); mesh(new T.TorusGeometry(1.515, 0.012, 8, 90), M.steel, [0, 0, 1.26 - k * 0.55], [0, 0, 0], tube); }
    const bg = new T.PlaneGeometry(0.26, 0.47, 10, 6), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const u = bp.getX(i) / 0.26, v = bp.getY(i) / 0.47 + 0.5, a = 0.8 - v * 0.2, c = u * 0.26; bp.setXYZ(i, c * Math.sin(a) + (0.25 - u * u) * 0.1, 1.005 + v * 0.47, c * Math.cos(a)); } bg.computeVertexNormals(); const thin = bg.clone(), tp = thin.attributes.position; for (let i = 0; i < tp.count; i++) { const u = bp.getX(i), z = bp.getZ(i), c = Math.hypot(u, z) * Math.sign(z || 1); tp.setX(i, c * 0.2 + (0.017 - c * c) * 0.6); tp.setZ(i, c); } thin.computeVertexNormals();
    const rows = [0, 1, 2, 3, 4].map((k) => { const N = 46, m = new T.InstancedMesh(k < 2 ? thin : bg, k === 2 ? dirty : clean, N), o = new T.Object3D(); for (let i = 0; i < N; i++) { o.rotation.z = (i / N) * 6.2832; o.position.z = 0.1 - k * 0.78; o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; tube.add(m); return m; });
    const mark = V(0, 0, 0);
    return (t) => {
      const inside = t > 6.4 && t < 24.8;
      path([[0, [3.5, 1.7, 1.9], [1.7, 2.15, 0.4]], [3.4, [2.78, 1.72, 1.02], [1.93, 2.0, 0.5]], [6.4, [2.7, 1.74, 0.95], [1.93, 2.05, 0.5]], [24.8, [2.7, 1.74, 0.95], [1.93, 2.05, 0.5]], [29, [3.1, 1.7, 1.4], [1.9, 2.1, 0.5]]], t); rotor(0.2);
      const k = ss(2.2, 5.4, t) * (1 - ss(25.8, 27.6, t)), deep = ss(5, 6.4, t) * (1 - ss(24.8, 26, t)); right.curl([0.72, 0.8, 0.88, 0.92], 0.85); cam.updateMatrixWorld(true); const dir = cam.worldToLocal(port.clone()); right.visible = k > 0.002; const back = 0.45 - deep * 0.2, vd = dir.clone().sub(SHOULDER.r).normalize(); tv.copy(dir).addScaledVector(vd, -back); tv.y += 0.024; right.position.lerpVectors(REST.r.p, tv, k); const q = new T.Quaternion().setFromUnitVectors(V(0, 0, -1), vd); right.quaternion.setFromEuler(new T.Euler(...REST.r.e)).slerp(q, k);
      tab.visible = !inside; tab.position.set(-0.2, -0.17, -0.5); tab.rotation.set(-0.35, 0.3, 0.05); left.curl([0.35, 0.4, 0.45, 0.5], 0.2); if (!inside) hold(left, [-0.31, -0.235, -0.45], [0.45, -0.5, -0.5], t); else left.visible = false;
      if (inside) {
        const z = 0.62 - ss(7, 10.4, t) * 0.8 - ss(11, 14.8, t) * 0.68 + ss(22.6, 24.8, t) * 0.6, tight = ss(14.8, 17, t) * (1 - ss(21.8, 22.8, t)); eye.position.set(Math.sin(t * 1.3) * 0.012 - tight * 0.02, 1.27 + Math.sin(t * 0.9) * 0.012, z - tight * 0.24); eye.rotation.set(-0.02 - tight * 0.02, Math.sin(t * 0.7) * 0.04 + look.x, Math.sin(t * 0.5) * 0.03 + 0.12); eye.rotateX(look.y);
        rows.forEach((m, i) => (m.rotation.z = 0.0683 + [0, 0.006, 0.02, 0.05, 0.09][i]));
      }
      SCENES.active = inside ? [tube, eye] : null;
      if (inside) {
        const v = g.createRadialGradient(640, 360, 318, 640, 360, 352); v.addColorStop(0, 'rgba(4,10,18,0)'); v.addColorStop(1, 'rgba(4,10,18,1)'); g.fillStyle = v; g.fillRect(0, 0, 1280, 720); g.strokeStyle = 'rgba(111,224,255,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(640, 360, 342, 0, 7); g.stroke();
        text(CLIP.title, 1236, 58, 22, C.ink, 700); text('محاكاة ثلاثية الأبعاد', 44, 56, 16, C.dim, 500, 'left'); const st = t < 9.6 ? 1 : t < 13.6 ? 2 : 3; box(1010, 84, 250, 118); text('مرحلة الضاغط', 1238, 120, 19, C.dim, 700); text(`${st} من 5`, 1238, 176, 40, C.ink, 700);
        box(20, 84, 206, 92); text('صورة المنظار', 206, 118, 19, C.dim, 700); g.beginPath(); g.arc(200, 147, 7, 0, 7); g.fillStyle = Math.sin(t * 5) > 0 ? C.bad : '#6b2a27'; g.fill(); text('تسجيل', 182, 153, 18);
        const kk = ss(15.4, 16.2, t) * (1 - ss(21.6, 22.4, t)); alpha(kk, () => { g.strokeStyle = C.warn; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.ellipse(640, 355, 120, 175, 0.1, 0, 7); g.stroke(); g.setLineDash([]); box(20, 300, 268, 104, 'rgba(8,22,42,.88)', C.warn); text('اتساخ على الحواف', 268, 338, 22, C.ink, 700); text('المرحلة 3، سيناريو للتدريب', 268, 372, 17, C.dim); g.beginPath(); g.moveTo(288, 352); g.lineTo(522, 352); g.stroke(); });
        flash(t, 20.8); alpha(ss(21, 21.5, t) * (1 - ss(23.6, 24.2, t)), () => { box(500, 600, 280, 54, 'rgba(14,74,48,.9)', C.ok); text('حُفظت الصورة مع الأمر', 640, 635, 20, C.ink, 700, 'center'); });
      } else { frameHud(); pin(port, t < 24 ? 'فتحة الفحص' : 'أغلق الفتحة', ss(0.8, 1.4, t) * (t < 24 ? 1 - ss(4.6, 5.2, t) : 1), { dx: -110, dy: -120 }); }
    };
  },
  sensor() {
    const at = V(-1.95, 2.0, 0.75), S = new T.Group(); S.position.copy(at); scene.add(S); mesh(new T.BoxGeometry(0.07, 0.17, 0.13), M.dark, [0, 0, 0], [0, 0, 0], S); mesh(new T.CylinderGeometry(0.034, 0.034, 0.05, 24), M.steel, [-0.05, 0.02, 0], [0, 0, Math.PI / 2], S); for (const [y, z] of [[0.07, 0.05], [0.07, -0.05], [-0.07, 0.05], [-0.07, -0.05]]) mesh(new T.CylinderGeometry(0.008, 0.008, 0.02, 8), M.steel, [-0.04, y, z], [0, 0, Math.PI / 2], S);
    const plug = new T.Group(); S.add(plug); mesh(new T.CylinderGeometry(0.03, 0.03, 0.07, 24), M.yellow, [0, 0, 0], [0, 0, Math.PI / 2], plug); for (let i = 0; i < 12; i++) mesh(new T.BoxGeometry(0.05, 0.006, 0.006), M.dark, [0, Math.cos(i / 12 * 6.283) * 0.03, Math.sin(i / 12 * 6.283) * 0.03], [0, 0, 0], plug);
    const cable = mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(-0.03, 0, 0), V(-0.09, -0.015, 0.0), V(-0.12, -0.12, -0.03), V(-0.05, -0.32, -0.1), V(0.12, -0.52, -0.16)]), 40, 0.009, 10), M.dark, [0, 0, 0], [0, 0, 0], plug); cable.castShadow = true;
    const tr = LIVE.trace, seg = tr.slice(20, 110), lo = Math.min(...seg), hi = Math.max(...seg);
    return (t) => {
      path([[0, [-2.7, 1.7, 3.5], [-1.6, 2.1, 0.6]], [5, [-2.9, 1.75, 1.8], [-1.95, 1.98, 0.75]], [10, [-2.66, 1.92, 1.12], [-1.97, 1.96, 0.76]], [17.5, [-2.66, 1.92, 1.12], [-1.97, 1.96, 0.76]], [25, [-3.1, 1.75, 1.9], [-1.9, 2.05, 0.6]]], t); rotor(0.2);
      const fix = ss(13.6, 15.6, t), tw = fix * 2.6; plug.position.set(-0.122 + fix * 0.036, 0.02 + (1 - fix) * -0.006, 0); plug.rotation.set(0, 0, (1 - fix) * 0.16); plug.children.forEach((c, i) => { if (i > 0 && i < 13) { const a = ((i - 1) / 12) * 6.283 + tw; c.position.y = Math.cos(a) * 0.03; c.position.z = Math.sin(a) * 0.03; c.rotation.x = a; } });
      const k = ss(10.4, 12.8, t) * (1 - ss(16, 17.6, t)); right.curl([0.5, 0.55, 0.62, 0.72], 0.62); reach(right, k, at.clone().add(V(-0.12, 0.03, 0)), { e: [0.1, 0.05, 0.5 - tw * 0.32], off: [0.035, -0.02, 0.1], sway: t });
      frameHud(); box(20, 84, 400, 196); text('ضغط الضاغط', 400, 120, 20, C.ink, 700); const bad = t < 15.2; text(bad ? 'تقفز وحدها' : 'ثابتة', 40, 120, 18, bad ? C.warn : C.ok, 700, 'left');
      g.beginPath(); for (let i = 0; i < 90; i++) { const T0 = t - (89 - i) * 0.05, j = (((Math.floor(T0 * 20) % 90) + 90) % 90), n = Math.sin(j * 12.9898) * 43758.5453, r = n - Math.floor(n), spike = T0 < 15.2 && T0 > 0 && r > 0.8 ? (r - 0.5) * (j % 2 ? 1.5 : -1.5) : 0, y = 200 - (((seg[j] - lo) / (hi - lo)) - 0.5) * 34 - spike * 44; i ? g.lineTo(40 + i * 4, y) : g.moveTo(40, y); } g.strokeStyle = bad ? C.warn : C.ok; g.lineWidth = 2.5; g.stroke(); text('إشارة تمثيلية للتدريب', 400, 266, 15, C.dim);
      alpha(ss(3.6, 4.2, t), () => { box(20, 294, 400, 104); text('باقي القراءات', 400, 328, 19, C.ink, 700); text('حرارة، سرعة، ضغط كلي: ثابتة', 400, 362, 18, C.dim); g.beginPath(); g.arc(46, 344, 9, 0, 7); g.fillStyle = C.ok; g.fill(); });
      pin(at.clone().add(V(-0.06, 0.02, 0)), t < 9.4 ? 'الحساس' : fix < 0.9 ? 'التوصيلة غير مثبتة' : 'التوصيلة مثبتة', ss(1.4, 2, t) * (1 - ss(22, 22.6, t)), { dx: 150, dy: -130, color: t < 9.4 ? C.cy : fix < 0.9 ? C.warn : C.ok });
      alpha(ss(20.8, 21.4, t), () => { box(440, 552, 400, 60, 'rgba(14,74,48,.88)', C.ok); text('سُجّل: ثُبّتت توصيلة الحساس', 640, 590, 22, C.ink, 700, 'center'); });
    };
  },
  close() {
    const D = new T.Group(); D.position.set(2.9, 0, 5.2); scene.add(D); mesh(new T.BoxGeometry(1.15, 0.05, 0.62), M.steel, [0, 0.95, 0], [0, 0, 0], D); for (const [x, z] of [[-0.52, 0.26], [0.52, 0.26], [-0.52, -0.26], [0.52, -0.26]]) mesh(new T.CylinderGeometry(0.02, 0.02, 0.95, 12), M.steel, [x, 0.475, z], [0, 0, 0], D); mesh(new T.BoxGeometry(0.98, 0.03, 0.46), M.foam, [0, 0.988, 0], [0, 0, 0], D);
    const slot = std({ color: 0x141a21, roughness: 1 }), xs = [-0.4, -0.24, -0.08, 0.08, 0.24, 0.4], names = ['مفتاح', 'مفك', 'كشاف', 'كماشة', 'مرآة فحص', 'منظار']; xs.forEach((x) => mesh(new T.BoxGeometry(0.1, 0.004, 0.38), slot, [x, 1.0035, 0], [0, 0, 0], D));
    const tool = (x, f) => { const q = new T.Group(); q.position.set(x, 1.016, 0); D.add(q); f(q); return q; }, cyl = (r, l, m, z, q, r2 = r) => mesh(new T.CylinderGeometry(r, r2, l, 18), m, [0, 0, z], [Math.PI / 2, 0, 0], q);
    tool(xs[0], (q) => { mesh(new T.BoxGeometry(0.02, 0.009, 0.24), M.steel, [0, 0, 0], [0, 0, 0], q); mesh(new T.TorusGeometry(0.024, 0.008, 8, 20, 4.6), M.steel, [0, 0, -0.14], [Math.PI / 2, 0, 0.8], q); mesh(new T.TorusGeometry(0.02, 0.008, 8, 20), M.steel, [0, 0, 0.14], [Math.PI / 2, 0, 0], q); });
    tool(xs[1], (q) => { cyl(0.016, 0.13, M.grip, 0.09, q); cyl(0.005, 0.18, M.steel, -0.06, q); }); tool(xs[2], (q) => { cyl(0.016, 0.2, M.dark, 0.03, q); cyl(0.024, 0.05, M.steel, -0.1, q, 0.018); });
    tool(xs[3], (q) => { for (const s of [-1, 1]) { mesh(new T.CapsuleGeometry(0.009, 0.15, 5, 10), M.red, [s * 0.02, 0, 0.08], [Math.PI / 2, 0, s * 0.13], q); mesh(new T.BoxGeometry(0.014, 0.012, 0.09), M.steel, [s * 0.008, 0, -0.07], [0, s * 0.08, 0], q); } });
    tool(xs[5], (q) => { cyl(0.014, 0.12, M.dark, 0.1, q); cyl(0.005, 0.22, M.steel, -0.07, q); });
    const mirror = new T.Group(); cyl(0.011, 0.11, M.grip, 0.1, mirror); cyl(0.004, 0.15, M.steel, -0.02, mirror); mesh(new T.CylinderGeometry(0.032, 0.032, 0.006, 28), std({ color: 0xe8f2fb, roughness: 0.04, metalness: 1, envMapIntensity: 0.75 }), [0, 0.002, -0.125], [0.12, 0, 0], mirror); scene.add(mirror);
    const lost = V(0.42, 1.262, 2.12), home = V(2.9 + xs[4], 1.016, 5.2), tab = new T.Group(); mesh(new T.BoxGeometry(0.29, 0.2, 0.014), M.dark, [0, 0, 0], [0, 0, 0], tab); cam.add(tab);
    const page = (sent) => texture(1024, 688, (x, w, h) => { x.fillStyle = '#f4f7fb'; x.fillRect(0, 0, w, h); x.fillStyle = '#0b1b33'; x.fillRect(0, 0, w, 110); x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = F(48, 700); x.fillText(`أمر فحص المحرك ${LIVE.id}`, w - 44, 72); x.fillStyle = '#12233d'; x.font = F(38, 700); x.fillText('ما وجدته', w - 44, 190); x.font = F(38); x.fillText('اتساخ على حواف ريش المرحلة 3 في الضاغط.', w - 44, 256); x.fillText('علامة على حافة الريشة 7 في المروحة.', w - 44, 320); x.fillStyle = '#4c5f7a'; x.fillText('صورتان مرفقتان. الأدوات 6 من 6.', w - 44, 384); x.fillStyle = sent ? '#187a45' : '#1668c7'; x.beginPath(); x.roundRect(w / 2 - 270, 480, 540, 120, 22); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = F(46, 700); x.fillText(sent ? 'وصلت إلى المدير' : 'أرسل إلى المدير', w / 2, 556); });
    const A = new T.MeshBasicMaterial({ map: page(false), toneMapped: false }), B = page(true), A0 = A.map; mesh(new T.PlaneGeometry(0.268, 0.18), A, [0, 0, 0.0076], [0, 0, 0], tab);
    return (t) => {
      path([[0, [2.9, 1.7, 6.5], [2.9, 1.0, 5.2]], [3, [2.9, 1.62, 5.78], [2.9, 1.0, 5.16]], [8.4, [2.9, 1.62, 5.78], [2.9, 1.0, 5.16]], [11.4, [0.85, 1.7, 3.35], [0.4, 1.15, 2.2]], [14.2, [0.72, 1.82, 2.86], [0.42, 1.16, 2.16]], [16.6, [2.9, 1.62, 5.78], [2.95, 1.0, 5.16]], [18.6, [2.9, 1.62, 5.78], [2.95, 1.0, 5.16]], [20, [2.9, 1.66, 5.95], [2.4, 1.6, 4.0]], [27, [2.9, 1.66, 5.95], [2.4, 1.62, 4.0]]], t); rotor(0.2);
      const pick = ss(12.4, 13.6, t), put = ss(16.8, 17.7, t); let hk = 0, target = lost; if (t < 15) hk = pick; else target = home; right.curl([0.6, 0.68, 0.78, 0.85], 0.75);
      if (t < 13.7) { mirror.position.copy(lost); mirror.rotation.set(0.05, 0.9, 0.06); reach(right, hk, lost, { e: [0.12, 0.05, 0.1], off: [0.01, 0.05, 0.1], sway: t }); }
      else if (t < 17.8) { const c = ss(13.7, 14.4, t), hx = V(0.17, -0.16, -0.46); if (t < 16.6) { reach(right, 1 - c, lost, { e: [0.12, 0.05, 0.1], off: [0.01, 0.05, 0.1], sway: t }); right.visible = true; right.position.lerp(hx, c); right.rotation.set(0.55, 0.25, 0.1); } else { reach(right, put, home, { e: [0.6, 0, 0], off: [0.01, 0.05, 0.1], sway: t }); right.position.lerpVectors(hx, right.position.clone(), put); } cam.updateMatrixWorld(true); right.updateWorldMatrix(true, false); mirror.position.copy(V(-0.012, -0.035, -0.1).applyMatrix4(right.matrixWorld)); right.getWorldQuaternion(mirror.quaternion); if (t > 17.5) { const e = ss(17.5, 17.8, t); mirror.position.lerp(home, e); mirror.quaternion.slerp(new T.Quaternion(), e); } }
      else { mirror.position.copy(home); mirror.quaternion.identity(); reach(right, 1 - ss(17.8, 18.8, t), home, { e: [0.6, 0, 0], off: [0.01, 0.05, 0.1], sway: t }); }
      const up = ss(19, 20.2, t); tab.visible = up > 0.01; tab.position.set(-0.03, mix(-0.5, -0.03, up), -0.4); tab.rotation.set(-0.18, 0.06, 0); left.visible = false; if (up > 0.01) { left.curl([0.3, 0.32, 0.36, 0.4], 0.15); left.visible = true; left.position.set(-0.215, mix(-0.62, -0.135, up), -0.375); left.rotation.set(0.75, -0.35, -0.5); }
      const tap = ss(20.8, 21.7, t) * (1 - ss(22.6, 23.6, t)); if (t > 18.9) { right.curl([0.05, 0.85, 0.95, 1], 0.8); right.visible = tap > 0; right.position.set(mix(0.3, 0.012, tap), mix(-0.42, -0.185, tap), mix(-0.3, -0.27 - 0.02 * ss(21.6, 21.8, t) * (1 - ss(21.9, 22.2, t)), tap)); right.rotation.set(0.62, 0.12, 0.05); } A.map = t > 21.8 ? B : A0;
      frameHud(); const n = t < 3 ? 0 : Math.min(5, Math.floor((t - 1) / 0.6)) ; const all = t > 17.8, cnt = all ? 6 : t < 1 ? 0 : n; if (t < 19.2) { box(1010, 84, 250, 118); text('الأدوات', 1238, 120, 19, C.dim, 700); text(`${cnt} من 6`, 1238, 176, 40, all ? C.ok : t > 4.4 ? C.bad : C.ink, 700); }
      if (t > 1.2 && t < 8.6) xs.forEach((x, i) => { const at = 1.4 + i * 0.5, p = proj(V(2.9 + x, 1.02, 5.38)); if (!p || t < at) return; const miss = i === 4; alpha(ss(at, at + 0.3, t), () => { g.beginPath(); g.arc(p[0], p[1] + 26, 15, 0, 7); g.fillStyle = miss ? C.bad : C.ok; g.fill(); text(miss ? '؟' : '✓', p[0], p[1] + 33, 20, '#08162a', 700, 'center'); }); });
      pin(home, `${names[4]} ناقصة`, ss(4.4, 5, t) * (1 - ss(8.4, 9, t)), { dx: -190, dy: -210, color: C.bad }); pin(lost, 'مرآة الفحص هنا', ss(11, 11.6, t) * (1 - ss(13.2, 13.7, t)), { dx: 120, dy: -150, color: C.warn });
    };
  },
};

const update = SCENES[CLIP.id]();
function draw(t) {
  g.setTransform(hud.width / 1280, 0, 0, hud.height / 720, 0, 0); g.clearRect(0, 0, 1280, 720); g.direction = 'rtl'; SCENES.active = null; update(t); const [s, c] = SCENES.active ?? [scene, cam]; R.render(s, c);
}
function fit() { const w = REC ? 1280 : $('#view').clientWidth, h = REC ? 720 : Math.round(w * 9 / 16), d = REC ? 1 : Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(d); R.setSize(w, h, false); hud.width = Math.round(w * d); hud.height = Math.round(h * d); }
fit(); $('#msg').remove();
if (REC) {
  document.body.classList.add('rec'); const out = document.createElement('canvas'); out.width = 1280; out.height = 720; const o = out.getContext('2d');
  window.__frame = (t, q = 0.92) => { draw(t); o.drawImage(gl, 0, 0, 1280, 720); o.drawImage(hud, 0, 0, 1280, 720); return out.toDataURL('image/jpeg', q).slice(23); }; window.__dur = CLIP.dur;
} else {
  let t = Math.min(CLIP.dur - 0.1, Number(Q.get('t')) || 0), on = true, last = 0; const seek = $('#seek'), play = $('#play'), cap = $('#cap'); seek.max = CLIP.dur; $('#back').href = `../pages/academy.html?clip=${CLIP.id}`; document.title = `${CLIP.title} | عين المهندس`;
  const set = (v) => { on = v; play.textContent = on ? 'إيقاف' : 'تشغيل'; }; play.onclick = () => { if (!on && t >= CLIP.dur - 0.05) t = 0; set(!on); }; seek.oninput = () => { t = +seek.value; }; $('#centre').onclick = () => { look.x = look.y = 0; };
  const v = $('#view'); let d = null; v.onpointerdown = (e) => { d = [e.clientX, e.clientY]; v.setPointerCapture(e.pointerId); }; v.onpointermove = (e) => { if (!d) return; look.x = Math.min(1.3, Math.max(-1.3, look.x + (e.clientX - d[0]) * 0.003)); look.y = Math.min(0.8, Math.max(-0.8, look.y + (e.clientY - d[1]) * 0.003)); d = [e.clientX, e.clientY]; }; v.onpointerup = v.onpointercancel = () => { d = null; };
  addEventListener('keydown', (e) => { const s = { ArrowLeft: [0.08, 0], ArrowRight: [-0.08, 0], ArrowUp: [0, 0.06], ArrowDown: [0, -0.06] }[e.key]; if (e.target === seek) return; if (s) { look.x += s[0]; look.y += s[1]; e.preventDefault(); } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { play.click(); e.preventDefault(); } }); addEventListener('resize', fit);
  const loop = (now) => { requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (on) { t += dt; if (t >= CLIP.dur) { t = CLIP.dur - 0.01; set(false); } } seek.value = t; const c = CLIP.caps.filter((q) => q[0] <= t).pop(); const s = c ? c[1] : ''; if (cap.textContent !== s) cap.textContent = s; draw(t); }; requestAnimationFrame(loop);
}
window.__ready = true;
