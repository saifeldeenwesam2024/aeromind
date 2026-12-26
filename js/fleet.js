(function () {
  "use strict";
  const { $, fmt, tag, SENSORS, cycles, lineChart, param } = UI, O = OPS, A = AeroMind, M = A.model, F = M.features;
  const COLORS = ["#1668c7", "#c2600a"];
  let plane, orders = [];
  const wear = (f, x) => { const { healthy: h, worn: w } = M.stats[f]; return Math.min(1, Math.max(0, (x[F.indexOf(f)] - h) / (w - h))); };
  $("#pick").innerHTML = O.aircraft.map((a) => `<option value="${a.id}">${a.name}</option>`).join("");

  function verdict() {
    const [a, b] = plane.e, w = plane.worst, other = w === a ? b : a, gap = Math.round(other.rul) - Math.round(w.rul);
    const first = w.level === "normal" ? "المحركان سليمان حسب النموذج. يكفي الاستمرار في المتابعة المعتادة."
      : w.level === "watch" ? `المحرك ${w.id} بدأ يتغير. خطط لفحصه قبل أن يقترب من منطقة التنبيه.` : `المحرك ${w.id} يقترب من نهاية عمره المتوقع. افحصه قبل الموعد المعتاد.`;
    const second = gap < 15 ? "حالتا المحركين متقاربتان، فيمكن دراسة فحصهما معًا." : `بينهما فرق ${gap} ${UI.cycWord(gap)}، فلا تحكم على الطائرة من محرك واحد.`;
    return `${first} ${second}`;
  }
  function show(id, push) {
    plane = O.aircraft[id - 1] || O.aircraft.slice().sort((a, b) => a.worst.rul - b.worst.rul)[0];
    $("#pick").value = plane.id; $("#name").innerHTML = `الطائرة <span class="num">${plane.name}</span>`; $("#level").innerHTML = tag(plane.level); $("#verdict").textContent = verdict();
    if (push) history.replaceState(null, "", `?plane=${plane.id}`);
    $("#jet").innerHTML = O.jet(plane, true);
    $("#engines").innerHTML = plane.e.map((e, i) => { const c = O.causes(e).filter((k) => k.v < -0.5).slice(0, 2);
      return `<div class="eng stack" style="border-top:3px solid ${COLORS[i]}"><div class="row" style="justify-content:space-between"><b>المحرك ${fmt(e.id)}</b>${tag(e.level)}</div><div><b class="big2">${Math.round(e.rul)}</b> ${UI.cycWord(e.rul)} متبقية<br><span class="muted small">المدى المرجح من ${fmt(e.low)} إلى ${fmt(e.high)}، بعد ${cycles(e.cycle)} تشغيل</span></div>
      <p>${c.length ? `خفّض التوقع: ${c.map((k) => `${k.name} (<span class="num">−${Math.abs(k.v).toFixed(0)}</span>)`).join("، ")}` : "لا توجد قراءة خفّضت التوقع بوضوح."}</p>
      <div class="row"><a class="btn line sm" href="lab.html?engine=${e.id}">افتح في المختبر</a><a class="btn line sm" href="twin.html?engine=${e.id}">التوأم الرقمي</a></div></div>`; }).join("");
    $("#leg").innerHTML = plane.e.map((e, i) => `<span style="--c:${COLORS[i]}">المحرك ${e.id}</span>`).join("");
    lineChart($("#trend"), { series: plane.e.map((e, i) => ({ name: `المحرك ${e.id}`, color: COLORS[i], values: e.x.map((r) => A.predict(r).rul) })), yMax: 130, zones: [{ from: 0, to: M.alert, color: "#fce8e6" }, { from: M.alert, to: M.watch, color: "#fdf4e3" }] });
    const rows = F.map((f) => ({ f, w: plane.e.map((e) => wear(f, e.last)) })).sort((a, b) => Math.max(...b.w) - Math.max(...a.w));
    const cell = (v, i) => `<td style="min-width:150px"><span class="num">${Math.round(v * 100)}%</span><div class="prog"><i style="width:${v * 100}%;background:${COLORS[i]}"></i></div></td>`;
    $("#sensors").innerHTML = `<tr><th>القراءة</th><th>الجزء الأقرب</th>${plane.e.map((e) => `<th>المحرك ${fmt(e.id)}</th>`).join("")}<th>ماذا تعني؟</th></tr>` + rows.map((r) => `<tr><td><b>${SENSORS[r.f][0]}</b></td><td>${O.MODULE[SENSORS[r.f][3]]}</td>${r.w.map(cell).join("")}<td class="muted">${SENSORS[r.f][2]}</td></tr>`).join("");
    jobs();
  }
  function jobs() {
    $("#jobs").innerHTML = plane.e.map((e) => { const o = orders.filter((r) => r.engine === e.id).sort((a, b) => b.created.localeCompare(a.created))[0];
      return `<div style="padding:12px 0;border-top:1px solid #274468"><b>المحرك ${fmt(e.id)}</b><br>${o ? `${O.person(o.engineer)?.role || "غير محدد"}<br><span class="muted">${O.LANE[O.lane(o)]}، ${fmt(o.checks.length)} من ${fmt(O.STEPS.length)} خطوات</span>` : `<span class="muted">لا توجد مهمة</span>${e.level === "normal" ? "" : `<br><button class="btn sm" data-new="${e.id}" style="margin-top:8px">أنشئ مهمة فحص</button>`}`}</div>`; }).join("") + '<a class="btn line sm" href="desk.html" style="margin-top:8px;color:#fff;border-color:#4c678e">لوحة المهام</a>';
  }
  function all() {
    const k = $("#sort").value, gap = (a) => Math.abs(a.e[0].rul - a.e[1].rul);
    const l = O.aircraft.slice().sort((a, b) => (k === "rul" ? a.worst.rul - b.worst.rul : k === "gap" ? gap(b) - gap(a) : a.id - b.id));
    $("#all").innerHTML = "<tr><th>الطائرة</th><th>الحالة</th><th>المحرك الأول</th><th>المحرك الثاني</th><th>الفرق</th><th>السبب الأول</th><th></th></tr>" + l.map((a) => `<tr><td><b class="num">${a.name}</b></td><td>${tag(a.level)}</td>${a.e.map((e) => `<td>${cycles(e.rul)}</td>`).join("")}<td>${fmt(gap(a))}</td><td>${O.causes(a.worst)[0].v < -0.5 ? O.causes(a.worst)[0].name : "لا يوجد"}</td><td><button class="btn line sm" data-a="${a.id}">حلّل</button></td></tr>`).join("");
  }
  $("#pick").onchange = (e) => show(+e.target.value, true);
  $("#sort").onchange = all;
  $("#all").onclick = (e) => { const b = e.target.closest("[data-a]"); if (b) { show(+b.dataset.a, true); scrollTo({ top: 0, behavior: "smooth" }); } };
  $("#jobs").onclick = async (e) => { const b = e.target.closest("[data-new]"); if (!b) return; const o = O.make(O.byId(+b.dataset.new), orders); await UI.db.put(o); orders.push(o); UI.toast(`أُنشئت المهمة، والمسؤول عنها: ${O.person(o.engineer).role}.`); jobs(); };
  show(+param("plane")); all();
  O.seed().then((o) => { orders = o; jobs(); });
})();
