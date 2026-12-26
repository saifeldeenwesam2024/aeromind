/* Training library: six first-person clips, 12 short lessons with one question each, practical cases on
   real test engines, and a glossary. Progress stays in localStorage. */
(function () {
  "use strict";
  const { $, fmt, tag, SENSORS, LEVEL, cycles, lineChart, examples, param } = UI, O = OPS, A = AeroMind, M = A.model, F = M.features, ex = examples();
  const eng = (id) => AEROMIND_ENGINES.find((e) => e.id === id), last = (e) => e.x[e.x.length - 1], KEY = "aeromind-school";
  let done = {}; try { done = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { /* storage blocked */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* storage blocked */ } };
  const PART = {
    fan: "تدور في المقدمة وتسحب الهواء. أغلب الهواء يمر حول قلب المحرك ويعطي معظم قوة الدفع.", lpc: "يضغط الهواء الداخل إلى القلب ضغطة أولى.", hpc: "يضغط الهواء بشدة قبل الاحتراق. هذا هو الجزء الذي يتآكل في بيانات المشروع.",
    comb: "يختلط الهواء المضغوط بالوقود ويشتعل، فترتفع حرارته كثيرًا.", hpt: "يدور بالغاز الساخن ويشغّل الضاغط العالي.", lpt: "يأخذ ما بقي من طاقة الغاز ويشغّل المروحة والضاغط المنخفض.", core: "عمود يصل التوربين العالي بالضاغط العالي، فيدوران معًا.",
  };
  const hist = (id, el, zones = true, f) => { const e = eng(id), i = F.indexOf(f), v = f ? e.x.map((r) => r[i]) : e.x.map((r) => A.predict(r).rul), lo = Math.min(...v), hi = Math.max(...v), g = (hi - lo) * 0.1;
    lineChart(el, f ? { series: [{ name: SENSORS[f][0], color: "#1668c7", values: v }], yMin: lo - g, yMax: hi + g, unit: "raw", decimals: hi - lo > 8 ? 0 : 2, height: 230 } : { series: [{ name: "العمر المتوقع", color: "#1668c7", values: v }], yMax: 130, height: 230, zones: zones ? [{ from: 0, to: M.alert, color: "#fce8e6" }, { from: M.alert, to: M.watch, color: "#fdf4e3" }] : [] }); };
  const parts = (el) => { el.innerHTML = `<div class="fig">${engineSVG()}</div><div class="note" id="part" aria-live="polite"></div>`;
    const on = (m) => { el.querySelectorAll(".mod").forEach((p) => p.classList.toggle("sel", p.dataset.m === m)); $("#part").innerHTML = `<b>${O.MODULE[m]}.</b> ${PART[m]}`; };
    el.onclick = (e) => { const m = e.target.closest(".mod"); if (m) on(m.dataset.m); }; el.onkeydown = (e) => { const m = e.target.closest(".mod"); if (m && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); on(m.dataset.m); } }; on("fan"); };
  const bars = (id, el) => { const c = O.causes(O.byId(id)), t = [...c].sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 5), m = Math.abs(t[0].v);
    el.innerHTML = `<div class="bars">${t.map((k) => `<div class="bar"><span>${k.name}</span><span class="track"><span class="fill" style="width:${(Math.abs(k.v) / m) * 50}%;${k.v < 0 ? "right:50%;background:#c2600a" : "left:50%;background:#1668c7"}"></span></span><span class="num">${k.v > 0 ? "+" : "−"}${Math.abs(k.v).toFixed(1)}</span></div>`).join("")}</div><div class="legend"><span style="--c:#c2600a">يقلل العمر المتوقع</span><span style="--c:#1668c7">يزيد العمر المتوقع</span></div>`; };
  const sensors = (el) => { el.innerHTML = `<div class="scroll"><table><tr><th>القراءة</th><th>الجزء</th><th>معناها</th><th>مع التآكل في هذه البيانات</th></tr>${F.map((f) => { const s = M.stats[f]; return `<tr><td><b>${SENSORS[f][0]}</b></td><td>${O.MODULE[SENSORS[f][3]]}</td><td>${SENSORS[f][2]}</td><td>${s.worn > s.healthy ? "ترتفع" : "تنخفض"}</td></tr>`; }).join("")}</table></div>`; };
  const T = AEROMIND_METRICS.test.alert.confusion;
  /* q: question, right answer first (shuffled on screen), then the explanation. */
  const L = [
    ["المحرك", "كيف يعمل محرك الطائرة؟", "<p>المحرك النفاث يسحب الهواء، ويضغطه، ويحرق معه الوقود، ثم يدفعه بسرعة إلى الخلف. اندفاع الهواء إلى الخلف يدفع الطائرة إلى الأمام.</p><p>اضغط على كل جزء في الرسم لتعرف وظيفته.</p>", parts, ["من أين تأتي أغلب قوة الدفع في محرك المروحة التوربينية؟", ["من الهواء الذي تدفعه المروحة حول القلب", "من عمود القلب", "من الوقود قبل أن يحترق"], "المروحة تحرك كمية هواء أكبر بكثير مما يدخل قلب المحرك."]],
    ["المحرك", "لماذا يتآكل الضاغط؟", `<p>الهواء يحمل غبارًا وأملاحًا. مع كل رحلة تتسخ ريش الضاغط أو تتآكل حوافها قليلًا، فيقل ضغطه للهواء.</p><p>ليصل المحرك إلى قوة الدفع نفسها يحتاج إلى وقود أكثر، فترتفع الحرارة. هذه حرارة خرج التوربين في المحرك ${ex.alert} من البيانات.</p>`, (el) => hist(ex.alert, el, false, "s4"), ["ماذا يحدث لحرارة خرج التوربين عندما تقل كفاءة الضاغط؟", ["ترتفع تدريجيًا", "تصبح صفرًا", "لا تتغير أبدًا"], "الضاغط الأضعف يحتاج إلى وقود أكثر للحصول على الدفع نفسه، فترتفع الحرارة."]],
    ["المحرك", "ما الحساسات الأربعة عشر؟", "<p>كل حساس يراقب شيئًا واحدًا: حرارة أو ضغطًا أو سرعة. حساس واحد لا يكفي للحكم. انظر إلى عدة قراءات معًا.</p>", sensors, ["قراءة واحدة تغيرت فجأة، وباقي القراءات ثابتة. ما أول احتمال تتحقق منه؟", ["الحساس نفسه أو توصيله", "تغيير المحرك فورًا", "تجاهل القراءة"], "العطل الحقيقي يظهر غالبًا في أكثر من قراءة. ابدأ بالتأكد من الحساس."]],
    ["قراءة النموذج", "ما معنى العمر المتبقي؟", `<p>العمر المتبقي (RUL) هو عدد دورات التشغيل قبل الوصول إلى حد التآكل. الدورة تشبه رحلة واحدة: إقلاع وطيران وهبوط.</p><p>أقصى توقع هو 125 دورة. لو رأيت 125 فالمعنى أن النموذج لا يرى تآكلًا بعد.</p>`, (el) => hist(ex.alert, el), ["النموذج يقول 125 دورة. ماذا تفهم؟", ["لا تظهر علامات تآكل واضحة بعد", "سيتعطل المحرك بعد 125 يومًا", "بقيت 125 ساعة"], "125 هو الحد الأعلى الذي تعلمه النموذج، والوحدة هي الدورة وليست اليوم."]],
    ["قراءة النموذج", "لماذا يعطي مدى وليس رقمًا واحدًا؟", `<p>كل توقع فيه خطأ. لذلك يعرض AeroMind مدى مرجحًا. صُمم المدى ليشمل العمر الحقيقي في 80% من الحالات، وشمله في ${fmt(AEROMIND_METRICS.test.interval_coverage * 100)}% من محركات الاختبار.</p><p>عند التخطيط انظر إلى الطرف الأقل من المدى، لا إلى الرقم الأوسط فقط.</p>`, (el) => { const e = O.byId(ex.watch); el.innerHTML = `<div class="fig light"><b>المحرك ${e.id}: ${cycles(e.rul)}</b><p>المدى المرجح من ${fmt(e.low)} إلى ${fmt(e.high)}</p><div class="meter"><i style="left:${(e.low / 125) * 100}%;width:${((e.high - e.low) / 125) * 100}%"></i><u style="left:${(e.rul / 125) * 100}%"></u></div></div>`; }, ["التوقع 45 دورة والمدى من 24 إلى 72. متى تخطط للفحص؟", ["قبل الدورة 24", "عند الدورة 72", "عند الدورة 45 بالضبط"], "الطرف الأقل يعطيك هامش أمان إذا كان النموذج متفائلًا."]],
    ["قراءة النموذج", "كيف تقرأ سبب التوقع؟", `<p>كل قراءة إما تخفض العمر المتوقع أو ترفعه. البرتقالي يخفض والأزرق يرفع. هذا تفسير المحرك ${ex.alert}.</p><p>التفسير يشرح حساب النموذج. لا يثبت أي قطعة تعطلت.</p>`, (el) => bars(ex.alert, el), ["أطول شريط برتقالي هو حرارة خرج التوربين. ماذا يعني؟", ["هي أكثر قراءة خفّضت التوقع", "التوربين مكسور بالتأكيد", "الحساس معطل"], "التفسير يوجهك إلى أين تنظر أولًا، والفحص هو الذي يحدد السبب."]],
    ["قراءة النموذج", "متى يخطئ النموذج؟", `<p>في الاختبار كان ${fmt(T[1][0] + T[1][1])} محركًا قريبًا من نهاية عمره. نبّه النموذج إلى ${fmt(T[1][1])} منها، وصنّف ${fmt(T[1][0])} «مراقبة». وأعطى إنذارًا خاطئًا واحدًا.</p><p>لذلك لا تهمل محركًا في حالة «مراقبة»، ولا تعتبر «سليم» ضمانًا.</p>`, (el) => { const e = eng(ex.wrong), p = A.predict(last(e)); el.innerHTML = `<div class="note warn"><b>مثال: المحرك ${e.id}</b><br>توقع النموذج ${cycles(p.rul)}، والعمر الحقيقي في ملف ناسا ${cycles(e.rul)}.</div>`; }, ["النموذج يقول «مراقبة»، ورأيت اتساخًا واضحًا في الضاغط. ماذا تفعل؟", ["أكتب ما رأيته وأبلغ المسؤول", "أثق في النموذج وأغلق المهمة", "أغيّر رقم النموذج"], "ما تراه في الفحص أقوى من التوقع."]],
    ["الفحص", "السلامة قبل أي شيء", "<p>لا تقترب من المحرك قبل أن تتأكد أنه متوقف ومعزول وأن هناك علامة تمنع تشغيله. المحرك يبقى ساخنًا بعد الإيقاف.</p><ul class=\"clean\"><li>اتبع إجراءات الشركة ودليل المصنع دائمًا.</li><li>البس معدات الوقاية المطلوبة.</li><li>عُدّ أدواتك قبل العمل وبعده. أداة منسية قد تدمر المحرك.</li><li>إذا لم تكن متأكدًا فتوقف واسأل.</li></ul>", null, ["انتهيت من العمل ونقصت أداة واحدة. ماذا تفعل؟", ["أوقف كل شيء وأبلغ وأبحث عنها", "أكمل وأبحث غدًا", "آخذ أداة بديلة"], "جسم غريب داخل المحرك خطر كبير، لذلك لا يعود المحرك إلى العمل قبل إيجادها."]],
    ["الفحص", "الفحص بالمنظار", "<p>المنظار كاميرا رفيعة تدخل من فتحات صغيرة، فترى الريش دون فك المحرك. افحص بترتيب ثابت حتى لا تنسى ريشة.</p><p>ابحث عن: اتساخ، حواف متآكلة، انثناء، أو كسر صغير. صوّر ما تجده وسجّل مكانه.</p>", (el) => { el.innerHTML = `<div class="fig light"><b>خطوات أمر الفحص في AeroMind</b><ol class="steps">${O.STEPS.map((s) => `<li>${s}</li>`).join("")}</ol></div>`; }, ["لماذا نفحص الريش بترتيب ثابت؟", ["حتى لا ننسى أي ريشة", "ليعمل المنظار أسرع", "لأن النموذج يطلب ذلك"], "الترتيب يجعل الفحص كاملًا ويسهّل على زميلك مراجعته."]],
    ["الفحص", "كيف تكتب نتيجة مفيدة؟", "<p>اكتب ما رأيته، لا ما تظنه. اذكر المكان والوصف والقياس إن وُجد.</p><div class=\"grid g2\"><div class=\"note warn\"><b>غير مفيد</b><br>«الضاغط ليس جيدًا.»</div><div class=\"note\"><b>مفيد</b><br>«اتساخ على ريش المرحلة الثالثة في الضاغط العالي. لا توجد كسور. الصور مرفقة.»</div></div>", null, ["أي ملاحظة أفضل؟", ["تآكل في حافة ريشتين بالمرحلة الثانية، والصور مرفقة", "المحرك يبدو قديمًا", "كل شيء تمام تقريبًا"], "الملاحظة الجيدة فيها مكان ووصف ودليل."]],
    ["العمل في المنصة", "من يفعل ماذا؟", "<p>المدير يرى الأولويات وينشئ أمر الفحص. النظام يقترح المهندس حسب الجزء الذي خفّض التوقع أكثر. المهندس يفحص ويسجل. المدير يعتمد أو يعيد الأمر.</p><p>AeroMind لا يسمح بإقلاع طائرة ولا يوقفها. هذا قرار المختصين المعتمدين.</p>", (el) => { el.innerHTML = `<div class="scroll"><table><tr><th>الدور</th><th>الأجزاء</th></tr>${O.TEAM.filter((p) => !p.trainee).map((p) => `<tr><td>${p.role}</td><td>${p.mods.map((m) => O.MODULE[m]).join("، ") || "يساعد عندما تزيد المهام"}</td></tr>`).join("")}</table></div>`; }, ["من يعتمد نتيجة الفحص في AeroMind؟", ["مدير الصيانة", "النموذج", "المتصفح"], "النموذج يقترح فقط، والاعتماد يبقى للإنسان."]],
    ["العمل في المنصة", "من التنبيه إلى الإغلاق", `<p>جرّب الطريق كله بنفسك:</p><ol class="steps"><li>افتح <a href="lab.html?engine=${ex.alert}">المحرك ${ex.alert} في المختبر</a> واقرأ التوقع والسبب.</li><li>اضغط «أنشئ أمر فحص».</li><li>أكمل الخطوات الخمس واكتب ما وجدته.</li><li>بدّل إلى «مدير الصيانة» واعتمد الأمر.</li></ol>`, null, ["ماذا يحدث إذا رأى المدير أن النتيجة ناقصة؟", ["يعيد الأمر إلى المهندس", "يُحذف المحرك", "يغلقه النموذج تلقائيًا"], "الأمر يعود إلى المهندس ليكمله، ولا يُغلق إلا باعتماد المدير."]],
  ];
  const CASES = [ex.alert, ex.normal, ex.watch, ex.wrong, 34].filter((v, i, a) => a.indexOf(v) === i);
  const WORDS = [["RUL", "العمر المتبقي: عدد الدورات قبل الوصول إلى حد التآكل."], ["الدورة (Cycle)", "تشغيل واحد كامل للمحرك، ويشبه رحلة واحدة."], ["الصيانة التنبؤية", "صيانة تعتمد على حالة المحرك، لا على موعد ثابت فقط."], ["C-MAPSS", "برنامج محاكاة محركات من ناسا. منه جاءت بيانات المشروع."], ["SHAP", "طريقة تحسب كم أضافت كل قراءة إلى التوقع أو خصمت منه."], ["Gradient Boosting", "نموذج يجمع أشجار قرار صغيرة، كل شجرة تصحح خطأ ما قبلها."], ["MAE", `متوسط الخطأ بالدورات. في اختبارنا ${fmt(AEROMIND_METRICS.test.mae_capped, 1)}.`], ["RMSE", `مقياس خطأ يعاقب الأخطاء الكبيرة أكثر. في اختبارنا ${fmt(AEROMIND_METRICS.test.rmse_capped, 1)}.`], ["Recall", "من كل المحركات الحرجة، كم محركًا نبّهنا إليه."], ["Precision", "من كل التنبيهات، كم تنبيهًا كان صحيحًا."], ["المنظار (Borescope)", "كاميرا رفيعة ترى داخل المحرك دون فكه."], ["التوأم الرقمي", "نسخة مرئية من المحرك تتغير مع قراءاته."], ["HPC", "الضاغط العالي، وهو الجزء الذي يتآكل في هذه البيانات."], ["HPT / LPT", "التوربين العالي والتوربين المنخفض."], ["FOD", "جسم غريب يدخل المحرك وقد يتلفه، مثل حصاة أو أداة منسية."], ["نسبة التحويل", "الهواء المار حول القلب مقارنة بالهواء المار داخله."]];
  const V = window.AEROMIND_CLIPS, seen = () => V.filter((c) => done["v" + c.id]).length; let player = null;
  let cur;
  const count = () => L.filter((_, i) => done["l" + i]).length;
  function toc() {
    let g = "", h = `<h3>بعين المهندس</h3><button data-l="clips" aria-current="${cur === "clips"}"><i style="border:0"></i>كل الفيديوهات</button>` + V.map((c) => `<button data-l="v-${c.id}" class="${done["v" + c.id] ? "done" : ""}" aria-current="${cur === "v-" + c.id}"><i></i>${c.title}</button>`).join("");
    L.forEach((l, i) => { if (l[0] !== g) h += `<h3>${(g = l[0])}</h3>`; h += `<button data-l="${i}" class="${done["l" + i] ? "done" : ""}" aria-current="${cur === String(i)}"><i></i>${l[1]}</button>`; });
    $("#toc").innerHTML = h + `<h3>التطبيق</h3><button data-l="cases" class="${CASES.every((c) => done["c" + c]) ? "done" : ""}" aria-current="${cur === "cases"}"><i></i>حالات عملية</button><button data-l="words" aria-current="${cur === "words"}"><i style="border:0"></i>قاموس المصطلحات</button>`;
    $("#ptext").textContent = `شاهدت ${seen()} من ${V.length} فيديوهات، وأكملت ${count()} من ${L.length} درسًا`; $("#pbar").style.width = ((count() + seen()) / (L.length + V.length)) * 100 + "%";
  }
  function open(k, jump) {
    cur = String(k); history.replaceState(null, "", `?lesson=${cur}`); toc(); const box = $("#lesson"); box.onclick = null; box.oninput = null; player?.stop(); player = null;
    if (cur === "clips") clips(box); else if (cur.startsWith("v-")) clip(box, V.find((c) => "v-" + c.id === cur)); else if (cur === "cases") cases(box); else if (cur === "words") words(box); else lesson(box, +cur);
    if (jump) scrollTo({ top: innerWidth < 940 ? box.getBoundingClientRect().top + scrollY - 80 : 0 });
  }
  const card = (c) => `<button class="clip" data-go="v-${c.id}"><span class="pic"><img src="../assets/video/${c.id}.jpg" alt="" width="1280" height="720" loading="lazy"><em class="num">0:${c.dur}</em>${done["v" + c.id] ? '<u>شاهدته</u>' : ""}</span><b>${c.title}</b><span class="small muted">${c.about}</span></button>`;
  function clips(box) {
    box.innerHTML = `<h2>شاهد العمل بعين المهندس</h2><p>ستة فيديوهات قصيرة لما يراه المهندس داخل النظارة وهو يعمل. في منتصف كل فيديو سؤال، ولا يكمل إلا بعد أن تجيب. المشاهد محاكاة ثلاثية الأبعاد، وليست تصويرًا حقيقيًا.</p><div class="clips">${V.map(card).join("")}</div>`;
    box.onclick = (e) => { const b = e.target.closest("[data-go]"); if (b) open(b.dataset.go, true); };
  }
  function clip(box, c) {
    const i = V.indexOf(c), nx = V[i + 1]; box.innerHTML = `<span class="muted">الفيديو ${fmt(i + 1)} من ${fmt(V.length)}</span><h2>${c.title}</h2><p>${c.about}</p><div id="player"></div><div class="row"><button class="btn line" data-go="${c.lesson}">الدرس: ${L[c.lesson][1]}</button><button class="btn" data-go="${nx ? "v-" + nx.id : "0"}">${nx ? "الفيديو التالي" : "إلى الدروس"}</button></div>`;
    player = PLAYER.mount($("#player"), c, { onDone: () => { done["v" + c.id] = 1; save(); toc(); } });
    box.onclick = (e) => { const b = e.target.closest("[data-go]"); if (b) open(b.dataset.go, true); };
  }
  function lesson(box, i) {
    const [, title, text, fig, [q, opts, why]] = L[i], order = opts.map((_, j) => (j + i) % opts.length);
    box.innerHTML = `<span class="muted">الدرس ${fmt(i + 1)} من ${fmt(L.length)}</span><h2>${title}</h2>${text}${fig ? '<div id="fig" class="stack"></div>' : ""}${V.filter((c) => c.lesson === i).map((c) => `<div class="see">${card(c)}</div>`).join("")}<div class="quiz"><h3>${q}</h3>${order.map((j) => `<button class="opt" data-o="${j}">${opts[j]}</button>`).join("")}<p id="ans" role="status" style="margin-top:10px"></p></div><div class="row"><a class="btn line only-s" href="#toc">كل الدروس</a><button class="btn" data-go="${i + 1 < L.length ? i + 1 : "cases"}">${i + 1 < L.length ? "الدرس التالي" : "إلى الحالات العملية"}</button></div>`;
    if (fig) fig($("#fig"));
    box.onclick = (e) => {
      const g = e.target.closest("[data-go]"); if (g) return open(g.dataset.go, true);
      const b = e.target.closest(".opt"); if (!b || b.disabled) return; const ok = b.dataset.o === "0"; b.classList.add(ok ? "right" : "wrong"); b.disabled = true;
      $("#ans").innerHTML = ok ? `<b>صحيح.</b> ${why}` : "ليست هذه. اقرأ الدرس مرة أخرى وجرّب إجابة ثانية.";
      if (ok) { box.querySelectorAll(".opt").forEach((o) => (o.disabled = true)); done["l" + i] = 1; save(); toc(); }
    };
  }
  let at = 0;
  function cases(box) {
    const e = eng(CASES[at]), x = last(e), show = ["s4", "s11", "s3", "s9", "s15"];
    box.innerHTML = `<span class="muted">الحالة ${fmt(at + 1)} من ${fmt(CASES.length)}</span><h2>المحرك ${fmt(e.id)}: ما حالته؟</h2><p>اقرأ الأرقام قبل أن ترى النموذج. قارن القراءة الآن بالمحرك السليم وبالمحرك قرب نهاية عمره، ثم احكم.</p>
      <div class="scroll"><table><tr><th>القراءة</th><th>الآن</th><th>محرك سليم</th><th>قرب نهاية العمر</th></tr>${show.map((f) => { const s = M.stats[f], d = s.max - s.min > 5 ? 1 : 2; return `<tr><td>${SENSORS[f][0]}</td><td><b>${fmt(x[F.indexOf(f)], d)}</b></td><td>${fmt(s.healthy, d)}</td><td>${fmt(s.worn, d)}</td></tr>`; }).join("")}</table></div>
      <h3>حرارة خرج التوربين عبر عمر المحرك</h3><div id="cc"></div><div class="quiz"><h3>ما حكمك؟</h3><div class="row">${["normal", "watch", "alert"].map((l) => `<button class="btn line" data-j="${l}">${LEVEL[l]}</button>`).join("")}</div><div id="cans" role="status" class="stack" style="margin-top:14px"></div></div>`;
    hist(e.id, $("#cc"), false, "s4");
    box.onclick = (ev) => {
      if (ev.target.closest("[data-next]")) { at = (at + 1) % CASES.length; return open("cases", true); }
      const b = ev.target.closest("[data-j]"); if (!b) return; const p = A.predict(x), real = A.levelOf(Math.min(M.cap, e.rul)), mine = b.dataset.j; done["c" + e.id] = 1; save(); toc();
      box.querySelectorAll("[data-j]").forEach((q) => (q.disabled = true));
      $("#cans").innerHTML = `<div class="scroll"><table><tr><th>حكمك</th><th>النموذج</th><th>الحقيقة في ملف ناسا</th></tr><tr><td>${tag(mine)}</td><td>${tag(p.level)} ${cycles(p.rul)}</td><td>${tag(real)} ${cycles(e.rul)}</td></tr></table></div><p>${mine === real ? "حكمك يطابق الحقيقة." : "حكمك يختلف عن الحقيقة. راجع القراءات التي ابتعدت عن المحرك السليم."} ${p.level !== real ? "والنموذج أخطأ في هذه الحالة، ولهذا نحتاج إلى المهندس." : "والنموذج أصاب الحالة."}</p><p>أكثر قراءة خفّضت التوقع: ${O.causes(O.byId(e.id))[0].v < -0.5 ? O.causes(O.byId(e.id))[0].name : "لا توجد"}.</p><div class="row"><button class="btn" data-next>الحالة التالية</button><a class="btn line" href="lab.html?engine=${e.id}">افتحه في المختبر</a></div>`;
    };
  }
  function words(box) {
    box.innerHTML = '<h2>قاموس المصطلحات</h2><label for="wq">ابحث عن كلمة</label><input type="search" id="wq" autocomplete="off"><div id="wl"></div>';
    const draw = (q) => { const l = WORDS.filter((w) => w.join(" ").toLowerCase().includes(q.trim().toLowerCase())); $("#wl").innerHTML = l.length ? `<dl class="kv" style="gap:14px 24px">${l.map(([a, b]) => `<dt><b style="color:var(--ink)"><bdi>${a}</bdi></b></dt><dd style="font-weight:400">${b}</dd>`).join("")}</dl>` : '<p class="muted">لا توجد كلمة بهذا الاسم.</p>'; };
    draw(""); $("#wq").oninput = (e) => draw(e.target.value);
  }
  $("#toc").onclick = (e) => { const b = e.target.closest("button"); if (b) open(b.dataset.l, true); };
  const p = param("lesson"), q = param("clip");
  open(V.some((c) => c.id === q) ? "v-" + q : V.some((c) => "v-" + c.id === p) || p === "cases" || p === "words" || (p && L[+p]) ? p : "clips");
})();
