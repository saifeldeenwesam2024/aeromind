(function () {
  "use strict";
  const { $, fmt, param, lineChart, toast, db } = UI, O = OPS, K = RISK;
  let h = 30, e = O.byId(+param("engine")) || O.engines.slice().sort((a, b) => a.rul - b.rul)[0], orders = [];
  const HINT = { alert: "الخطر مرتفع", watch: "الخطر متوسط", normal: "الخطر منخفض" };
  const plane = () => O.planeOf(e.id);
  const list = O.aircraft.slice().sort((a, b) => a.worst.rul - b.worst.rul);

  function zones() {
    document.querySelectorAll("#span button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.h === h));
    $("#zones").innerHTML = ["alert", "watch", "normal"].map((l) => {
      const a = list.filter((q) => K.level(K.at(q.worst.rul, h)) === l);
      return `<div class="zone ${l}"><h3><i class="dot ${l}"></i>${HINT[l]}</h3><div>${a.map((q) => `<button class="plane" data-a="${q.id}" aria-pressed="${q === plane()}" aria-label="الطائرة ${q.name}، ${HINT[l]}">${O.jet(q)}<span class="num">${q.name}</span></button>`).join("") || '<p class="muted">لا توجد طائرات هنا</p>'}</div></div>`;
    }).join("");
  }
  function detail() {
    const a = plane(), p = K.at(e.rul, h), l = K.level(p), v = K.advice(e.rul);
    $("#case").innerHTML = `<div class="row between"><h2>الطائرة <span class="num">${a.name}</span></h2>${K.tag(l)}</div>
      <div class="tabs" role="group" aria-label="اختر المحرك">${a.e.map((q) => `<button data-e="${q.id}" aria-pressed="${q === e}">المحرك ${fmt(q.id)}</button>`).join("")}</div>
      <div class="gauge"><b class="${l}">${K.pct(p)}</b><span>احتمال الوصول إلى العطل خلال ${K.flights(h)} إذا لم يُفحص المحرك</span><div class="meter risk"><u style="left:${Math.min(99, Math.max(1, p * 100))}%"></u></div></div>
      <div class="note"><p><b>${v.title}.</b> ${v.text}</p></div>
      <a class="btn line sm" href="${K.inside(e.id)}">شاهد المحرك من الداخل</a>`;
    const f = K.factors(e), up = f.filter((q) => q.state !== "normal");
    $("#why").innerHTML = up.length ? `أكثر ما رفع الخطر: <b>${up.slice(0, 2).map((q) => q.name).join("، ثم ")}</b>. أقرب جزء لأقوى قراءة: ${O.MODULE[O.causes(e)[0].mod]}.` : v.k === "ok" ? "لا توجد قراءة ترفع الخطر. المحرك يشبه المحركات السليمة." : "التغير في القراءات ما زال صغيرًا، لكن الخطر يبدأ في الارتفاع بعد فترة.";
    $("#bars").innerHTML = K.bars(e);
    const w = K.wait(e.rul);
    $("#waits").innerHTML = v.k === "ok" ? "الخطر يبقى منخفضًا في الرحلات القادمة." : v.k === "now" ? "الخطر يرتفع بسرعة مع كل رحلة إضافية." : `الخطر منخفض الآن، ثم يبدأ في الارتفاع بعد نحو ${K.flights(w)}.`;
    lineChart($("#curve"), { series: [{ name: "احتمال العطل %", color: "#12233d", values: Array.from({ length: 61 }, (_, i) => K.at(e.rul, i) * 100) }], yMax: 100, x0: 0, xName: "بعد رحلات", xLabel: "عدد الرحلات قبل الفحص", mark: h, height: 280, zones: [{ from: 0, to: 10, color: "#e4f5eb" }, { from: 10, to: 50, color: "#fdf4e3" }, { from: 50, to: 100, color: "#fce8e6" }] });
    options(v);
  }
  function options(v) {
    const job = orders.find((r) => r.engine === e.id && r.status !== "closed");
    $("#opts").innerHTML = [["now", 0, "افحص الآن", "أقل خطر، لكن الطائرة تتوقف اليوم."], ["soon", 10, "افحص خلال 10 رحلات", "وقت قصير لتجهيز الفريق والقطع."], ["plan", 30, "افحص خلال 30 رحلة", "وقت مريح للتخطيط."], ["ok", 60, "أكمل المتابعة المعتادة", "لا فحص إضافي الآن."]].map(([k, n, t, d]) => { const p = K.at(e.rul, n), l = K.level(p), on = v.k === k;
      return `<div class="opt${on ? " on" : ""}"><h3>${t}</h3><p>${d}</p><p class="orisk">${n ? `الخطر أثناء الانتظار: <b class="${l}">${K.pct(p)}</b>` : "لا انتظار"}</p>${on ? `<span class="sug">اقتراح AeroMind</span>` : ""}</div>`; }).join("") + `<div class="oend">${job ? `<p>توجد مهمة لهذا المحرك مع ${O.person(job.engineer)?.role || "الفريق"}.</p><a class="btn" href="desk.html?role=engineer&who=${job.engineer}">افتح المهمة</a>` : `<p>بعد أن تختار، أرسل المهمة إلى المهندس المناسب.</p><button class="btn" id="send">أنشئ مهمة فحص</button>`}</div>`;
  }
  const show = () => { zones(); detail(); history.replaceState(null, "", `?engine=${e.id}`); };
  $("#span").onclick = (ev) => { const b = ev.target.closest("button"); if (b) { h = +b.dataset.h; show(); } };
  $("#zones").onclick = (ev) => { const b = ev.target.closest("[data-a]"); if (!b) return; e = O.aircraft[+b.dataset.a - 1].worst; show(); if (innerWidth < 1180) $("#case").scrollIntoView({ block: "start" }); else $(`#zones [data-a="${b.dataset.a}"]`).focus({ preventScroll: true }); };
  $("#case").onclick = (ev) => { const b = ev.target.closest("[data-e]"); if (b) { e = O.byId(+b.dataset.e); show(); } };
  $("#opts").onclick = async (ev) => { if (ev.target.id !== "send") return; const o = O.make(e, orders); await db.put(o); orders.push(o); toast(`أُنشئت المهمة، والمسؤول عنها: ${O.person(o.engineer).role}.`); detail(); };
  const g = K.R.test.groups;
  $("#trust").innerHTML = `جربناه على 100 محرك لم يرها أثناء التدريب. من ${fmt(g.high.engines)} محركًا قال إن خطرها مرتفع، وصل ${fmt(g.high.failed)} إلى العطل فعلًا خلال 30 رحلة. وأخطأ أيضًا: ${fmt(g.low.failed)} من ${fmt(g.low.engines)} محركًا قال إن خطرها منخفض وصلت إلى العطل.`;
  show(); O.seed().then((o) => { orders = o; detail(); });
})();
