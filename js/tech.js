(function () {
  "use strict";
  const { $, fmt, tag, SENSORS, cycles, lineChart, examples, param } = UI, A = AeroMind, M = A.model, F = M.features;
  let e, x, run;
  $("#eng").innerHTML = AEROMIND_ENGINES.map((q) => `<option value="${q.id}">${q.id}</option>`).join("");
  ["normal", "watch", "alert"].forEach((l, i) => ($(`#l${i}`).innerHTML = tag(l)));
  const raw = AEROMIND_RAW20, e20 = AEROMIND_ENGINES.find((q) => q.id === 20), i4 = F.indexOf("s4"), smooth = e20.x.map((r) => r[i4]);
  lineChart($("#raw"), { series: [{ name: "القراءة الخام", color: "#a9bbd0", values: raw }, { name: "بعد المتوسط", color: "#1668c7", values: smooth }], yMin: Math.min(...raw) - 2, yMax: Math.max(...raw) + 2, unit: "raw", height: 220 });

  /* Draw the first tree with the path this engine takes. */
  function tree() {
    const t = M.trees[0], pos = {}, path = new Set(); let n = 0, leafs = 0, depth = 0;
    for (;;) { path.add(n); if (t.l[n] === -1) break; n = Math.fround(x[t.f[n]]) <= t.t[n] ? t.l[n] : t.r[n]; }
    const place = (k, d) => { depth = Math.max(depth, d); if (t.l[k] === -1) return (pos[k] = [leafs++, d]); const a = place(t.l[k], d + 1), b = place(t.r[k], d + 1); return (pos[k] = [(a[0] + b[0]) / 2, d]); };
    place(0, 0);
    const W = 760, X = (k) => { const v = ((pos[k][0] + 0.5) / leafs) * W; return path.has(k) ? Math.min(W - 100, Math.max(100, v)) : v; }, Y = (k) => 30 + pos[k][1] * 92; let lines = "", dots = "", nodes = "";
    for (const k of Object.keys(pos).map(Number)) {
      const on = path.has(k), leaf = t.l[k] === -1;
      if (!leaf) [t.l[k], t.r[k]].forEach((c, i) => { const p = on && path.has(c); lines += `<path d="M${X(k)} ${Y(k)}L${X(c)} ${Y(c)}" stroke="${p ? "#1668c7" : "#c3cfdd"}" stroke-width="${p ? 4 : 1.5}"/>`; if (p) nodes += `<text x="${(X(k) + X(c)) / 2}" y="${(Y(k) + Y(c)) / 2 + 5}" text-anchor="middle" font-weight="700" fill="#1668c7" stroke="#fff" stroke-width="6" paint-order="stroke">${i ? "لا" : "نعم"}</text>`; });
      if (!on) { dots += `<circle cx="${X(k)}" cy="${Y(k)}" r="6" fill="#dfe7f0" stroke="#a9bbd0"/>`; continue; }
      nodes += `<rect x="${X(k) - 98}" y="${Y(k) - 25}" width="196" height="50" rx="${leaf ? 25 : 9}" fill="#dcebfb" stroke="#1668c7" stroke-width="2"/>` + (leaf ? `<text x="${X(k)}" y="${Y(k) + 5}" text-anchor="middle" direction="rtl" font-weight="700" fill="#14243d">نتيجة الشجرة: \u2066${t.v[k] > 0 ? "+" : "−"}${Math.abs(t.v[k] * M.lr).toFixed(1)}\u2069 دورة</text>`
        : `<text x="${X(k)}" y="${Y(k) - 4}" text-anchor="middle" direction="rtl" font-weight="700" fill="#14243d">${SENSORS[F[t.f[k]]][0]}</text><text x="${X(k)}" y="${Y(k) + 15}" text-anchor="middle" direction="ltr" fill="#3b4f6b">${x[t.f[k]].toFixed(t.t[k] < 100 ? 3 : 1)} ≤ ${t.t[k].toFixed(t.t[k] < 100 ? 3 : 1)} ?</text>`);
    }
    $("#tree").innerHTML = `<svg class="tree" style="width:100%;min-width:600px" viewBox="0 0 ${W} ${60 + depth * 92}" role="img" aria-label="أول شجرة قرار ومسار المحرك فيها">${lines}${dots}${nodes}</svg>`;
    const box = $("#tree"); box.scrollLeft = (X(n) / W) * box.scrollWidth - box.clientWidth / 2;
    $("#treetext").innerHTML = `النموذج مجموعة من ${fmt(M.trees.length)} شجرة قرار. كل شجرة تسأل عن القراءات حتى تصل إلى رقم صغير. هذه أول شجرة، والمسار الأزرق هو طريق المحرك ${fmt(e.id)}.`;
  }
  function sum() {
    const k = +$("#k").value; $("#kv").textContent = `${k} / ${M.trees.length}`;
    lineChart($("#sum"), { series: [{ name: "مجموع الأشجار", color: "#1668c7", values: run }], yMin: 0, yMax: 135, mark: k, xLabel: "عدد الأشجار", x0: 0, xName: "الأشجار:", height: 220, zones: [{ from: 0, to: M.alert, color: "#fce8e6" }, { from: M.alert, to: M.watch, color: "#fdf4e3" }] });
  }
  function show(id) {
    e = AEROMIND_ENGINES.find((q) => q.id === id) || AEROMIND_ENGINES.find((q) => q.id === examples().alert); x = e.x[e.x.length - 1]; $("#eng").value = e.id;
    const p = A.predict(x), phi = A.explain(x), base = A.raw(x) - phi.reduce((a, b) => a + b, 0);
    $("#cells").innerHTML = F.map((f, i) => { const s = M.stats[f]; return `<div><b class="num">${fmt(x[i], s.max - s.min > 5 ? 1 : 2)}</b>${SENSORS[f][0]}</div>`; }).join("");
    run = [M.init]; for (const t of M.trees) { let n = 0; while (t.l[n] !== -1) n = Math.fround(x[t.f[n]]) <= t.t[n] ? t.l[n] : t.r[n]; run.push(run[run.length - 1] + M.lr * t.v[n]); }
    $("#k").max = M.trees.length; $("#k").value = M.trees.length; tree(); sum();
    const top = phi.map((v, i) => ({ f: F[i], v })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)), six = top.slice(0, 6), rest = top.slice(6).reduce((a, t) => a + t.v, 0), m = Math.max(...six.map((t) => Math.abs(t.v)), Math.abs(rest), 1);
    $("#shaptext").innerHTML = `نبدأ من متوسط المحركات، وهو ${fmt(base)} دورة. ثم نحسب كم أضافت كل قراءة أو خصمت حتى نصل إلى ${fmt(A.raw(x))}.`;
    $("#shap").innerHTML = [...six.map((t) => [SENSORS[t.f][0], t.v]), ["باقي القراءات معًا", rest]].map(([n, v]) => { const w = (Math.abs(v) / m) * 50; return `<div class="bar"><span>${n}</span><span class="track"><span class="fill" style="width:${w}%;${v < 0 ? "right:50%;background:#c2600a" : "left:50%;background:#1668c7"}"></span></span><span class="num">${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}</span></div>`; }).join("") + '<div class="legend"><span style="--c:#c2600a">يقلل العمر المتوقع</span><span style="--c:#1668c7">يزيد العمر المتوقع</span></div>';
    $("#decide").innerHTML = `توقع المحرك ${fmt(e.id)}: <b>${cycles(p.rul)}</b>، والمدى المرجح من ${fmt(p.low)} إلى ${fmt(p.high)}. الحالة: ${tag(p.level)}`;
    $("#go").href = `lab.html?engine=${e.id}`; $("#vr").href = `vr.html?engine=${e.id}`;
  }
  $("#eng").onchange = (q) => show(+q.target.value); $("#k").oninput = sum;
  show(+param("engine"));
})();
