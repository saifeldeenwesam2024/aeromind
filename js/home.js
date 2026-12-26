(function () {
  "use strict";
  const { $, fmt, tag, LEVEL, LEVEL_TEXT, cycles } = UI, O = OPS, A = AeroMind, M = AEROMIND_METRICS.test;
  let filter = null, sel = O.aircraft.slice().sort((a, b) => a.worst.rul - b.worst.rul)[0], orders = [];

  const t0 = performance.now(); O.engines.forEach((e) => A.predict(e.last)); const ms = performance.now() - t0;
  $("#speed").innerHTML = `حُسب توقع ${fmt(O.engines.length)} محرك في ${fmt(Math.max(ms, 0.1), 1)} ملّي ثانية`;

  function filters() {
    const n = (l) => O.aircraft.filter((a) => a.level === l).length;
    $("#filters").innerHTML = ["alert", "watch", "normal"].map((l) => `<button data-l="${l}" aria-pressed="${filter === l}"><i class="dot ${l}"></i>${LEVEL[l]} ${fmt(n(l))}</button>`).join("");
  }
  function apron() {
    $("#apron").innerHTML = O.aircraft.map((a) => `<button class="plane${filter && a.level !== filter ? " dim" : ""}" data-a="${a.id}" aria-pressed="${a === sel}" aria-label="الطائرة ${a.name}، ${LEVEL[a.level]}">${O.jet(a)}<span class="num">${a.name}</span></button>`).join("");
  }
  const stage = PLANE3D.mount($("#stage"), { bar: $("#bar") });
  function inspect() {
    stage.set(sel.e.map((e) => ({ id: e.id, x: e.last, rul: e.rul, level: e.level })));
    const w = sel.worst, c = O.causes(w), o = orders.filter((r) => r.engine === w.id).sort((a, b) => b.created.localeCompare(a.created))[0];
    $("#inspect").innerHTML = `<div class="row" style="justify-content:space-between"><h2>الطائرة <span class="num">${sel.name}</span></h2>${tag(sel.level)}</div>
      <div class="twoeng">${sel.e.map((e) => `<div class="eng"><span class="muted small">المحرك ${fmt(e.id)}</span><br><b class="big2">${Math.round(e.rul)}</b> ${UI.cycWord(e.rul)}<br>${tag(e.level)}</div>`).join("")}</div>
      <p>${LEVEL_TEXT[w.level]}</p>
      <dl class="kv"><dt>الأقرب للفحص</dt><dd>المحرك ${fmt(w.id)}، من ${fmt(w.low)} إلى ${fmt(w.high)} ${UI.cycWord(w.high)}</dd>
      <dt>أكثر قراءة خفّضت التوقع</dt><dd>${c[0].v < -0.5 ? c[0].name : "لا توجد قراءة مقلقة"}</dd>
      <dt>المهندس</dt><dd>${o ? `${O.person(o.engineer)?.role || "غير محدد"} (${O.LANE[O.lane(o)]})` : "لا توجد مهمة لهذا المحرك"}</dd></dl>
      <div class="row"><a class="btn sm" href="pages/fleet.html?plane=${sel.id}">حلّل الطائرة</a><a class="btn line sm" href="pages/twin.html?engine=${w.id}">شاهد المحرك</a></div>`;
  }
  function crew() {
    $("#crew").innerHTML = O.TEAM.map((p) => {
      const mine = orders.filter((o) => o.engineer === p.id && o.status !== "closed").sort((a, b) => b.checks.length - a.checks.length), o = mine[0];
      const what = p.trainee ? `<a href="pages/academy.html">يدرس في مكتبة التدريب</a>` : o ? `المحرك ${fmt(o.engine)} في الطائرة <span class="num">${O.planeOf(o.engine).name}</span><div class="prog" role="img" aria-label="أنجز ${o.checks.length} من ${O.STEPS.length} خطوات"><i style="width:${(o.checks.length / O.STEPS.length) * 100}%"></i></div>` : '<span class="muted">متاح لمهمة جديدة</span>';
      return `<div><span class="badge${p.trainee ? " new" : ""}">${p.id}</span><b>${p.role}</b><div>${what}</div><span class="small muted">${p.trainee ? "" : o ? `${O.LANE[O.lane(o)]}${mine.length > 1 ? `، و${fmt(mine.length - 1)} بعدها` : ""}` : ""}</span></div>`;
    }).join("");
  }
  const FL = INSIGHT.fleet(), P = INSIGHT.plan(O.engines, 4, false, 4);
  $("#ins").innerHTML = [
    [`${fmt(FL.fast.d)}`, "دورة نزلها توقع واحد", `توقع المحرك ${fmt(FL.fast.e.id)} نزل أسرع من كل المحركات خلال آخر 20 دورة. ابدأ بفهم السبب.`, `pages/lab.html?engine=${FL.fast.e.id}#insight`],
    [`${fmt(FL.both.length)}`, "طائرة محركاها معًا بحاجة إلى متابعة", FL.both.length ? `أولها الطائرة <span class="num">${FL.both[0].name}</span>. يمكن دراسة فحص المحركين في زيارة واحدة.` : "لا توجد طائرة محركاها معًا في المراقبة أو التنبيه.", FL.both.length ? `pages/fleet.html?plane=${FL.both[0].id}` : "pages/fleet.html"],
    [`${fmt(FL.by[0][1])} من ${fmt(FL.sick.length)}`, `بدأ التنبيه فيها من قراءات ${O.MODULE[FL.by[0][0]]}`, "هذا مكان ظهور الأثر. سبب التآكل في هذه البيانات هو الضاغط العالي.", `pages/twin.html?engine=${FL.sick.slice().sort((a, b) => a.rul - b.rul)[0].id}`],
    [`${fmt(P.jobs.filter((j) => j.day <= 7).length)}`, "محركًا تحتاج إلى فحص خلال أسبوع", "بافتراض 4 رحلات يوميًا لكل طائرة. غيّر الأرقام في مخطط الفحوصات.", "pages/fleet.html#plan"],
  ].map(([n, t, d, h]) => `<a class="card" href="${h}"><b class="big2">${n}</b><h3>${t}</h3><p>${d}</p></a>`).join("");
  const top = O.engines.slice().sort((a, b) => a.rul - b.rul).slice(0, 7);
  $("#next").innerHTML = "<tr><th>المحرك</th><th>الطائرة</th><th>المتبقي</th><th>السبب الأول</th></tr>" + top.map((e) => `<tr><td><a href="pages/lab.html?engine=${e.id}">${fmt(e.id)}</a></td><td><span class="num">${O.planeOf(e.id).name}</span></td><td><b>${cycles(e.rul)}</b></td><td>${O.causes(e)[0].name}</td></tr>`).join("");
  $("#flow").innerHTML = [
    ["lab", "الحساسات", "14 قراءة لكل رحلة", "حرارة وضغط وسرعة من داخل المحرك."],
    ["tech", "التنظيف", "متوسط آخر 5 دورات", "يهدّئ التذبذب ليظهر الاتجاه."],
    ["tech", "النموذج", `${A.model.trees.length} شجرة قرار`, "تجمع إجاباتها في رقم واحد: العمر المتبقي."],
    ["lab", "التفسير", "طريقة SHAP", "توضح أي قراءة خفّضت الرقم وبكم دورة."],
    ["desk", "المهندس", "5 خطوات فحص", "يفحص ويكتب ما وجده، والمدير يعتمد."],
  ].map(([h, t, c, d]) => `<a href="pages/${h}.html"><b>${t}</b><code>${c}</code><span>${d}</span></a>`).join("");
  $("#proof").innerHTML = `اختبرناه على 100 محرك لم يرها أثناء التدريب. متوسط الخطأ ${fmt(M.mae_capped, 1)} دورة. نبّه إلى ${fmt(M.alert.confusion[1][1])} محركًا حرجًا من ${fmt(M.alert.positives)}، وصنّف الثمانية الباقية «مراقبة». لهذا يبقى القرار للمهندس.`;
  let done = 0, seen = 0; try { const k = Object.keys(JSON.parse(localStorage.getItem("aeromind-school") || "{}")); done = k.filter((x) => /^l\d/.test(x)).length; seen = k.filter((x) => x[0] === "v").length; } catch { /* storage blocked */ }
  $("#learn").innerHTML = `<p class="muted">شاهدت ${fmt(seen)} من 6 فيديوهات، وأكملت ${fmt(done)} من 12 درسًا.</p><div class="prog" style="max-width:420px"><i style="width:${((done + seen) / 18) * 100}%"></i></div>`;

  $("#filters").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; filter = filter === b.dataset.l ? null : b.dataset.l; filters(); apron(); };
  $("#apron").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; sel = O.aircraft[+b.dataset.a - 1]; document.querySelectorAll(".plane").forEach((p) => p.setAttribute("aria-pressed", p === b)); inspect(); if (innerWidth < 1180) $("#inspect").scrollIntoView({ block: "start" }); };
  filters(); apron(); inspect(); crew();
  O.seed().then((o) => { orders = o; inspect(); crew(); });

  /* Guided tour */
  const TOUR = [
    ["#apron-box", "هذا هو الأسطول", "لف الطائرة واضغط على محركها لتدخل فيه. كل محرك ملوّن بحالته. الأحمر يعني أنه يقترب من نهاية عمره المتوقع."],
    ["#inspect", "تفاصيل الطائرة", "الدورة تشبه رحلة واحدة. هنا ترى كم دورة بقيت لكل محرك، والسبب، والمهندس المسؤول."],
    ["#ins-box", "نتائج التحليل", "أهم ما وجده النموذج في كل المحركات، محسوب الآن. كل بطاقة تفتح الدليل عليها."],
    ["#crew-box", "الفريق", "كل مهندس له تخصص. ترى المحرك الذي يعمل عليه وكم خطوة أنجز."],
    ["#flow-box", "التقنية", "خمس خطوات من الحساس إلى القرار. اضغط على أي خطوة لتفتحها."],
    ["#learn-box", "التدريب", "فيديوهات بعين المهندس، ودروس قصيرة، وحالات عملية للمهندسين الجدد ولأي شخص يريد أن يفهم."],
  ];
  let at = -1, spot, box;
  function step(i) {
    if (i < 0 || i >= TOUR.length) { spot?.remove(); box?.remove(); spot = box = null; at = -1; $("#tour").focus({ preventScroll: true }); return; }
    at = i; const [q, h, t] = TOUR[i], el = $(q);
    if (!spot) { spot = document.createElement("div"); spot.className = "spot"; box = document.createElement("div"); box.className = "guide"; box.setAttribute("role", "dialog"); document.body.append(spot, box); }
    const r = el.getBoundingClientRect(), top = r.top + scrollY, H = Math.min(r.height, innerHeight * 0.62);
    Object.assign(spot.style, { left: r.left - 8 + "px", top: top - 8 + "px", width: r.width + 16 + "px", height: H + 16 + "px" });
    box.setAttribute("aria-label", h);
    box.innerHTML = `<h3>${h}</h3><p>${t}</p><div class="row"><span class="small muted">${fmt(i + 1)} من ${fmt(TOUR.length)}</span><span class="row"><button class="btn line sm" data-s="end">إنهاء</button><button class="btn sm" data-s="next">${i === TOUR.length - 1 ? "ابدأ الاستخدام" : "التالي"}</button></span></div>`;
    box.style.left = Math.max(16, Math.min(r.left + 20, innerWidth - box.offsetWidth - 16)) + "px"; box.style.top = top + H + 20 + "px";
    scrollTo({ top: top - 40, behavior: "smooth" });
    box.onclick = (e) => { const s = e.target.dataset.s; if (s) step(s === "next" ? at + 1 : -1); };
    box.querySelector("[data-s=next]").focus({ preventScroll: true });
  }
  $("#tour").onclick = () => step(0);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && at >= 0) step(-1); });
  addEventListener("resize", () => { if (at >= 0) step(at); });
})();
