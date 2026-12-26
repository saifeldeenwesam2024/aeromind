/* Interactive 3D aircraft. Drawn in code (no downloaded model). Engine colours,
   wear and fan speed come from the readings passed to set(). Falls back to the
   flat SVG aircraft when the browser has no WebGL. */
(function () {
  "use strict";
  const { SENSORS, LEVEL, cycWord } = UI, O = OPS, A = AeroMind, M = A.model, F = M.features;
  const COLOR = { normal: 0x46b978, watch: 0xf0b040, alert: 0xff6a60 };
  const MODS = [["fan", 0.78], ["lpc", 0.42], ["hpc", 0.02], ["comb", -0.42], ["hpt", -0.74], ["lpt", -1.02], ["core", -0.2]];
  const PARTS = {
    cockpit: ["قمرة القيادة", "هنا يرى الطياران قراءات المحركين الأساسية أثناء الطيران."],
    body: ["جسم الطائرة", "مكان الركاب والحقائب. نموذج AeroMind لا يفحص الجسم، ويعمل على المحركات فقط."],
    wing: ["الجناح", "يولّد قوة الرفع التي تحمل الطائرة، وفيه خزانات الوقود، ويُعلّق تحته المحرك."],
    tail: ["الذيل", "يحافظ على اتزان الطائرة، ويساعدها على تغيير اتجاهها."],
    gear: ["عجلات الهبوط", "تحمل وزن الطائرة على الأرض، وتدخل في جسمها بعد الإقلاع."],
  };
  const wear = (f, x) => { const { healthy: h, worn: w } = M.stats[f]; return Math.min(1, Math.max(0, (x[F.indexOf(f)] - h) / (w - h))); };
  const modWear = (m, x) => { const s = F.filter((f) => SENSORS[f][3] === m); return s.reduce((a, f) => a + wear(f, x), 0) / s.length; };
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let lib;
  const load = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement("script"); s.src = `${UI.root}js/vendor/three.classic.js`; s.onload = () => ok(window.THREE); s.onerror = no; document.head.append(s); }));

  /* ---------- geometry helpers ---------- */
  function loft(T, S, upright) {
    const N = 11, P = [], I = [], ring = 2 * N;
    S.forEach((s) => { for (let k = 0; k < ring; k++) {
      const up = k < N, t = up ? k / (N - 1) : 1 - (k - N) / (N - 1);
      const h = 5 * s.t * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4) * s.c * (up ? 1 : -0.75);
      upright ? P.push(h, s.y, s.z - t * s.c) : P.push(s.x, s.y + h, s.z - t * s.c); } });
    for (let j = 0; j < S.length - 1; j++) for (let k = 0; k < ring; k++) { const a = j * ring + k, b = j * ring + ((k + 1) % ring); I.push(a, a + ring, b, b, a + ring, b + ring); }
    const last = (S.length - 1) * ring; for (let k = 1; k < ring - 1; k++) I.push(last, last + k, last + k + 1);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  const lathe = (T, pts, seg = 48) => { const g = new T.LatheGeometry(pts.map(([r, z]) => new T.Vector2(r, z)), seg); g.rotateX(Math.PI / 2); return g; };
  function bladeGeo(T, r0, r1, c0, c1, a0, a1) {
    const g = new T.PlaneGeometry(1, 1, 3, 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i) + 0.5, c = c0 + (c1 - c0) * v, a = a0 + (a1 - a0) * v; p.setXYZ(i, u * c * Math.cos(a), r0 + (r1 - r0) * v, u * c * Math.sin(a) + (0.25 - u * u) * 0.12 * c); }
    g.computeVertexNormals(); return g;
  }
  function stage(T, mat, n, z, r0, r1, c, tw) {
    const m = new T.InstancedMesh(bladeGeo(T, r0, r1, c, c * 0.8, tw, tw * 0.55), mat, n), o = new T.Object3D();
    for (let i = 0; i < n; i++) { o.rotation.z = (i / n) * Math.PI * 2; o.position.z = z; o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; return m;
  }
  function livery(T) {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 2048; const g = c.getContext("2d"), W = 1024, H = 2048;
    g.fillStyle = "#f3f6fa"; g.fillRect(0, 0, W, H); g.fillStyle = "#c9d5e3"; g.fillRect(0, 0, W * 0.17, H); g.fillRect(W * 0.83, 0, W * 0.17, H);
    g.fillStyle = "#1668c7"; g.fillRect(W * 0.17, 0, 12, H); g.fillRect(W * 0.83 - 12, 0, 12, H);
    g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.86); g.lineTo(W / 2, H * 0.7); g.lineTo(W, H * 0.86); g.lineTo(W, H); g.fillStyle = "#0b1b33"; g.fill();
    g.fillStyle = "#1b2c45"; for (let y = 250; y < 1640; y += 27) for (const u of [0.293, 0.707]) { g.beginPath(); g.ellipse(W * u, y, 11, 7.5, 0, 0, 7); g.fill(); }
    g.strokeStyle = "#8fa1b8"; g.lineWidth = 3; for (const y of [205, 1000, 1560]) for (const u of [0.262, 0.678]) g.strokeRect(W * u, y, 62, 34);
    g.fillStyle = "#13233a"; for (const [a, b] of [[0.405, 0.455], [0.462, 0.498], [0.502, 0.538], [0.545, 0.595]]) { g.beginPath(); g.moveTo(W * a, 92); g.lineTo(W * b, 92); g.lineTo(W * b, 128); g.lineTo(W * a, 134); g.fill(); }
    g.fillStyle = "#0f4f9d"; g.font = "700 74px Alexandria, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center";
    for (const [u, r] of [[0.36, 1], [0.64, -1]]) { g.save(); g.translate(W * u, 560); g.rotate((r * Math.PI) / 2); g.fillText("AeroMind", 0, 0); g.restore(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function softDot(T, inner, outer) { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }

  /* ---------- the scene ---------- */
  function build(T, el, api, opts) {
    const canvas = document.createElement("canvas"), R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 2, 0.1, 200), air = new T.Group(); scene.add(air);
    const room = new T.Scene(); room.background = new T.Color(0x5b6f8a); for (const [x, y, z, w, h, k] of [[0, 9, 0, 14, 8, 9], [-10, 3, 4, 4, 8, 5], [10, 2, -3, 4, 8, 4]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); }
    const pm = new T.PMREMGenerator(R), env = pm.fromScene(room, 0.03).texture; pm.dispose(); scene.environment = env; scene.environmentIntensity = 0.55;
    const sun = new T.DirectionalLight(0xfff3e2, 2.3); sun.position.set(6, 12, 9); const rim = new T.DirectionalLight(0x7db8ff, 1.5); rim.position.set(-9, 4, -10); scene.add(sun, rim, new T.HemisphereLight(0xcfe0f5, 0x25364f, 0.8));

    const std = (o) => new T.MeshStandardMaterial({ side: T.DoubleSide, ...o });
    const skin = std({ map: livery(T), roughness: 0.34, metalness: 0.12 }), wingM = std({ color: 0xcfd8e3, roughness: 0.42, metalness: 0.35 }), blue = std({ color: 0x1c5fb0, roughness: 0.4, metalness: 0.2 }), cowl = std({ color: 0xe9eef4, roughness: 0.3, metalness: 0.25 }), lip = std({ color: 0xc4ccd6, roughness: 0.14, metalness: 1 }), steel = std({ color: 0x8993a0, roughness: 0.3, metalness: 0.9 }), rubber = std({ color: 0x1a1f27, roughness: 0.9 });
    const fade = [skin, wingM, blue, steel, rubber], hits = [];
    const add = (geo, mat, part, parent = air) => { const m = new T.Mesh(geo, mat); m.userData.part = part; if (part) hits.push(m); parent.add(m); return m; };

    const prof = []; for (let i = 0; i <= 70; i++) { const z = -8.9 + (17.6 * i) / 70; let r = 1; if (z < -3.6) r = 0.1 + 0.9 * Math.sin((Math.PI / 2) * Math.pow((z + 8.9) / 5.3, 0.8)); if (z > 5.6) r = Math.sqrt(Math.max(0.0004, 1 - ((z - 5.6) / 3.1) ** 2)); prof.push([r, z]); }
    const fus = lathe(T, prof, 64), fp = fus.attributes.position; for (let i = 0; i < fp.count; i++) { const z = fp.getZ(i); if (z < -3.6) fp.setY(i, fp.getY(i) + 0.62 * ((-3.6 - z) / 5.3) ** 1.5); if (z > 5.6) fp.setY(i, fp.getY(i) - 0.24 * ((z - 5.6) / 3.1) ** 2); }
    fus.computeVertexNormals(); add(fus, skin, "body");
    const nose = add(new T.SphereGeometry(0.75, 12, 8), new T.MeshBasicMaterial({ visible: false }), "cockpit"); nose.position.set(0, 0.3, 7.7);
    const wing = loft(T, [{ x: 0.5, y: -0.5, z: 3.3, c: 4.5, t: 0.13 }, { x: 3.2, y: -0.28, z: 1.55, c: 2.75, t: 0.115 }, { x: 8.8, y: 0.42, z: -1.95, c: 1.15, t: 0.1 }, { x: 9.15, y: 0.72, z: -2.25, c: 0.95, t: 0.09 }, { x: 9.38, y: 1.65, z: -3.0, c: 0.5, t: 0.08 }]);
    const htail = loft(T, [{ x: 0.1, y: 0.62, z: -6.2, c: 2, t: 0.1 }, { x: 3.4, y: 0.86, z: -8.1, c: 0.85, t: 0.09 }]);
    for (const s of [1, -1]) { add(wing, wingM, "wing").scale.x = s; add(htail, wingM, "tail").scale.x = s; }
    add(loft(T, [{ y: 0.55, z: -4.6, c: 3.6, t: 0.1 }, { y: 1.35, z: -5.7, c: 2.65, t: 0.1 }, { y: 4.15, z: -7.85, c: 1.35, t: 0.09 }], true), blue, "tail");
    const gear = new T.Group(); air.add(gear);
    for (const [x, z, n] of [[0, 6.2, 0.13], [1.35, -0.4, 0.2], [-1.35, -0.4, 0.2]]) { add(new T.CylinderGeometry(0.06, 0.07, 1.5, 10), steel, "gear", gear).position.set(x, -1.35, z); for (const d of [-0.17, 0.17]) { const w = add(new T.CylinderGeometry(n * 1.9, n * 1.9, 0.16, 20), rubber, "gear", gear); w.rotation.z = Math.PI / 2; w.position.set(x + d, -2.45 + n * 1.9, z); } }

    /* two engines: e[0] is the left wing (nose = +Z, so +X) */
    const engines = [1, -1].map((s, i) => {
      const g = new T.Group(), rot = new T.Group(); g.position.set(3.3 * s, -1.08, 1.9); air.add(g); g.add(rot);
      const own = { cowl: cowl.clone(), lip: lip.clone() }; fade.push(own.cowl, own.lip);
      const shell = [add(lathe(T, [[0.64, 1.22], [0.6, 0.9], [0.62, 0.2], [0.58, -0.7], [0.62, -0.78], [0.76, -0.4], [0.82, 0.3], [0.78, 0.95], [0.7, 1.24]]), own.cowl, "engine", g), add(new T.TorusGeometry(0.675, 0.05, 10, 48), own.lip, "engine", g)]; shell[1].position.z = 1.24; shell.forEach((m) => (m.userData.e = i));
      const pyl = add(new T.BoxGeometry(0.13, 0.5, 2), wingM, "wing", g); pyl.position.set(0, 0.92, -0.35);
      const mods = {}, mats = {};
      for (const [m, z] of MODS) {
        const mt = (mats[m] = std({ color: 0x2d7fd0, roughness: 0.36, metalness: 0.55, emissive: 0x2d7fd0, emissiveIntensity: 0.12 })), q = new T.Group(); q.position.z = z; q.userData.z = z; mods[m] = q; rot.add(q);
        const put = (geo) => { const k = new T.Mesh(geo, mt); q.add(k); return k; };
        if (m === "fan") { q.add(stage(T, mt, 22, 0, 0.15, 0.585, 0.17, 0.95)); put(lathe(T, [[0.17, -0.16], [0.16, 0.05], [0.1, 0.26], [0.004, 0.4]], 28)); }
        if (m === "lpc") for (let k = 0; k < 3; k++) q.add(stage(T, mt, 30, 0.13 - k * 0.12, 0.19, 0.4 - k * 0.025, 0.07, 0.7)), put(new T.CylinderGeometry(0.2, 0.2, 0.09, 28).rotateX(Math.PI / 2)).position.z = 0.13 - k * 0.12;
        if (m === "hpc") for (let k = 0; k < 6; k++) q.add(stage(T, mt, 36, 0.24 - k * 0.09, 0.19 + k * 0.006, 0.345 - k * 0.018, 0.05, 0.6)), put(new T.CylinderGeometry(0.2 + k * 0.006, 0.2 + k * 0.006, 0.07, 28).rotateX(Math.PI / 2)).position.z = 0.24 - k * 0.09;
        if (m === "comb") { put(new T.TorusGeometry(0.25, 0.085, 14, 40)); for (let k = 0; k < 12; k++) { const n = put(new T.CylinderGeometry(0.018, 0.018, 0.16, 8)); const a = (k / 12) * Math.PI * 2; n.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.03); n.rotation.z = a - Math.PI / 2; } }
        if (m === "hpt") q.add(stage(T, mt, 40, 0, 0.18, 0.34, 0.08, -0.8)), put(new T.CylinderGeometry(0.19, 0.19, 0.08, 28).rotateX(Math.PI / 2));
        if (m === "lpt") for (let k = 0; k < 3; k++) q.add(stage(T, mt, 40, 0.1 - k * 0.11, 0.16, 0.36 + k * 0.03, 0.07, -0.7)), put(new T.CylinderGeometry(0.17, 0.17, 0.08, 28).rotateX(Math.PI / 2)).position.z = 0.1 - k * 0.11;
        if (m === "core") put(new T.CylinderGeometry(0.075, 0.075, 2.1, 20).rotateX(Math.PI / 2));
        q.traverse((k) => { if (k.isMesh) { k.userData = { part: "mod", m, e: i }; hits.push(k); } });
      }
      const cone = add(new T.ConeGeometry(0.3, 0.75, 28).rotateX(-Math.PI / 2), steel, "engine", g); cone.position.z = -1.5; cone.userData.e = i;
      const ring = new T.Mesh(new T.TorusGeometry(0.87, 0.03, 10, 64), new T.MeshBasicMaterial({ color: COLOR.normal, transparent: true })); ring.position.z = 0.55; g.add(ring);
      const glow = new T.Sprite(new T.SpriteMaterial({ map: softDot(T, "rgba(255,255,255,.55)", "rgba(255,255,255,0)"), color: COLOR.normal, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); glow.scale.setScalar(3.6); g.add(glow);
      return { g, rot, mods, mats, ring, glow, cone, pyl, shell, own, rpm: 0, level: "normal" };
    });

    /* ground and sky */
    const floor = new T.Group(); scene.add(floor); floor.position.y = -2.46;
    const pad = new T.Mesh(new T.CircleGeometry(14, 72), new T.MeshBasicMaterial({ map: softDot(T, "rgba(60,104,160,.62)", "rgba(20,44,80,0)"), transparent: true, depthWrite: false })); pad.rotation.x = -Math.PI / 2; floor.add(pad);
    const sh = new T.Mesh(new T.PlaneGeometry(16, 20), new T.MeshBasicMaterial({ map: softDot(T, "rgba(3,9,20,.75)", "rgba(3,9,20,0)"), transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; floor.add(sh);
    for (const r of [6, 9.5, 13]) { const l = new T.Mesh(new T.RingGeometry(r - 0.02, r + 0.02, 96), new T.MeshBasicMaterial({ color: 0x5f8fc8, transparent: true, opacity: 0.35, depthWrite: false })); l.rotation.x = -Math.PI / 2; l.position.y = 0.02; floor.add(l); }
    const clouds = new T.Group(), cm = new T.SpriteMaterial({ map: softDot(T, "rgba(255,255,255,.5)", "rgba(255,255,255,0)"), transparent: true, depthWrite: false, opacity: 0 }); scene.add(clouds);
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 70; i++) { const s = new T.Sprite(cm), side = rnd() < 0.5 ? -1 : 1; s.position.set(side * (6 + rnd() * 24), -5 - rnd() * 8 + (i % 5 ? 0 : 9), rnd() * 90 - 45); s.scale.set(7 + rnd() * 10, 2.5 + rnd() * 3, 1); clouds.add(s); }

    /* labels */
    el.classList.add("p3d"); el.innerHTML = ""; const layer = document.createElement("div"); layer.className = "p3l"; el.append(canvas, layer);
    canvas.tabIndex = 0; canvas.setAttribute("role", "img");
    const tagE = engines.map((_, i) => { const b = document.createElement("button"); b.className = "p3e"; b.onclick = () => view(`e${i}`); layer.append(b); return b; });
    const tagM = MODS.map(([m]) => { const b = document.createElement("button"); b.className = "p3m"; b.onclick = () => pickMod(m); layer.append(b); return b; });
    const card = document.createElement("div"); card.className = "p3c"; card.hidden = true; card.setAttribute("role", "status"); layer.append(card);

    /* camera state */
    const VIEW = { all: { t: [0, 0.1, -0.2], d: 23.5, y: 0.6, p: 0.3 }, xray: { t: [0, -0.3, 0.6], d: 18, y: 0.5, p: 0.42 }, e0: { t: [3.3, -1.1, 1.75], d: 6.4, y: 1.15, p: 0.2 }, e1: { t: [-3.3, -1.1, 1.75], d: 6.4, y: -1.15, p: 0.2 } };
    const c = { yaw: 0.2, pitch: 0.5, d: 34, t: new T.Vector3() }, g = { yaw: VIEW.all.y, pitch: VIEW.all.p, d: VIEW.all.d, t: new T.Vector3(...VIEW.all.t) };
    let mode = "all", fly = false, spin = !still, ex = 0, xr = 0, sky = 0, seen = true, last = 0, sel = null, data = null, dirty = 3;
    const wide = () => Math.max(1, 1.75 / cam.aspect);
    function view(n) { mode = VIEW[n] ? n : "all"; const v = VIEW[mode]; g.yaw = v.y; g.pitch = v.p; g.d = v.d; g.t.set(...v.t); spin = !still && mode === "all"; card.hidden = true; sel = null; dirty = 90; opts.onView?.(mode); if (mode[0] === "e") pickMod(worstMod(+mode[1])); }
    const worstMod = (i) => (data ? MODS.map(([m]) => [m, modWear(m, data[i].x)]).sort((a, b) => b[1] - a[1])[0][0] : "hpc");
    function pickMod(m) { if (mode[0] !== "e" || !data) return; sel = m; const x = data[+mode[1]].x, s = F.filter((f) => SENSORS[f][3] === m); card.hidden = false; card.innerHTML = `<b>${O.MODULE[m]}</b><span>${((w) => w > 0.66 ? "قراءاته تشبه محركًا قرب نهاية عمره. ابدأ الفحص منه." : w > 0.33 ? "قراءاته بدأت تبتعد عن المحرك السليم." : "قراءاته تشبه محركًا سليمًا.")(modWear(m, x))}</span><span class="muted">${s.map((f) => SENSORS[f][0]).join("، ")}</span>`; dirty = 30; }
    function info(k) { opts.onPart?.(k); card.hidden = false; card.innerHTML = `<b>${PARTS[k][0]}</b><span>${PARTS[k][1]}</span>`; }

    /* pointer: drag to turn, tap to pick, pinch or ctrl+wheel to zoom */
    const pts = new Map(); let moved = 0, pinch = 0; const ray = new T.Raycaster(), v2 = new T.Vector2();
    const zoom = (k) => { g.d = Math.min(42, Math.max(5, g.d * k)); dirty = 60; };
    const at = (e) => { const b = canvas.getBoundingClientRect(); v2.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); ray.setFromCamera(v2, cam);
      const inside = mode[0] === "e", h = ray.intersectObjects(hits, false).filter((q) => { const u = q.object.userData; if (inside) return u.part === "mod" && u.e === +mode[1]; return u.part !== "mod" && !(u.part === "gear" && fly); })[0]; return h?.object.userData; };
    canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; spin = false; };
    canvas.onpointermove = (e) => { const o = pts.get(e.pointerId); if (!o) { if (e.pointerType === "mouse") canvas.style.cursor = at(e) ? "pointer" : "grab"; return; }
      const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 2) { const [a, b] = [...pts.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / q); pinch = q; return; }
      g.yaw -= dx * 0.0075; g.pitch = Math.min(1.45, Math.max(fly ? -0.7 : -0.05, g.pitch + dy * 0.006)); dirty = 60; };
    const end = (e) => { if (!pts.delete(e.pointerId)) return; pinch = 0; if (e.type !== "pointerup" || moved > 7) return; const u = at(e); if (!u) { card.hidden = true; sel = null; dirty = 5; return; } if (u.part === "mod") pickMod(u.m); else if (u.part === "engine") view(`e${u.e}`); else info(u.part); };
    canvas.onpointerup = canvas.onpointercancel = end;
    canvas.addEventListener("wheel", (e) => { if (!e.ctrlKey && document.activeElement !== canvas) return; e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0014)); }, { passive: false });
    canvas.onkeydown = (e) => { const k = { ArrowLeft: [0.16, 0], ArrowRight: [-0.16, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (k) { g.yaw += k[0]; g.pitch = Math.min(1.45, Math.max(-0.05, g.pitch + k[1])); spin = false; dirty = 60; } else if (e.key === "+" || e.key === "=") zoom(0.88); else if (e.key === "-") zoom(1.14); else if (e.key === "Escape") view("all"); else return; e.preventDefault(); };

    const tmp = new T.Vector3(), lo = new T.Color(0x2d7fd0), mid = new T.Color(0xd9b86a), hi = new T.Color(0xd9483b);
    const heat = (t, o) => (t < 0.5 ? o.lerpColors(lo, mid, t * 2) : o.lerpColors(mid, hi, t * 2 - 1));
    function set(d) { data = d; d.forEach((q, i) => { const e = engines[i]; e.level = q.level; e.rpm = q.x[F.indexOf("s8")]; e.ring.material.color.setHex(COLOR[q.level]); e.glow.material.color.setHex(COLOR[q.level]); for (const [m] of MODS) { heat(modWear(m, q.x), e.mats[m].color); e.mats[m].emissive.copy(e.mats[m].color); }
      tagE[i].className = `p3e ${q.level}`; tagE[i].innerHTML = `المحرك ${q.id}<b>${LEVEL[q.level]}</b>`; });
      MODS.forEach(([m], k) => (tagM[k].textContent = O.MODULE[m])); canvas.setAttribute("aria-label", `طائرة ثلاثية الأبعاد. ${d.map((q) => `المحرك ${q.id}: ${Math.round(q.rul)} ${cycWord(q.rul)}، ${LEVEL[q.level]}`).join(". ")}`); if (sel) pickMod(sel); dirty = Math.max(dirty, 3); }
    const place = (b, p, on) => { tmp.copy(p).project(cam); on = on && tmp.z < 1; b.style.visibility = on ? "visible" : "hidden"; if (on) { const w = el.clientWidth, h = el.clientHeight, bw = b.offsetWidth / 2 + 6; b.style.transform = `translate(${Math.min(w - bw, Math.max(bw, ((tmp.x + 1) / 2) * w))}px,${Math.min(h - 24, Math.max(24, ((1 - tmp.y) / 2) * h))}px) translate(-50%,-50%)`; } };
    function size() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = 5; }
    const wire = document.createElementNS("http://www.w3.org/2000/svg", "svg"); wire.setAttribute("class", "p3w2"); wire.innerHTML = "<line/><line/>"; layer.prepend(wire);
    const p1 = new T.Vector3(), q1 = new T.Vector3();
    const e2 = (i) => engines[i].level;
    function frame(now) {
      if (!el.isConnected) { R.dispose(); return; } requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (!seen || document.hidden) return;
      const busy = spin || fly || !still || dirty > 0; if (!busy) return; if (dirty > 0) dirty--;
      const k = 1 - Math.exp(-dt * 4.2), eng = mode[0] === "e"; if (spin && !pts.size) g.yaw += dt * 0.13;
      c.yaw += (g.yaw - c.yaw) * k; c.pitch += (g.pitch - c.pitch) * k; c.d += (g.d * (eng ? Math.max(1, 1.3 / cam.aspect) : wide()) - c.d) * k; c.t.lerp(g.t, k);
      ex += ((eng ? 1 : 0) - ex) * k; xr += ((mode === "xray" ? 1 : 0) - xr) * k; sky += ((fly ? 1 : 0) - sky) * k * 0.6;
      const op = Math.max(0, 1 - xr * 0.86 - ex * 1.06);
      fade.forEach((m) => { m.opacity = op; const tr = op < 0.985; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.depthWrite = !tr; m.visible = op > 0.015; });
      gear.scale.setScalar(Math.max(0.001, 1 - sky)); gear.position.y = sky * 0.5; gear.visible = sky < 0.97;
      floor.visible = sky < 0.98 && ex < 0.9; floor.children.forEach((m, i) => (m.material.opacity = [1, 1, 0.35, 0.35, 0.35][i] * (1 - sky) * (1 - ex))); cm.opacity = sky * (1 - ex); clouds.visible = sky > 0.02; if (!still) clouds.children.forEach((s) => { s.position.z -= dt * 16; if (s.position.z < -45) s.position.z += 90; });
      air.rotation.z = still ? 0 : sky * Math.sin(now / 2600) * 0.09; air.position.y = still ? 0 : sky * Math.sin(now / 1900) * 0.25;
      engines.forEach((e, i) => { const me = eng && +mode[1] === i; e.g.visible = !eng || me || ex < 0.85; if (!still) for (const m in e.mods) if (m !== "comb") e.mods[m].rotation.z -= dt * (e.rpm / 2388) * (eng ? 0.5 : fly ? 14 : 3);
        for (const [m] of MODS) { const q = e.mods[m]; q.position.z = m === "core" ? q.userData.z : q.userData.z * (1 + (me ? ex : 0) * 1.35); q.scale.z = m === "core" ? 1 + (me ? ex : 0) * 1.2 : 1; const on = me && sel === m; e.mats[m].emissiveIntensity += ((on ? 0.75 : xr > 0.5 || me ? 0.28 : 0.1) - e.mats[m].emissiveIntensity) * k; }
        const pulse = e.level === "alert" && !still ? 0.72 + 0.28 * Math.sin(now / 260) : 0.8; e.ring.material.opacity = 1 - ex; e.ring.visible = ex < 0.9; e.glow.material.opacity = (e.level === "normal" ? 0.22 : 0.6) * pulse * (1 - ex); e.glow.visible = ex < 0.9; });
      const cp = Math.cos(c.pitch); cam.position.set(c.t.x + c.d * cp * Math.sin(c.yaw), c.t.y + c.d * Math.sin(c.pitch), c.t.z + c.d * cp * Math.cos(c.yaw)); if (!fly && cam.position.y < -2.2) cam.position.y = -2.2; cam.lookAt(c.t); R.render(scene, cam);
      /* near engine: label below it; far engine: label above it; a line joins each pair */
      const sp = engines.map((e) => { e.g.getWorldPosition(p1); const dist = p1.distanceTo(cam.position); p1.z += 0.6; p1.project(cam); return { x: ((p1.x + 1) / 2) * el.clientWidth, y: ((1 - p1.y) / 2) * el.clientHeight, dist }; });
      sp.forEach((q, i) => { const o = sp[1 - i], near = q.dist < o.dist, b = tagE[i], ln = wire.children[i], w = el.clientWidth, h = el.clientHeight, bw = b.offsetWidth / 2 + 6, on = !eng && ex < 0.5, off = Math.min(118, h * 0.27);
        b.style.visibility = ln.style.visibility = on ? "visible" : "hidden"; if (!on) return; const x = Math.min(w - bw, Math.max(bw, q.x + (q.x >= o.x ? 26 : -26))), y = Math.min(h - 44, Math.max(44, q.y + (near ? off : -off * 1.15)));
        b.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; ln.setAttribute("x1", q.x); ln.setAttribute("y1", q.y); ln.setAttribute("x2", x); ln.setAttribute("y2", y); ln.setAttribute("stroke", `#${COLOR[e2(i)].toString(16)}`); });
      MODS.forEach(([m], j) => { const e = engines[eng ? +mode[1] : 0]; e.mods[m].getWorldPosition(q1); q1.y += j % 2 || m === "core" ? -0.62 : 0.75; place(tagM[j], q1, eng && ex > 0.6); tagM[j].classList.toggle("on", sel === m); });
    }
    new ResizeObserver(size).observe(el); new IntersectionObserver((r) => { seen = r[0].isIntersecting; dirty = 5; }).observe(el); size();
    requestAnimationFrame(frame);
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    Object.assign(api, { set, view, zoom, fly: (on) => { fly = on; el.classList.toggle("sky", on); dirty = 120; }, ready: true, state: () => ({ mode, fly, sel, yaw: c.yaw, d: c.d, pix: () => { R.render(scene, cam); const gl = R.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 40) n++; return n / (w * h); } }) });
    if (api.pending) set(api.pending); if (api.wantView) view(api.wantView);
  }

  /* data = two entries {id, x, rul, level}. bar = button row element. */
  function mount(el, opts = {}) {
    const api = { ready: false, set(d) { this.pending = d; if (this.flat) flat(d); }, view(v) { this.wantView = v; }, zoom() {}, fly() {} };
    const flat = (d) => { el.innerHTML = `<div class="jetbig">${O.jet({ name: "", e: d }, true)}</div><p class="small muted">متصفحك لا يعرض الرسم ثلاثي الأبعاد، فهذا رسم مسطح.</p>`; };
    el.innerHTML = '<p class="p3w">جارٍ تجهيز الطائرة…</p>';
    if (opts.bar) {
      opts.bar.className = "p3b"; opts.bar.innerHTML = [["all", "الطائرة"], ["xray", "انظر داخلها"], ["e0", "المحرك الأيسر"], ["e1", "المحرك الأيمن"]].map(([v, t]) => `<button data-v="${v}" aria-pressed="${v === "all"}">${t}</button>`).join("") + '<button data-fly aria-pressed="false">في الجو</button><span class="p3z"><button data-z="0.82" aria-label="قرّب">+</button><button data-z="1.22" aria-label="أبعد">−</button></span>';
      const prev = opts.onView; opts.onView = (v) => { opts.bar.querySelectorAll("[data-v]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === v)); prev?.(v); };
      opts.bar.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.v) api.view(b.dataset.v); else if (b.dataset.z) api.zoom(+b.dataset.z); else { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); api.fly(on); } };
    }
    load().then((T) => build(T, el, api, opts)).catch((e) => { console.warn("3D aircraft unavailable:", e); api.flat = true; if (opts.bar) opts.bar.hidden = true; if (api.pending) flat(api.pending); });
    return api;
  }
  window.PLANE3D = { mount, modWear };
})();
