/* Insights computed live from the model output and the readings. Nothing here is
   written by hand: change the engine and every sentence is recalculated. */
(function () {
  "use strict";
  const { SENSORS, fmt, cycles, cycWord } = UI, O = OPS, A = AeroMind, M = A.model, F = M.features;
  const SEEN = 100; /* above this the readings still look healthy, so no date is given */
  const S = window.AEROMIND_SIMILAR, W = F.length, curves = new Map();
  const curve = (e) => { if (!curves.has(e.id)) curves.set(e.id, e.x.map((r) => A.predict(r).rul)); return curves.get(e.id); };
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  /* First cycle after which the prediction never returns above 100. */
  function onset(c) { let i = c.length; while (i > 0 && c[i - 1] <= 100) i--; return i < c.length ? i + 1 : null; }
  /* Drop over the last 20 cycles, on five-cycle averages to ignore jitter. */
  function drop(c) { if (c.length < 25) return null; return mean(c.slice(-25, -20)) - mean(c.slice(-5)); }
  /* The k training engines that looked most like x, and how long each one lasted. */
  function similar(x) {
    const q = x.map((v, i) => ((v - S.mu[i]) / S.sd[i]) * 100), best = new Map();
    for (let r = 0; r < S.u.length; r++) { let d = 0; for (let i = 0; i < W; i++) { const t = q[i] - S.x[r * W + i]; d += t * t; } const b = best.get(S.u[r]); if (!b || d < b.d) best.set(S.u[r], { unit: S.u[r], d, rul: S.y[r] }); }
    const l = [...best.values()].sort((a, b) => a.d - b.d).slice(0, S.report.k), s = l.map((e) => Math.min(M.cap, e.rul)).sort((a, b) => a - b), n = s.length;
    return { list: l, median: n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2, lo: s[Math.floor(n * 0.1)], hi: s[Math.ceil(n * 0.9) - 1] };
  }
  /* What the model would say if one reading went back to its healthy average. */
  function restore(x) {
    const now = A.predict(x).rul;
    return F.map((f, i) => { const y = x.slice(); y[i] = M.stats[f].healthy; return { f, name: SENSORS[f][0], gain: A.predict(y).rul - now }; }).sort((a, b) => b.gain - a.gain).filter((r) => r.gain >= 1).slice(0, 4);
  }
  /* Days until the prediction reaches the alert zone. null = beyond what the model can see. */
  function due(e, perDay, careful) { const r = careful ? e.low : e.rul; return e.rul > SEEN ? null : Math.max(0, Math.ceil((r - M.alert) / perDay)); }
  function plan(engines, perDay, careful, team) {
    const jobs = engines.map((e) => ({ e, day: due(e, perDay, careful) })).filter((j) => j.day !== null).sort((a, b) => a.day - b.day || a.e.rul - b.e.rul);
    let day = 0, used = 0, late = 0, worst = 0; for (const j of jobs) { if (j.day > day) { day = j.day; used = 0; } if (used >= team) { day++; used = 0; } j.at = day; used++; const w = j.at - j.day; if (w > 0) late++; worst = Math.max(worst, w); }
    return { jobs, late, worst, unseen: engines.length - jobs.length };
  }
  function fleet() {
    const sick = O.engines.filter((e) => e.level !== "normal"), n = {}; sick.forEach((e) => { const m = O.causes(e)[0].mod; n[m] = (n[m] || 0) + 1; });
    const by = Object.entries(n).sort((a, b) => b[1] - a[1]), fast = O.engines.map((e) => ({ e, d: drop(curve(e)) })).filter((q) => q.d !== null).sort((a, b) => b.d - a.d)[0];
    const both = O.aircraft.filter((a) => a.e.every((e) => e.rul <= M.watch)).sort((a, b) => a.e[0].rul + a.e[1].rul - b.e[0].rul - b.e[1].rul), gap = O.aircraft.map((a) => ({ a, g: Math.abs(a.e[0].rul - a.e[1].rul) })).sort((a, b) => b.g - a.g)[0];
    return { sick, by, fast, both, gap };
  }
  /* Dots: real remaining life of the similar engines, model prediction as a line. */
  function dots(sim, rul) {
    const W0 = 760, L = 16, R = 16, max = 160, stack = {}; sim.list.forEach((e) => { const k = Math.round(Math.min(160, e.rul) / 5); stack[k] = (stack[k] || 0) + 1; });
    const gap = Math.min(13, 78 / Math.max(...Object.values(stack))), X = (v) => L + (Math.min(max, v) / max) * (W0 - L - R), used = {};
    const d = sim.list.map((e) => { const k = Math.round(Math.min(max, e.rul) / 5), h = (used[k] = (used[k] || 0) + 1); return `<circle cx="${X(k * 5).toFixed(1)}" cy="${112 - h * gap + 5}" r="${Math.min(5.5, gap / 2 + 0.6)}" fill="#1668c7"><title>محرك التدريب ${e.unit}: عاش ${e.rul} ${cycWord(e.rul)} بعد هذه اللحظة</title></circle>`; }).join("");
    return `<div class="chart"><svg viewBox="0 0 ${W0} 152" role="img" aria-label="الأعمار الحقيقية لمحركات التدريب المشابهة"><line x1="${L}" x2="${W0 - R}" y1="112" y2="112" stroke="#a8b8cb"/>${[0, 40, 80, 120, 160].map((v) => `<text x="${X(v)}" y="130" text-anchor="middle">${v}${v === 160 ? "+" : ""}</text>`).join("")}<text x="${W0 / 2}" y="149" text-anchor="middle" direction="rtl">دورات عاشها كل محرك بعد هذه الحالة</text>${d}<line x1="${X(rul)}" x2="${X(rul)}" y1="22" y2="112" stroke="#c2600a" stroke-width="3"/><text x="${X(rul)}" y="13" text-anchor="${rul > 125 ? "end" : rul < 20 ? "start" : "middle"}" direction="rtl" style="fill:#12233d;font-weight:600">توقع النموذج ${Math.round(rul)}</text></svg></div>`;
  }
  window.INSIGHT = { curve, onset, drop, similar, restore, due, plan, fleet, dots, days: (n) => (n === 0 ? "الآن" : n === 1 ? "بعد يوم" : n === 2 ? "بعد يومين" : `بعد ${fmt(n)} ${n % 100 >= 3 && n % 100 <= 10 ? "أيام" : "يومًا"}`), cycles };
})();
