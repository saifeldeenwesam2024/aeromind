(function () {
  "use strict";
  const { $, fmt, tag, SENSORS, cycles, lineChart, param } = UI, O = OPS, A = AeroMind, M = A.model, F = M.features;
  const COLORS = ["#1668c7", "#c2600a"];
  let plane, orders = [], timer;
  const I = INSIGHT, stage = PLANE3D.mount($("#jet"), { bar: $("#bar") });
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
    stop(); $("#back").min = -(Math.min(...plane.e.map((e) => e.x.length)) - 1); $("#back").value = 0; time(); found();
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
  function time() {
    const b = -$("#back").value; $("#backv").innerHTML = b ? `قبل ${cycles(b)}` : "الآن";
    stage.set(plane.e.map((e) => { const x = e.x[e.x.length - 1 - b], p = A.predict(x); return { id: e.id, x, rul: p.rul, level: p.level }; }));
  }
  const stop = () => { clearInterval(timer); timer = null; $("#play").textContent = "شغّل عمر المحركين"; };
  $("#back").oninput = () => { stop(); time(); };
  $("#play").onclick = () => { if (timer) return stop(); const r = $("#back"); if (+r.value >= 0) r.value = r.min; $("#play").textContent = "إيقاف"; timer = setInterval(() => { r.value = +r.value + 1; time(); if (+r.value >= 0) stop(); }, 60); };
  function found() {
    $("#found").innerHTML = plane.e.map((e) => { const c = I.curve(e), o = I.onset(c), d = I.drop(c), s = I.similar(e.last), t = I.due(e, 4, false);
      return `<li><b>المحرك ${fmt(e.id)}:</b> ${o ? `بقي توقعه تحت 100 منذ الدورة ${fmt(o)}.` : "قراءاته ما زالت تشبه محركًا سليمًا."} ${o && d !== null && d >= 3 ? `نزل ${cycles(d)} في آخر 20 دورة.` : ""} المحركات المشابهة في التدريب عاشت بعدها ${fmt(s.median)}${s.median >= M.cap ? " أو أكثر" : ""} ${UI.cycWord(s.median)} في الوسط. ${t === null ? "" : `عند 4 رحلات يوميًا يصل إلى التنبيه ${I.days(t)}.`}</li>`; }).join("");
  }
  let bin = 0, P;
  function planner() {
    const n = +$("#fly").value, team = +$("#team").value; $("#flyv").innerHTML = fmt(n); $("#teamv").innerHTML = fmt(team);
    P = I.plan(O.engines, n, $("#safe").checked, team);
    const span = Math.max(1, Math.ceil(70 / n / 7)), B = Array.from({ length: 8 }, (_, i) => ({ from: i === 0 ? 0 : (i - 1) * span + 1, to: i * span, l: [] })); P.jobs.forEach((j) => B[Math.min(7, Math.ceil(j.day / span))].l.push(j)); P.B = B;
    const W = 760, H = 250, mx = Math.max(4, ...B.map((b) => b.l.length)), w = (W - 40) / 8, name = (b) => (b.to === 0 ? "الآن" : b.from === b.to ? `يوم ${b.to}` : `${b.from}–${b.to}`);
    if (!B[bin].l.length) bin = B.findIndex((b) => b.l.length);
    $("#bars").innerHTML = `<h3>عدد المحركات التي تصل إلى منطقة التنبيه</h3><div class="chart"><svg viewBox="0 0 ${W} ${H}">${B.map((b, i) => { const h = (b.l.length / mx) * 170, x = 20 + i * w; return `<g data-b="${i}" tabindex="0" role="button" aria-label="${name(b)}: ${b.l.length} محرك" class="col${i === bin ? " on" : ""}"><rect x="${x}" y="8" width="${w}" height="${H - 10}" fill="transparent"/><rect class="v" x="${x + 9}" y="${200 - h}" width="${w - 18}" height="${h}" rx="4"/><text x="${x + w / 2}" y="${192 - h}" text-anchor="middle" style="font-weight:600;fill:#12233d">${b.l.length}</text><text x="${x + w / 2}" y="220" text-anchor="middle">${name(b)}</text></g>`; }).join("")}<line x1="20" x2="${W - 20}" y1="200" y2="200" stroke="#a8b8cb"/><text x="${W / 2}" y="244" text-anchor="middle" direction="rtl">بعد كم يوم؟</text></svg></div>`;
    $("#planned").innerHTML = (P.late ? `بهذه القدرة <b>يتأخر ${fmt(P.late)} ${P.late >= 3 && P.late <= 10 ? "محركات" : "محركًا"}</b>، وأطول تأخير ${fmt(P.worst)} ${P.worst >= 3 && P.worst <= 10 ? "أيام" : "يوم"}. زِد قدرة الفريق أو قلّل الرحلات وشاهد الفرق.` : "<b>الفريق يلحق كل الفحوصات في موعدها.</b>") + ` ${fmt(P.unseen)} محركًا لا يظهر عليها تآكل واضح بعد، فلا موعد لها.`;
    const b = B[bin]; $("#binname").textContent = b.to === 0 ? "في منطقة التنبيه الآن" : `تصل بين اليوم ${b.from} واليوم ${b.to}`;
    $("#binlist").innerHTML = "<tr><th>المحرك</th><th>الطائرة</th><th>المتبقي</th><th>دوره في الفحص</th></tr>" + b.l.map((j) => `<tr><td><a href="lab.html?engine=${j.e.id}">${fmt(j.e.id)}</a></td><td><button class="btn line sm" data-a="${O.planeOf(j.e.id).id}"><span class="num">${O.planeOf(j.e.id).name}</span></button></td><td>${cycles(j.e.rul)}</td><td>${I.days(j.at)}</td></tr>`).join("");
  }
  for (const k of ["#fly", "#team", "#safe"]) $(k).oninput = planner;
  const pickBin = (e) => { const g = e.target.closest("[data-b]"); if (!g) return; if (e.type === "keydown") { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); } bin = +g.dataset.b; planner(); $(`[data-b="${bin}"]`).focus({ preventScroll: true }); };
  $("#bars").onclick = pickBin; $("#bars").onkeydown = pickBin;
  $("#binlist").onclick = (e) => { const b = e.target.closest("[data-a]"); if (b) { show(+b.dataset.a, true); scrollTo({ top: 0, behavior: "smooth" }); } };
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
  show(+param("plane")); all(); planner();
  if (location.hash === "#plan") $("#plan").scrollIntoView();
  O.seed().then((o) => { orders = o; jobs(); });
})();
