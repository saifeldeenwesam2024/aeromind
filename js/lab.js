(function () {
  "use strict";
  const { $, fmt, tag, SENSORS, LEVEL, LEVEL_TEXT, lineChart, examples, param } = UI, A = AeroMind, M = A.model, F = M.features;
  const ex = examples(), byId = (id) => AEROMIND_ENGINES.find((e) => e.id === id);
  const PRE = [["normal", "محرك سليم"], ["watch", "محرك يحتاج إلى مراقبة"], ["alert", "محرك يحتاج إلى تنبيه"], ["wrong", "مثال أخطأ فيه النموذج"]];
  const ORDER = Object.entries(AEROMIND_METRICS.permutation_importance).sort((a, b) => b[1] - a[1]).map((e) => e[0]);
  let eng, cyc, x, edited = false, shown = false, all = false;

  $("#presets").innerHTML = PRE.map(([k, t]) => `<button data-id="${ex[k]}"><span>${t}</span><span class="muted small">رقم ${fmt(ex[k])}</span></button>`).join("");
  $("#eng").innerHTML = AEROMIND_ENGINES.map((e) => `<option value="${e.id}">المحرك ${e.id}</option>`).join("");
  $("#presets").onclick = (e) => { const b = e.target.closest("button"); if (b) load(+b.dataset.id); };
  $("#eng").onchange = (e) => load(+e.target.value);

  function load(id) {
    eng = byId(id) || byId(ex.alert); cyc = eng.x.length; shown = false;
    $("#eng").value = eng.id; $("#cyc").max = eng.x.length; $("#cyc").value = cyc;
    document.querySelectorAll("#presets button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.id === eng.id));
    history.replaceState(null, "", `?engine=${eng.id}${location.hash}`); restore();
  }
  function restore() { x = eng.x[cyc - 1].slice(); edited = false; sliders(); $("#run").disabled = true; show(); }

  function sliders() {
    $("#sensors").innerHTML = (all ? ORDER : ORDER.slice(0, 5)).map((f) => {
      const i = F.indexOf(f), s = M.stats[f], [name, unit, why] = SENSORS[f], d = s.max - s.min > 20 ? 1 : s.max - s.min > 1 ? 2 : 4;
      return `<div class="sensor"><div class="row"><label for="i-${f}">${name}</label><span class="small"><b class="num" id="v-${f}">${x[i].toFixed(d)}</b> <span class="num">${unit}</span></span></div>
        <input type="range" id="i-${f}" data-f="${f}" data-d="${d}" min="${s.min}" max="${s.max}" step="${(s.max - s.min) / 200}" value="${x[i]}"><span class="small muted">${why}</span></div>`;
    }).join("");
  }
  $("#sensors").oninput = (e) => {
    const { f, d } = e.target.dataset; x[F.indexOf(f)] = +e.target.value;
    $(`#v-${f}`).textContent = (+e.target.value).toFixed(d); $("#run").disabled = false;
  };
  $("#run").onclick = () => { edited = true; $("#run").disabled = true; show(); $("#title").scrollIntoView({ block: "center" }); };
  $("#reset").onclick = restore;
  $("#more").onclick = () => { all = !all; $("#more").textContent = all ? "أظهر الأهم فقط" : "أظهر كل الحساسات"; sliders(); };
  $("#cyc").oninput = (e) => { cyc = +e.target.value; restore(); };

  function show() {
    const t0 = performance.now(), p = A.predict(x), phi = A.explain(x), dt = performance.now() - t0;
    const pc = (v) => (v / M.cap) * 100 + "%", cap = p.rul >= M.cap - 0.5;
    $("#title").innerHTML = `المحرك ${fmt(eng.id)} عند الدورة ${fmt(cyc)}`;
    $("#source").innerHTML = edited ? '<span class="tag edited">قيم معدّلة يدويًا</span>' : '<span class="tag real">بيانات ناسا + نموذج حقيقي</span>';
    $("#rul").textContent = Math.round(p.rul) + (cap ? "+" : "");
    $("#level").innerHTML = tag(p.level);
    $("#range").innerHTML = `المدى المرجح: من ${fmt(p.low)} إلى ${fmt(p.high)}`;
    $("#say").textContent = LEVEL_TEXT[p.level];
    $("#band").style.left = pc(p.low); $("#band").style.width = pc(p.high - p.low); $("#pin").style.left = pc(p.rul);
    $("#ms").innerHTML = `حُسب التوقع والتفسير الآن في متصفحك خلال ${fmt(dt, 1)} ملّي ثانية. المدى المرجح مصمم ليشمل القيمة الحقيقية في 80% من الحالات، وشملها في ${fmt(AEROMIND_METRICS.test.interval_coverage * 100)}% من محركات الاختبار.`;
    $("#toTwin").href = `fleet.html?plane=${OPS.planeOf(eng.id).id}&in=${eng.id}`;
    truth(); chart(); why(phi, p); insight(p);
  }
  const I = INSIGHT, SR = AEROMIND_SIMILAR.report;
  function insight(p) {
    const c = eng.x.slice(0, cyc).map((r) => A.predict(r).rul), o = I.onset(c), d = I.drop(c), s = I.similar(x), r = I.restore(x), diff = Math.round(p.rul - s.median), L = [];
    if (!edited) { L.push(o ? `بقي التوقع تحت 100 دورة منذ الدورة ${fmt(o)}. قبلها كانت القراءات تشبه محركًا سليمًا.` : "لم تبتعد القراءات عن المحرك السليم بشكل ثابت حتى هذه الدورة.");
      if (d !== null && o) L.push(d >= 3 ? `نزل التوقع ${UI.cycles(d)} خلال آخر 20 دورة. ${d > 26 ? "هذا أسرع من مرور الدورات نفسها، فالتآكل صار أوضح في القراءات." : d < 14 ? "هذا أبطأ من مرور الدورات، فلا تعتمد على رقم واحد." : "هذا قريب من المتوقع مع مرور الدورات."}` : "التوقع شبه ثابت خلال آخر 20 دورة."); }
    else L.push("القيم معدّلة يدويًا، لذلك لا نحسب سرعة التغير.");
    const t = OPS.causes({ id: `lab${eng.id}-${edited ? x.join() : ""}`, cycle: cyc, last: x })[0]; if (t && t.v < -0.5) L.push(`ابدأ بقراءة «${t.name}» عند ${OPS.MODULE[t.mod]}، فهي التي خفّضت التوقع أكثر من غيرها.`);
    $("#found").innerHTML = L.map((q) => `<li>${q}</li>`).join("");
    const n = +$("#fly").value, a = I.due(p, n, false), b = I.due(p, n, true); $("#flyv").innerHTML = fmt(n);
    $("#when").innerHTML = a === null ? "لا نعطي موعدًا الآن. القراءات ما زالت تشبه محركًا سليمًا، فأعد التوقع بعد رحلات أكثر." : a === 0 ? "التوقع داخل منطقة التنبيه الآن. يُقترح ترتيب الفحص دون انتظار، والقرار للمهندس المعتمد." : `يصل التوقع إلى منطقة التنبيه ${I.days(a)}. وبأقل تقدير: ${b === 0 ? "قد يكون وصل إليها بالفعل" : I.days(b)}. خطط للموعد الأقرب.`;
    $("#simt").innerHTML = `بحثنا في محركات التدريب عن أقرب ${fmt(SR.k)} محركًا في القراءات. نصفها عاش ${fmt(s.median)}${s.median >= M.cap ? " أو أكثر" : ""} ${UI.cycWord(s.median)} على الأقل بعد هذه الحالة. ${Math.abs(diff) <= SR.agree ? "وهذا قريب من توقع النموذج." : `والفرق عن توقع النموذج ${fmt(Math.abs(diff))} ${UI.cycWord(Math.abs(diff))}.`}`;
    $("#sim").innerHTML = I.dots(s, p.rul); $("#simn").innerHTML = `هذه الطريقة أضعف من النموذج: خطؤها ${fmt(SR.test_mae, 1)} دورة مقابل ${fmt(SR.model_mae, 1)}. وفي الاختبار لم يكن اختلاف الرأيين علامة على خطأ أكبر. فائدتها أنها تعرض أمثلة حقيقية من البيانات.`;
    const m = Math.max(1, ...r.map((q) => q.gain)); $("#rest").innerHTML = r.length ? r.map((q) => `<div class="bar"><span>${q.name}</span><span class="track plus"><span class="fill" style="left:0;width:${(q.gain / m) * 100}%;background:#1668c7"></span></span><span class="num">+${q.gain.toFixed(1)}</span></div>`).join("") : "<p>لا توجد قراءة واحدة ترفع التوقع بأكثر من دورة. القراءات قريبة من الطبيعي أصلًا.</p>";
  }
  $("#fly").oninput = () => insight(A.predict(x));
  function truth() {
    const box = $("#truth"), r = eng.rul + eng.x.length - cyc, p = A.predict(x).rul;
    box.hidden = !shown || edited; $("#reveal").disabled = edited; $("#reveal").textContent = shown ? "أخفِ العمر الحقيقي" : "اكشف العمر الحقيقي";
    if (box.hidden) return;
    const err = Math.round(p) - Math.min(M.cap, r);
    box.innerHTML = `<p>العمر الحقيقي في ملف ناسا: <b>${fmt(r)} ${UI.cycWord(r)}</b>. ` + (r >= M.cap && p >= M.cap - 25 ? "المحرك ما زال بعيدًا عن التآكل، والتوقع مناسب.</p>"
      : `الفرق ${fmt(Math.abs(err))} ${UI.cycWord(Math.abs(err))}، والنموذج ${err > 0 ? "متفائل: توقع عمرًا أطول من الحقيقي" : err < 0 ? "متحفظ: توقع عمرًا أقصر من الحقيقي" : "أصاب تمامًا"}.</p>`);
  }
  $("#reveal").onclick = () => { shown = !shown; truth(); chart(); };

  function chart() {
    const pred = eng.x.map((r) => A.predict(r).rul), n = eng.x.length, s = [{ name: "توقع النموذج", color: "#1668c7", values: pred }];
    if (shown) s.push({ name: "العمر الحقيقي", color: "#c2600a", dash: true, values: pred.map((_, i) => Math.min(M.cap, eng.rul + n - 1 - i)) });
    $("#leg").innerHTML = s.map((a) => `<span style="--c:${a.color}">${a.name}</span>`).join("");
    $("#cycv").textContent = `${cyc} / ${n}`;
    lineChart($("#chart"), { series: s, yMax: 130, mark: cyc - 1, zones: [{ from: 0, to: M.alert, color: "#fce8e6" }, { from: M.alert, to: M.watch, color: "#fdf4e3" }] });
  }
  function why(phi, p) {
    const top = phi.map((v, i) => ({ f: F[i], v })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 6), m = Math.max(...top.map((t) => Math.abs(t.v)), 1);
    const down = top.filter((t) => t.v < 0), up = top.filter((t) => t.v > 0), base = A.raw(x) - phi.reduce((a, b) => a + b, 0);
    const lead = (p.rul < base ? down : up).slice(0, 2).map((t) => SENSORS[t.f][0]);
    $("#why").innerHTML = `نبدأ من متوسط المحركات: ${fmt(base)} دورة. ${p.rul < base ? "خفّض التوقعَ" : "رفع التوقعَ"} أساسًا: ${lead.join("، ثم ") || "عدة قراءات معًا"}.`;
    $("#shap").innerHTML = top.map((t) => {
      const w = (Math.abs(t.v) / m) * 50;
      return `<div class="bar" title="${SENSORS[t.f][2]}"><span>${SENSORS[t.f][0]}</span><span class="track"><span class="fill" style="width:${w}%;${t.v < 0 ? "right:50%;background:#c2600a" : "left:50%;background:#1668c7"}"></span></span><span class="num">${t.v > 0 ? "+" : "−"}${Math.abs(t.v).toFixed(1)}</span></div>`;
    }).join("") + '<div class="legend"><span style="--c:#c2600a">يقلل العمر المتوقع</span><span style="--c:#1668c7">يزيد العمر المتوقع</span></div>';
  }
  $("#order").onclick = async () => {
    if (edited) return UI.toast("أمر الفحص يُنشأ من قراءات محرك فعلية. استعد الأصل أولًا.");
    const p = A.predict(x);
    const now = await UI.db.all(); await UI.db.put(OPS.make({ id: eng.id, cycle: cyc, last: x, ...p }, now)); OPS.flag("1");
    location.href = "desk.html?role=engineer";
  };

  /* evidence */
  const T = AEROMIND_METRICS.test, C = AEROMIND_COMPARISON, c = T.alert.confusion;
  $("#stats").innerHTML = [[T.mae_capped.toFixed(1), "دورة: متوسط الخطأ (MAE)"], [T.rmse_capped.toFixed(1), "دورة: جذر متوسط مربع الخطأ (RMSE)"], [Math.round(T.alert.precision * 100) + "%", "من التنبيهات كانت صحيحة (Precision)"], [Math.round(T.alert.recall * 100) + "%", "من المحركات الحرجة وصلها تنبيه (Recall)"]]
    .map(([a, b]) => `<div class="stat"><b class="num">${a}</b>${b}</div>`).join("");
  $("#matrix").innerHTML = `<div class="hd"></div><div class="hd">النموذج: تنبيه</div><div class="hd">النموذج: لا تنبيه</div>
    <div class="hd">حرج فعلًا</div><div class="good"><b>${c[1][1]}</b>اكتُشف</div><div class="bad"><b>${c[1][0]}</b>فات التنبيه</div>
    <div class="hd">غير حرج</div><div class="bad"><b>${c[0][1]}</b>إنذار خاطئ</div><div class="good"><b>${c[0][0]}</b>صحيح</div>`;
  const L = T.levels_confusion[2];
  $("#mtext").innerHTML = `فات التنبيه ${fmt(L[0] + L[1])} محركات حرجة. النموذج صنّف ${fmt(L[1])} منها «مراقبة» ${L[0] ? `و${fmt(L[0])} «سليم»` : "ولم يصنّف أيًا منها «سليم»"}. هذه أهم نقطة نريد تحسينها. مقياس F1 يساوي ${fmt(T.alert.f1, 2)}.`;
  const N = { mean_baseline: "المتوسط الثابت (خط الأساس)", ridge: "Ridge (خطي)", random_forest: "Random Forest", gradient_boosting: "Gradient Boosting (المختار)" };
  const cv = Object.fromEntries(C.cv.filter((r) => r.window === M_WINDOW()).map((r) => [r.model, r]));
  function M_WINDOW() { return AEROMIND_METRICS.window; }
  $("#cmp").innerHTML = "<tr><th>النموذج</th><th>خطأ التدريب المتقاطع</th><th>خطأ الاختبار</th></tr>" + Object.keys(N).map((k) => `<tr><td>${N[k]}</td><td>${fmt(cv[k].cv_rmse, 1)}</td><td>${fmt(AEROMIND_METRICS.all_models_test[k].test_rmse_capped, 1)}</td></tr>`).join("");
  $("#leak").textContent = C.leaky_row_split_rf_rmse.toFixed(1); $("#noleak").textContent = cv.random_forest.cv_rmse.toFixed(1);
  $("#parity").onclick = () => {
    const s = document.createElement("script"); s.src = "../data/parity.js"; $("#pres").textContent = "جارٍ الحساب...";
    s.onload = () => { const r = A.parity(AEROMIND_PARITY), ok = r.prediction < 1e-6 && r.shap < 1e-6; $("#pres").innerHTML = `${ok ? "مطابق." : "يوجد اختلاف!"} أكبر فرق في التوقع <span class="num">${r.prediction.toExponential(1)}</span> وفي التفسير <span class="num">${r.shap.toExponential(1)}</span> على ${fmt(r.rows)} صف.`; };
    s.onerror = () => ($("#pres").textContent = "تعذّر تحميل ملف المقارنة data/parity.js."); document.body.append(s);
  };
  load(+param("engine") || ex.alert);
  if (location.hash.length > 1) document.querySelector(location.hash)?.scrollIntoView();
})();
