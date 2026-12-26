/* Shared page shell, sensor glossary, chart helper, and local database. */
(function () {
  "use strict";
  const inPages = /\/pages\//.test(location.pathname);
  const root = inPages ? "../" : "";
  const NAV = [
    ["index.html", "الرئيسية"], ["pages/lab.html", "مختبر الذكاء"], ["pages/twin.html", "التوأم الرقمي"],
    ["pages/desk.html", "مكتب الصيانة"], ["pages/vr.html", "تجربة VR"], ["pages/airline.html", "التطبيق والأثر"],
    ["pages/about.html", "عن المشروع"],
  ];
  const file = location.pathname.split("/").pop() || "index.html";
  const nav = NAV.map(([h, t]) => `<a href="${root}${h}"${h.endsWith(file) ? ' aria-current="page"' : ""}>${t}</a>`).join("");
  document.body.insertAdjacentHTML("afterbegin", `<a class="skip" href="#main">إلى المحتوى</a>
    <header class="top"><div class="wrap"><a class="brand" href="${root}index.html"><img src="${root}assets/img/logo.svg" alt="">AeroMind</a>
    <button class="burger" aria-expanded="false">القائمة</button><nav class="nav" aria-label="أقسام الموقع">${nav}</nav></div></header>`);
  const burger = document.querySelector(".burger"), menu = document.querySelector(".nav");
  burger.onclick = () => burger.setAttribute("aria-expanded", menu.classList.toggle("open"));
  document.body.insertAdjacentHTML("beforeend", `<footer class="foot"><div class="wrap stack"><p>AeroMind نموذج أولي تعليمي لدعم قرار الصيانة. بياناته من محاكاة NASA C-MAPSS، ولم يُختبر على طائرات أو شركات طيران، ولا يحل محل الإجراءات المعتمدة.</p>
    <p>مشروع الطالب سيف الدين وسام السيد. <a href="${root}pages/about.html">كيف بُني المشروع وما حدوده</a></p></div></footer>`);

  /* name, unit, plain explanation, engine module */
  const SENSORS = {
    s2: ["حرارة خرج الضاغط المنخفض", "°R", "حرارة الهواء بعد أول مرحلة ضغط", "lpc"],
    s3: ["حرارة خرج الضاغط العالي", "°R", "حرارة الهواء بعد ثاني مرحلة ضغط", "hpc"],
    s4: ["حرارة خرج التوربين", "°R", "حرارة الغاز بعد خروجه من التوربين", "lpt"],
    s7: ["الضغط الكلي لخرج الضاغط", "psia", "ضغط الهواء الخارج من الضاغط العالي", "hpc"],
    s8: ["سرعة المروحة", "rpm", "سرعة دوران المروحة الأمامية", "fan"],
    s9: ["سرعة القلب", "rpm", "سرعة دوران الجزء الداخلي من المحرك", "core"],
    s11: ["الضغط الساكن للضاغط", "psia", "ضغط الهواء عند خرج الضاغط العالي", "hpc"],
    s12: ["نسبة الوقود إلى الضغط", "", "كمية الوقود مقارنة بضغط الضاغط", "comb"],
    s13: ["سرعة المروحة المصححة", "rpm", "سرعة المروحة بعد حساب أثر الجو", "fan"],
    s14: ["سرعة القلب المصححة", "rpm", "سرعة القلب بعد حساب أثر الجو", "core"],
    s15: ["نسبة التحويل", "", "الهواء المار حول القلب مقارنة بالهواء المار داخله", "fan"],
    s17: ["طاقة هواء السحب", "", "طاقة الهواء المسحوب من الضاغط", "hpc"],
    s20: ["هواء تبريد التوربين العالي", "lbm/s", "كمية الهواء التي تبرّد التوربين الأول", "hpt"],
    s21: ["هواء تبريد التوربين المنخفض", "lbm/s", "كمية الهواء التي تبرّد التوربين الأخير", "lpt"],
  };
  const LEVEL = { normal: "سليم", watch: "مراقبة", alert: "تنبيه" };
  const LEVEL_TEXT = {
    normal: "لا يرى النموذج علامات تآكل واضحة. استمر في المتابعة المعتادة.",
    watch: "بدأت القراءات تتغير. راقب المحرك وخطط لفحصه.",
    alert: "القراءات تشبه محركات اقتربت من نهاية عمرها. يُقترح فحص قبل الموعد المعتاد.",
  };
  const fmt = (v, d = 0) => `<span class="num">${Number(v).toFixed(d)}</span>`;
  const tag = (l) => `<span class="tag ${l}">${LEVEL[l]}</span>`;
  // Arabic counts 3 to 10 with the plural noun.
  const cycWord = (n) => { const r = Math.round(n) % 100; return r >= 3 && r <= 10 ? "دورات" : "دورة"; };
  const cycles = (n) => `${fmt(n)} ${cycWord(n)}`;

  /* Line chart with crosshair. series: [{name,color,values}], x = cycle 1..n */
  function lineChart(el, { series, yMax, yMin = 0, zones = [], xLabel = "دورة التشغيل", mark, unit = "", height = 260, decimals = 0, total }) {
    const W = 760, H = height, L = 46, R = 14, T = 12, B = 40;
    const n = total || Math.max(...series.map((s) => s.values.length));
    const X = (i) => L + (i / Math.max(1, n - 1)) * (W - L - R), Y = (v) => T + (1 - (v - yMin) / (yMax - yMin)) * (H - T - B);
    const ticks = [0, 1, 2, 3, 4].map((k) => yMin + ((yMax - yMin) * k) / 4);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${series.map((a) => a.name).join("، ")}">`;
    zones.forEach((z) => (s += `<rect x="${L}" width="${W - L - R}" y="${Y(z.to)}" height="${Y(z.from) - Y(z.to)}" fill="${z.color}"/>`));
    ticks.forEach((t) => (s += `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" stroke="#dbe4ee"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end">${t.toFixed(decimals)}</text>`));
    for (let k = 0; k <= 4; k++) { const i = Math.round(((n - 1) * k) / 4); s += `<text x="${X(i)}" y="${H - 20}" text-anchor="middle">${i + 1}</text>`; }
    s += `<text x="${(L + W - R) / 2}" y="${H - 3}" text-anchor="middle" direction="rtl">${xLabel}</text>`;
    series.forEach((a) => (s += `<path d="${a.values.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join("")}" fill="none" stroke="${a.color}" stroke-width="2.5" stroke-linejoin="round"${a.dash ? ' stroke-dasharray="7 5"' : ""}/>`));
    if (mark != null) { const v = series[0].values[mark]; s += `<line x1="${X(mark)}" x2="${X(mark)}" y1="${T}" y2="${H - B}" stroke="#12233d" stroke-dasharray="3 4"/><circle cx="${X(mark)}" cy="${Y(v)}" r="6" fill="${series[0].color}" stroke="#fff" stroke-width="2"/>`; }
    s += `<line class="cross" y1="${T}" y2="${H - B}" stroke="#4c5f7a" visibility="hidden"/></svg><div class="tip"></div>`;
    el.classList.add("chart"); el.innerHTML = s;
    const svg = el.querySelector("svg"), tip = el.querySelector(".tip"), cross = el.querySelector(".cross");
    svg.onpointermove = (e) => {
      const b = svg.getBoundingClientRect(), i = Math.round((((e.clientX - b.left) / b.width) * W - L) / (W - L - R) * (n - 1));
      if (i < 0 || i >= n) return svg.onpointerleave();
      cross.setAttribute("x1", X(i)); cross.setAttribute("x2", X(i)); cross.setAttribute("visibility", "visible");
      tip.innerHTML = `الدورة ${i + 1}` + series.filter((a) => a.values[i] != null).map((a) => `<br>${a.name}: ${fmt(a.values[i], unit === "raw" ? 2 : 0)}`).join("");
      tip.style.opacity = 1; const px = (X(i) / W) * b.width;
      tip.style.left = Math.min(b.width - tip.offsetWidth, Math.max(0, px - tip.offsetWidth / 2)) + "px"; tip.style.top = "6px";
    };
    svg.onpointerleave = () => { tip.style.opacity = 0; cross.setAttribute("visibility", "hidden"); };
  }

  /* IndexedDB, with an in-memory fallback when the browser blocks it. */
  const db = (() => {
    const mem = new Map();
    const open = new Promise((ok) => {
      try {
        const r = indexedDB.open("aeromind", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("orders", { keyPath: "id" });
        r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
      } catch { ok(null); }
    });
    const run = async (mode, fn, alt) => {
      const d = await open; if (!d) return alt();
      return new Promise((ok, no) => { const q = fn(d.transaction("orders", mode).objectStore("orders")); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
    };
    return {
      all: () => run("readonly", (s) => s.getAll(), () => [...mem.values()]),
      put: (o) => run("readwrite", (s) => s.put(o), () => mem.set(o.id, o)),
      clear: () => run("readwrite", (s) => s.clear(), () => mem.clear()),
      persistent: async () => !!(await open),
    };
  })();

  function toast(t) {
    const e = document.createElement("div"); e.className = "toast"; e.setAttribute("role", "status"); e.textContent = t;
    document.body.append(e); setTimeout(() => e.remove(), 2800);
  }
  /* Clear example engines, picked by rule: smallest error in each true level. */
  function examples() {
    const A = window.AeroMind, all = window.AEROMIND_ENGINES.map((e) => {
      const p = A.predict(e.x[e.x.length - 1]), t = Math.min(A.model.cap, e.rul);
      return { id: e.id, err: Math.abs(p.rul - t), level: A.levelOf(e.rul), pred: p.level };
    });
    const best = (l) => all.filter((e) => e.level === l && e.pred === l).sort((a, b) => a.err - b.err)[0].id;
    return { normal: best("normal"), watch: best("watch"), alert: best("alert"), wrong: all.filter((e) => e.level === "alert").sort((a, b) => b.err - a.err)[0].id };
  }
  const param = (k) => new URLSearchParams(location.search).get(k);
  window.UI = { root, SENSORS, LEVEL, LEVEL_TEXT, fmt, tag, cycles, cycWord, lineChart, db, toast, examples, param, $: (q) => document.querySelector(q) };
})();
