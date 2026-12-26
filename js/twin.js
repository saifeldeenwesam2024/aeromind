(function () {
  "use strict";
  const { $, fmt, tag, SENSORS, lineChart, examples, param } = UI, A = AeroMind, M = A.model, F = M.features;
  const MOD = {
    fan: ["المروحة", "تسحب الهواء وتدفع معظمه حول المحرك، ومنه تأتي أغلب قوة الدفع."], lpc: ["الضاغط المنخفض", "أول مرحلة تضغط الهواء الداخل إلى قلب المحرك."],
    hpc: ["الضاغط العالي", "يضغط الهواء بشدة قبل الاحتراق. هو الجزء الذي يتآكل في هذه البيانات."], comb: ["غرفة الاحتراق", "يختلط الهواء المضغوط بالوقود ويشتعل."],
    hpt: ["التوربين العالي", "يدور بالغاز الساخن ويشغّل الضاغط العالي."], lpt: ["التوربين المنخفض", "يأخذ ما بقي من طاقة الغاز ويشغّل المروحة."], core: ["عمود القلب", "يصل التوربين العالي بالضاغط العالي. مع التآكل قد ترتفع سرعته في محرك وتنخفض في آخر."],
  };
  const inMod = (m) => F.filter((f) => SENSORS[f][3] === m);
  const wear = (f, x) => { const { healthy: h, worn: w } = M.stats[f]; return Math.min(1, Math.max(0, (x[F.indexOf(f)] - h) / (w - h))); };
  const mean = (m, x) => { const s = inMod(m); return s.reduce((a, f) => a + wear(f, x), 0) / s.length; };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const color = (t) => `rgb(${t < 0.5 ? mix([45, 127, 208], [217, 184, 106], t * 2) : mix([217, 184, 106], [217, 72, 59], t * 2 - 1)})`;
  let eng, cyc, sel = "hpc", timer;

  $("#art").innerHTML = engineSVG();
  $("#eng").innerHTML = AEROMIND_ENGINES.map((e) => `<option value="${e.id}">${e.id}</option>`).join("");
  function load(id, c) {
    stop(); eng = AEROMIND_ENGINES.find((e) => e.id === id) || AEROMIND_ENGINES.find((e) => e.id === examples().alert);
    cyc = Math.min(eng.x.length, Math.max(1, c || eng.x.length)); $("#eng").value = eng.id; $("#cyc").max = eng.x.length; draw(true);
  }
  function draw(full) {
    const x = eng.x[cyc - 1], p = A.predict(x);
    $("#cyc").value = cyc; $("#cycv").textContent = `${cyc} / ${eng.x.length}`; $("#rul").textContent = Math.round(p.rul); $("#level").innerHTML = tag(p.level);
    document.querySelectorAll(".mod").forEach((e) => { e.setAttribute("fill", color(mean(e.dataset.m, x))); e.classList.toggle("sel", e.dataset.m === sel); });
    const s = inMod(sel);
    $("#info").innerHTML = `<h3>${MOD[sel][0]}</h3><p>${MOD[sel][1]}</p><div class="scroll"><table><tr><th>القراءة</th><th>الآن</th><th>محرك سليم</th><th>قرب نهاية العمر</th></tr>${s.map((f) => {
      const d = M.stats[f].max - M.stats[f].min > 5 ? 1 : 2; return `<tr><td>${SENSORS[f][0]} <span class="num muted small">${SENSORS[f][1]}</span></td><td><b>${fmt(x[F.indexOf(f)], d)}</b></td><td>${fmt(M.stats[f].healthy, d)}</td><td>${fmt(M.stats[f].worn, d)}</td></tr>`; }).join("")}</table></div>
      <p>قراءات هذا الجزء قطعت ${fmt(mean(sel, x) * 100)}% من المسافة بين المحرك السليم والمحرك قرب نهاية عمره.</p>`;
    const f = s[0], v = eng.x.map((r) => r[F.indexOf(f)]), lo = Math.min(...v, M.stats[f].healthy, M.stats[f].worn), hi = Math.max(...v, M.stats[f].healthy, M.stats[f].worn), g = (hi - lo) * 0.1;
    $("#ctitle").textContent = `${SENSORS[f][0]} عبر عمر المحرك`;
    lineChart($("#chart"), { series: [{ name: SENSORS[f][0], color: "#1668c7", values: v }], yMin: lo - g, yMax: hi + g, mark: cyc - 1, unit: "raw", decimals: hi - lo > 8 ? 0 : 2 });
    $("#toLab").href = `lab.html?engine=${eng.id}`; $("#toVr").href = `vr.html?engine=${eng.id}`;
  }
  const stop = () => { clearInterval(timer); timer = null; $("#play").textContent = "شغّل عمر المحرك"; };
  $("#play").onclick = () => {
    if (timer) return stop();
    if (cyc >= eng.x.length) cyc = 1; $("#play").textContent = "إيقاف";
    timer = setInterval(() => { cyc++; draw(); if (cyc >= eng.x.length) stop(); }, 70);
  };
  $("#cyc").oninput = (e) => { stop(); cyc = +e.target.value; draw(); };
  $("#eng").onchange = (e) => load(+e.target.value);
  const pick = (e) => { const m = e.target.closest(".mod"); if (m) { sel = m.dataset.m; draw(); } };
  $("#art").onclick = pick; $("#art").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(e); } };
  load(+param("engine"), +param("cycle"));
})();
