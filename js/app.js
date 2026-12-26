/* Shared page shell, sensor glossary, chart helper, and local database. */
(function () {
  "use strict";
  const inPages = /\/pages\//.test(location.pathname);
  const root = inPages ? "../" : "";
  const NAV = [
    ["pages/dashboard.html", "لوحة المنصة", "M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z", "التشغيل"],
    ["pages/risk.html", "توقع الخطر", "M12 2l9 4v6c0 5-3.800 8.700-9 10-5.200-1.300-9-5-9-10V6zM11 7v6h2V7zM11 15v2h2v-2z"],
    ["pages/fleet.html", "إدارة الطائرات", "M12 2c1 0 1.600 1.500 1.600 3v4.500L22 14v2l-8.400-2.500V19l2.400 1.700V22L12 21l-4 1v-1.300L10.400 19v-5.500L2 16v-2l8.400-4.500V5c0-1.500.6-3 1.600-3z"],
    ["pages/desk.html", "المهندسون والمهام", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM1 21c0-4 3.500-7 8-7s8 3 8 7zM17 3.500a3.500 3.500 0 0 1 0 7zM18.500 14c2.600.8 4.500 3.400 4.500 7h-3.500c0-2.700-.4-5-1-7z"],
    ["pages/vr.html", "تجربة VR", "M2 7h20v11h-6l-2.500-3h-3L8 18H2zM7.500 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM16.500 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"],
    ["pages/academy.html", "مكتبة التدريب", "M12 3L1 9l11 6 9-4.900V17h2V9zM5 13.200V17c0 2 3.500 4 7 4s7-2 7-4v-3.800l-7 3.800z", "التعلّم والتقنية"],
    ["pages/tech.html", "كيف تعمل التقنية", "M4 4h6v6H4zM14 14h6v6h-6zM6 11h2v5h5v2H6zM11 6h7v7h-2V8h-5z"],
    ["pages/lab.html", "مختبر الذكاء", "M9 2h6v2h-1v5l6 11c.5 1-.2 2-1.300 2H5.300C4.200 22 3.500 21 4 20l6-11V4H9z"],
    ["pages/airline.html", "البيئة والأثر", "M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z", "المشروع"],
    ["pages/about.html", "عن المشروع", "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM11 7h2v2h-2zM11 11h2v6h-2z"],
  ];
  const file = location.pathname.split("/").pop() || "index.html", land = document.body.classList.contains("land");
  const nav = NAV.map(([h, t, d, group]) => `${group ? `<span class="ngroup">${group}</span>` : ""}<a href="${root}${h}"${h.endsWith(file) ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>${t}</a>`).join("");
  const links = land ? [["#problem", "المشكلة"], ["pages/risk.html", "توقع الخطر"], ["pages/academy.html", "مكتبة التدريب"], ["pages/about.html", "عن المشروع"], ["pages/dashboard.html", "ادخل المنصة"]].map(([h, t], i) => `<a href="${h}"${i === 4 ? ' class="go"' : ""}>${t}</a>`).join("") : `${nav}<p class="nstat"><i></i>النموذج يعمل داخل متصفحك. البيانات محاكاة من ناسا.</p>`;
  document.body.insertAdjacentHTML("afterbegin", `<a class="skip" href="#main">إلى المحتوى</a>
    <header class="top"><div class="wrap"><a class="brand" href="${root}index.html"><img src="${root}assets/img/logo.svg" alt="">AeroMind</a>
    <button class="burger" aria-expanded="false">القائمة</button><nav class="nav" aria-label="أقسام الموقع">${links}</nav></div></header>`);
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
  function lineChart(el, { series, yMax, yMin = 0, zones = [], xLabel = "دورة التشغيل", mark, unit = "", height = 260, decimals = 0, total, x0 = 1, xName = "الدورة" }) {
    const W = 760, H = height, L = 46, R = 14, T = 12, B = 40;
    const n = total || Math.max(...series.map((s) => s.values.length));
    const X = (i) => L + (i / Math.max(1, n - 1)) * (W - L - R), Y = (v) => T + (1 - (v - yMin) / (yMax - yMin)) * (H - T - B);
    const ticks = [0, 1, 2, 3, 4].map((k) => yMin + ((yMax - yMin) * k) / 4);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${series.map((a) => a.name).join("، ")}">`;
    zones.forEach((z) => (s += `<rect x="${L}" width="${W - L - R}" y="${Y(z.to)}" height="${Y(z.from) - Y(z.to)}" fill="${z.color}"/>`));
    ticks.forEach((t) => (s += `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" stroke="#dbe4ee"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end">${t.toFixed(decimals)}</text>`));
    for (let k = 0; k <= 4; k++) { const i = Math.round(((n - 1) * k) / 4); s += `<text x="${X(i)}" y="${H - 20}" text-anchor="middle">${i + x0}</text>`; }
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
      tip.innerHTML = `${xName} ${i + x0}` + series.filter((a) => a.values[i] != null).map((a) => `<br>${a.name}: ${fmt(a.values[i], unit === "raw" ? 2 : 0)}`).join("");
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
      remove: (id) => run("readwrite", (s) => s.delete(id), () => mem.delete(id)),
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
