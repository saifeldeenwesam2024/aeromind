(function () {
  "use strict";
  const { $, fmt, tag, lineChart, examples } = UI, A = AeroMind, M = AEROMIND_METRICS.test;
  const e = AEROMIND_ENGINES.find((v) => v.id === examples().alert), k = A.model.features.indexOf("s4");
  const vals = e.x.map((r) => r[k]), lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.15, n = vals.length;
  $("#hid").innerHTML = fmt(e.id);
  const draw = (i) => {
    lineChart($("#heroChart"), { series: [{ name: "حرارة خرج التوربين (°R)", color: "#5cd0ea", values: vals.slice(0, i) }], yMin: lo - pad, yMax: hi + pad, total: n, height: 300, mark: i - 1 });
    $("#heroChart").querySelectorAll("text").forEach((t) => (t.style.fill = "#a9bdd6"));
    $("#heroChart").querySelectorAll("line:not(.cross)").forEach((t) => t.setAttribute("stroke", "#274468"));
    const p = A.predict(e.x[i - 1]); $("#hc").textContent = i; $("#hr").textContent = Math.round(p.rul); $("#hl").innerHTML = tag(p.level);
  };
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) draw(n);
  else { let i = 2; draw(i); const t = setInterval(() => { i = Math.min(n, i + 2); draw(i); if (i === n) clearInterval(t); }, 60); }
  $("#s1").textContent = M.mae_capped.toFixed(1);
  $("#s2").innerHTML = `${fmt(M.alert.confusion[1][1])} من ${fmt(M.alert.positives)}`;
  $("#s3").textContent = M.levels_confusion[2][0];
})();
