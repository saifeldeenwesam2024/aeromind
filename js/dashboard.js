(function () {
  "use strict";
  const { $, fmt, LEVEL } = UI, O = OPS, K = RISK;
  let filter = null, orders = [];
  const needs = O.aircraft.filter((a) => K.advice(a.worst.rul).k === "now").sort((a, b) => a.worst.rul - b.worst.rul);
  const latest = (id) => orders.filter((r) => r.engine === id).sort((a, b) => b.created.localeCompare(a.created))[0];
  const count = (n, one, few, many) => `${fmt(n)} ${n >= 3 && n <= 10 ? few : n === 1 ? one : many}`;

  function decisions() {
    const open = needs.filter((a) => latest(a.worst.id)?.status !== "closed");
    $("#today").innerHTML = open.length ? `${count(open.length, "طائرة", "طائرات", "طائرة")} من ${fmt(O.aircraft.length)} تحتاج قرار فحص. ابدأ بالأعلى خطرًا.` : "لا توجد طائرة تحتاج قرارًا عاجلًا الآن.";
    $("#decs").innerHTML = open.slice(0, 4).map((a) => { const w = a.worst, f = K.factors(w)[0], o = latest(w.id);
      return `<a class="dec" href="risk.html?engine=${w.id}"><span class="djet">${O.jet(a)}</span><span><b>الطائرة <span class="num">${a.name}</span></b><span>${f.name} في المحرك ${fmt(w.id)} ${f.text}.</span><span class="muted small">${o ? `${O.person(o.engineer)?.role || "غير محدد"}، ${O.LANE[O.lane(o)]}` : "لم يبدأ أحد العمل عليها"}</span></span>${K.tag("alert")}</a>`; }).join("");
  }
  function filters() { $("#filters").innerHTML = ["alert", "watch", "normal"].map((l) => `<button data-l="${l}" aria-pressed="${filter === l}"><i class="dot ${l}"></i>${LEVEL[l]} ${fmt(O.aircraft.filter((a) => a.level === l).length)}</button>`).join(""); }
  function apron() { $("#apron").innerHTML = O.aircraft.map((a) => `<a class="plane${filter && a.level !== filter ? " dim" : ""}" href="fleet.html?plane=${a.id}" aria-label="الطائرة ${a.name}، ${LEVEL[a.level]}">${O.jet(a)}<span class="num">${a.name}</span></a>`).join(""); }
  $("#filters").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; filter = filter === b.dataset.l ? null : b.dataset.l; filters(); apron(); };

  function crew() {
    $("#crew").innerHTML = O.TEAM.map((p) => {
      const o = orders.filter((r) => r.engineer === p.id && r.status !== "closed").sort((a, b) => b.checks.length - a.checks.length)[0];
      const what = p.trainee ? '<a href="academy.html">يدرس في مكتبة التدريب</a>' : o ? `المحرك ${fmt(o.engine)} في الطائرة <span class="num">${O.planeOf(o.engine).name}</span><div class="prog" role="img" aria-label="أنجز ${o.checks.length} من ${O.STEPS.length} خطوات"><i style="width:${(o.checks.length / O.STEPS.length) * 100}%"></i></div>` : '<span class="muted">متاح لمهمة جديدة</span>';
      return `<div><span class="badge${p.trainee ? " new" : ""}">${p.id}</span><b>${p.role}</b><div>${what}</div><span class="small muted">${o && !p.trainee ? O.LANE[O.lane(o)] : ""}</span></div>`;
    }).join("");
  }
  let done = 0, seen = 0; try { const k = Object.keys(JSON.parse(localStorage.getItem("aeromind-school") || "{}")); done = k.filter((x) => /^l\d/.test(x)).length; seen = k.filter((x) => x[0] === "v").length; } catch { /* storage blocked */ }
  $("#learn").innerHTML = done + seen ? `شاهدت ${fmt(seen)} من 6 فيديوهات، وأكملت ${fmt(done)} من 12 درسًا.` : "شاهد الفحص بعين المهندس، ثم جرّب بنفسك.";
  GREEN($("#green")); filters(); apron(); decisions(); crew();
  O.seed().then((o) => { orders = o; decisions(); crew(); });

  /* Guided tour */
  const TOUR = [
    ["#dec-box", "ابدأ من هنا", "هذه الطائرات فيها خطر مرتفع. اضغط على أي واحدة لتعرف السبب وتقارن بين الفحص الآن والانتظار."],
    ["#apron-box", "كل الطائرات", "الأحمر يحتاج فحصًا، والأصفر يحتاج متابعة، والأخضر سليم. اضغط على طائرة لتراها من الداخل والخارج."],
    ["#crew-box", "الفريق", "كل مهندس له تخصص. ترى على ماذا يعمل الآن."],
    ["#green-box", "البيئة", "الصيانة في وقتها تعني عمرًا أطول للقطع ووقودًا أقل."],
    ["#learn-box", "التدريب", "فيديوهات من نظر المهندس، ودروس قصيرة وحالات عملية."],
  ];
  let at = -1, spot, box;
  function step(i) {
    if (i < 0 || i >= TOUR.length) { spot?.remove(); box?.remove(); spot = box = null; at = -1; $("#tour").focus({ preventScroll: true }); return; }
    at = i; const [q, h, t] = TOUR[i], el = $(q);
    if (!spot) { spot = document.createElement("div"); spot.className = "spot"; box = document.createElement("div"); box.className = "guide"; box.setAttribute("role", "dialog"); document.body.append(spot, box); }
    const r = el.getBoundingClientRect(), top = r.top + scrollY, H = Math.min(r.height, innerHeight * 0.62);
    Object.assign(spot.style, { left: r.left - 8 + "px", top: top - 8 + "px", width: r.width + 16 + "px", height: H + 16 + "px" });
    box.setAttribute("aria-label", h);
    box.innerHTML = `<h3>${h}</h3><p>${t}</p><div class="row"><button class="btn line sm" data-s="end">إنهاء</button><button class="btn sm" data-s="next">${i === TOUR.length - 1 ? "ابدأ الاستخدام" : "التالي"}</button></div>`;
    box.style.left = Math.max(16, Math.min(r.left + 20, innerWidth - box.offsetWidth - 16)) + "px"; box.style.top = top + H + 20 + "px";
    scrollTo({ top: top - 40, behavior: "smooth" });
    box.onclick = (e) => { const s = e.target.dataset.s; if (s) step(s === "next" ? at + 1 : -1); };
    box.querySelector("[data-s=next]").focus({ preventScroll: true });
  }
  $("#tour").onclick = () => step(0);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && at >= 0) step(-1); });
  addEventListener("resize", () => { if (at >= 0) step(at); });
})();
