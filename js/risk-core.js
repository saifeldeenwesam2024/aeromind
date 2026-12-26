/* Risk layer. Turns the model's remaining-life prediction into the chance of
   reaching failure within the next h flights, using the table learned on
   held-out engines (ml/risk.py). One cycle in the data is read as one flight. */
(function () {
  "use strict";
  const R = window.AEROMIND_RISK, O = window.OPS, A = AeroMind, M = A.model, F = M.features;
  const LIMIT = 0.05; /* example limit; an airline would set its own */
  const cell = (k, p) => { const a = Math.floor(p), b = Math.min(M.cap, a + 1); return R.t[k][a] + (R.t[k][b] - R.t[k][a]) * (p - a); };
  function at(rul, h) {
    if (h <= 0) return 0;
    const j = R.h.findIndex((v) => v >= h), hi = cell(j, rul), h1 = R.h[j], h0 = j ? R.h[j - 1] : 0, lo = j ? cell(j - 1, rul) : 0;
    return lo + ((hi - lo) * (h - h0)) / (h1 - h0);
  }
  const level = (p) => (p >= 0.5 ? "alert" : p >= 0.1 ? "watch" : "normal");
  const WORD = { normal: "خطر منخفض", watch: "خطر متوسط", alert: "خطر مرتفع" };
  const tag = (l) => `<span class="tag ${l}">${WORD[l]}</span>`;
  /* Rounded to 5 points: the data does not support a finer number. */
  const pct = (p) => (p < 0.05 ? 'أقل من <span class="num">5%</span>' : p > 0.95 ? 'أكثر من <span class="num">95%</span>' : `<span class="num">${Math.round(p * 20) * 5}%</span>`);
  /* Longest wait (in flights) that keeps the risk under the limit. */
  const wait = (rul) => { let w = 0; for (const h of R.h) if (at(rul, h) < LIMIT) w = h; else break; return w; };
  function advice(rul) {
    const w = wait(rul);
    if (w < 10) return { k: "now", level: "alert", title: "رتّب الفحص الآن", text: "الانتظار يرفع الخطر بسرعة." };
    if (w < 30) return { k: "soon", level: "watch", title: "افحصه خلال 10 رحلات", text: "يوجد وقت قصير لتجهيز الفريق والقطع." };
    if (w < 60) return { k: "plan", level: "watch", title: "افحصه خلال 30 رحلة", text: "يوجد وقت كافٍ للتخطيط بهدوء." };
    return { k: "ok", level: "normal", title: "استمر في المتابعة المعتادة", text: "لا تظهر علامات خطر قريبة." };
  }
  /* Fourteen readings grouped into four things an engineer can name. */
  const GROUPS = [["heat", "الحرارة", ["s2", "s3", "s4"]], ["press", "الضغط", ["s7", "s11"]], ["speed", "سرعة الدوران", ["s8", "s9", "s13", "s14"]], ["air", "الوقود وهواء التبريد", ["s12", "s15", "s17", "s20", "s21"]]];
  const memo = new Map();
  function factors(e) {
    if (!memo.has(e.id)) {
      const c = O.causes(e);
      memo.set(e.id, GROUPS.map(([k, name, s]) => { const push = -c.filter((q) => s.includes(q.f)).reduce((a, q) => a + q.v, 0); return { k, name, push, state: push > 12 ? "alert" : push > 4 ? "watch" : "normal", text: push > 12 ? "يرفع الخطر بوضوح" : push > 4 ? "بدأ يرفع الخطر" : "لا يرفع الخطر" }; }).sort((a, b) => b.push - a.push));
    }
    return memo.get(e.id);
  }
  const bars = (e) => { const f = factors(e), m = Math.max(20, ...f.map((q) => q.push)); return `<div class="fac">${f.map((q) => `<div><b>${q.name}</b><span class="prog"><i class="${q.state}" style="width:${Math.max(3, (Math.max(0, q.push) / m) * 100)}%"></i></span><span class="muted">${q.text}</span></div>`).join("")}</div>`; };
  /* Fuel flow = (fuel flow / Ps30) x Ps30, compared with healthy engines. */
  const ff0 = M.stats.s12.healthy * M.stats.s11.healthy;
  const fuel = (x) => Math.max(0, (x[F.indexOf("s12")] * x[F.indexOf("s11")]) / ff0 - 1);
  const inside = (id) => `${UI.root}pages/fleet.html?plane=${O.planeOf(id).id}&in=${id}`;
  const flights = (n) => `${UI.fmt(n)} ${n % 100 >= 3 && n % 100 <= 10 ? "رحلات" : "رحلة"}`;

  /* Outside check, filled in by the engineer. The model does not see the airframe. */
  const ZONES = [
    ["cockpit", "المقدمة والزجاج", "خدوش أو شروخ في الزجاج، وانسداد في فتحات قياس السرعة."],
    ["body", "جسم الطائرة والأبواب", "انبعاج أو خدش عميق، وغلق كل الأبواب والأغطية."],
    ["wing", "الجناحان", "انبعاج في الحافة الأمامية، أو تسرب وقود، أو جليد."],
    ["cowl", "المحركان من الخارج", "أثر اصطدام على ريش المروحة، أو تسرب زيت، أو غطاء غير محكم."],
    ["gear", "عجلات الهبوط", "تآكل الإطارات، وتسرب سائل الهيدروليك."],
    ["tail", "الذيل", "انبعاج أو جزء متحرك غير سليم."],
  ];
  const KEY = "aeromind-outside"; let mem = {};
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return mem; } };
  function mark(plane, zone, v) { const d = read(); d[plane] = { ...d[plane] }; if (v) d[plane][zone] = v; else delete d[plane][zone]; mem = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* memory only */ } }
  function outside(plane) {
    const d = read()[plane] || {}, n = Object.keys(d).length, bad = ZONES.filter(([k]) => d[k] === "note").map((z) => z[1]);
    return { d, n, bad, level: bad.length ? "alert" : n === ZONES.length ? "normal" : "none", text: bad.length ? `ملاحظة: ${bad.join("، ")}` : n === ZONES.length ? "سليم" : n ? "الفحص لم يكتمل" : "لم يُفحص بعد" };
  }
  window.RISK = { R, LIMIT, at, level, WORD, tag, pct, wait, advice, factors, bars, fuel, inside, flights, ZONES, mark, outside };
})();
