(function () {
  "use strict";
  const { $, fmt, tag, SENSORS, LEVEL_TEXT, db, toast, param } = UI, A = AeroMind, F = A.model.features;
  const STEPS = ["تأكد من تأمين المحرك وعزله وفق إجراءات الشركة.", "راجع آخر سجل صيانة للمحرك.", "تأكد أن الحساسات المؤثرة تعمل وأن قراءاتها سليمة.", "افحص مدخل الضاغط وريشه بالمنظار بحثًا عن تآكل أو اتساخ.", "قارن ما رأيته بحدود دليل الشركة المصنعة."];
  const STATUS = { open: "بانتظار المهندس", review: "بانتظار اعتماد المدير", closed: "مغلق" };
  const FIND = ["لم أجد مشكلة ظاهرة", "وجدت تآكلًا أو اتساخًا", "أشك في حساس معطل", "يحتاج إلى فحص أعمق"];
  const fleet = AEROMIND_ENGINES.map((e) => ({ id: e.id, cycle: e.x.length, ...A.predict(e.x[e.x.length - 1]) })).sort((a, b) => a.rul - b.rul);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let role = param("role") === "engineer" ? "engineer" : "manager", openId = null, limit = 8;
  const count = (l) => fleet.filter((e) => e.level === l).length;
  const when = (d) => new Date(d).toLocaleString("ar-EG-u-nu-latn", { dateStyle: "medium", timeStyle: "short" });

  async function render() {
    document.querySelectorAll("[data-r]").forEach((b) => b.setAttribute("aria-selected", b.dataset.r === role));
    const orders = (await db.all()).sort((a, b) => b.created.localeCompare(a.created));
    role === "manager" ? manager(orders) : engineer(orders, await db.persistent());
  }
  const table = (o) => o.length ? `<div class="scroll"><table><tr><th>الأمر</th><th>المحرك</th><th>التوقع</th><th>الحالة</th><th>نتيجة الفحص</th><th></th></tr>${o.map((r) => `<tr><td><span class="num">${r.id}</span><br><span class="small muted">${when(r.created)}</span></td><td>${fmt(r.engine)}</td><td>${tag(r.level)} ${fmt(r.rul)}</td><td>${STATUS[r.status]}</td><td>${esc(r.finding || "لم تُسجَّل بعد")}${r.note ? `<br><span class="small muted">${esc(r.note)}</span>` : ""}</td><td>${r.status === "review" ? `<button class="btn sm" data-close="${r.id}">اعتمد وأغلق</button> <button class="btn line sm" data-back="${r.id}">أعد للمهندس</button>` : ""}</td></tr>`).join("")}</table></div>` : '<p class="muted">لا توجد أوامر فحص بعد. أنشئ أول أمر من قائمة الأولويات.</p>';

  function manager(orders) {
    const busy = new Set(orders.filter((o) => o.status !== "closed").map((o) => o.engine));
    $("#view").innerHTML = `<div class="grid g4"><div class="card stat"><b>${fmt(count("alert"))}</b>${tag("alert")}</div><div class="card stat"><b>${fmt(count("watch"))}</b>${tag("watch")}</div><div class="card stat"><b>${fmt(count("normal"))}</b>${tag("normal")}</div><div class="card stat"><b>${fmt(busy.size)}</b>أوامر فحص مفتوحة</div></div>
    <div class="card stack" style="margin-top:20px"><div class="row" style="justify-content:space-between"><h3>أوامر الفحص</h3><div class="row"><button class="btn line sm" id="csv" ${orders.length ? "" : "disabled"}>تصدير CSV</button><button class="btn line sm" id="wipe" ${orders.length ? "" : "disabled"}>امسح التجربة</button></div></div>${table(orders)}</div>
    <div class="card stack" style="margin-top:20px"><h3>الأولوية: الأقل عمرًا أولًا</h3><p class="muted">نتخيل هنا أن محركات الاختبار المئة أسطول واحد. التوقعات من النموذج الحقيقي.</p>
    <div class="scroll"><table><tr><th>المحرك</th><th>عمر التشغيل</th><th>العمر المتوقع</th><th>المدى المرجح</th><th>الحالة</th><th></th></tr>${fleet.slice(0, limit).map((e) => `<tr><td><a href="lab.html?engine=${e.id}">المحرك ${fmt(e.id)}</a></td><td>${UI.cycles(e.cycle)}</td><td><b>${fmt(e.rul)}</b> ${UI.cycWord(e.rul)}</td><td>${fmt(e.low)} إلى ${fmt(e.high)}</td><td>${tag(e.level)}</td><td>${busy.has(e.id) ? '<span class="muted">له أمر مفتوح</span>' : `<button class="btn line sm" data-new="${e.id}">أنشئ أمر فحص</button>`}</td></tr>`).join("")}</table></div>
    ${limit < fleet.length ? '<button class="btn line" id="moreRows">اعرض المزيد</button>' : ""}</div>`;
    $("#view").onclick = async (ev) => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.id === "moreRows") { limit += 20; return render(); }
      if (b.id === "csv") return csv(orders);
      if (b.id === "wipe") { if (!confirm("سيُمسح كل ما سجلته في هذه التجربة من هذا المتصفح. هل تتابع؟")) return; await db.clear(); return render(); }
      if (b.dataset.new) {
        const e = fleet.find((f) => f.id === +b.dataset.new);
        await db.put({ id: `W-${Date.now().toString(36).toUpperCase()}`, engine: e.id, cycle: e.cycle, rul: Math.round(e.rul), low: Math.round(e.low), high: Math.round(e.high), level: e.level, status: "open", created: new Date().toISOString(), checks: [], finding: "", note: "" });
        toast("أُنشئ أمر الفحص. بدّل إلى المهندس لتنفيذه."); return render();
      }
      const id = b.dataset.close || b.dataset.back, o = orders.find((r) => r.id === id);
      if (o) { o.status = b.dataset.close ? "closed" : "open"; await db.put(o); toast(b.dataset.close ? "اعتُمد الأمر وأُغلق." : "أُعيد الأمر إلى المهندس."); render(); }
    };
  }
  function csv(orders) {
    const q = (v) => { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
    const t = "\ufeff" + [["order", "engine", "cycle", "predicted_rul", "level", "status", "finding", "note", "created"], ...orders.map((o) => [o.id, o.engine, o.cycle, o.rul, o.level, o.status, o.finding, o.note, o.created])].map((r) => r.map(q).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/csv" })); a.download = "aeromind-orders.csv"; a.click(); URL.revokeObjectURL(a.href);
  }

  function engineer(orders, saved) {
    const mine = orders.filter((o) => o.status === "open"), o = mine.find((r) => r.id === openId) || mine[0];
    if (!o) { $("#view").innerHTML = '<div class="card stack"><h3>لا توجد أوامر بانتظارك</h3><p>ينشئ مدير الصيانة أمر الفحص أولًا.</p><button class="btn" id="go">انتقل إلى دور المدير</button></div>'; $("#view").onclick = (e) => { if (e.target.id === "go") { role = "manager"; render(); } }; return; }
    openId = o.id;
    const x = AEROMIND_ENGINES.find((e) => e.id === o.engine).x[o.cycle - 1], top = A.explain(x).map((v, i) => ({ f: F[i], v })).sort((a, b) => a.v - b.v).slice(0, 3);
    const names = top.map((t) => SENSORS[t.f][0]);
    const QA = [
      ["لماذا وصلني هذا الأمر؟", `توقع النموذج ${o.rul} ${UI.cycWord(o.rul)} متبقية. ${LEVEL_TEXT[o.level]}`],
      ["ما أكثر القراءات تأثيرًا؟", `${names.join("، ثم ")}. ${top.map((t) => `${SENSORS[t.f][0]}: ${SENSORS[t.f][2]}`).join(". ")}.`],
      ["ما مدى ثقتي في الرقم؟", `المدى المرجح من ${o.low} إلى ${o.high} ${UI.cycWord(o.high)}. متوسط خطأ النموذج ${AEROMIND_METRICS.test.mae_capped.toFixed(0)} دورة تقريبًا، وقد يخطئ أكثر من ذلك.`],
      ["ماذا أفعل إذا شككت في حساس؟", "سجّل ذلك في النتيجة. قراءة خاطئة تعطي توقعًا خاطئًا، والنموذج لا يكتشف الحساس المعطل."],
      ["هل أستطيع إيقاف الطائرة أو إطلاقها من هنا؟", "لا. القرار يصدر من الأشخاص المخولين وبالإجراءات المعتمدة في الشركة."],
    ];
    $("#view").innerHTML = `${mine.length > 1 ? `<label>أمر الفحص<select id="pickOrder">${mine.map((m) => `<option value="${m.id}" ${m.id === o.id ? "selected" : ""}>المحرك ${m.engine} (${m.id})</option>`).join("")}</select></label>` : ""}
    <div class="grid g2" style="margin-top:14px"><div class="card stack"><div class="row" style="justify-content:space-between"><h3>فحص المحرك ${fmt(o.engine)}</h3>${tag(o.level)}</div>
      ${STEPS.map((s, i) => `<label class="check"><input type="checkbox" data-i="${i}" ${o.checks.includes(i) ? "checked" : ""}><span>${s}</span></label>`).join("")}
      <p class="small muted">خطوات تعليمية مبسطة، وليست إجراء صيانة معتمدًا.</p>
      <label>ماذا وجدت؟<select id="finding"><option value="">اختر النتيجة</option>${FIND.map((f) => `<option ${f === o.finding ? "selected" : ""}>${f}</option>`).join("")}</select></label>
      <label>ملاحظة<textarea id="note" rows="3" maxlength="400">${esc(o.note)}</textarea></label>
      <button class="btn" id="send">أرسل للاعتماد</button><p class="small muted">${saved ? "يُحفظ عملك في قاعدة بيانات داخل هذا المتصفح (IndexedDB)." : "المتصفح يمنع الحفظ الدائم، لذلك ستضيع البيانات عند إغلاق الصفحة."}</p></div>
    <div class="stack"><div class="card stack"><h3>مساعد المهندس</h3><p class="muted">إجابات جاهزة تُملأ من نتيجة النموذج. ليست محادثة مع ذكاء اصطناعي.</p>${QA.map(([q, a]) => `<details><summary style="cursor:pointer;font-weight:500;padding:8px 0">${q}</summary><p>${a}</p></details>`).join("")}</div>
      <div class="row"><a class="btn line" href="twin.html?engine=${o.engine}&cycle=${o.cycle}">افتح التوأم الرقمي</a><a class="btn line" href="vr.html?engine=${o.engine}">شاهده في VR</a></div></div></div>`;
    const save = async () => { o.checks = [...document.querySelectorAll("[data-i]:checked")].map((c) => +c.dataset.i); o.finding = $("#finding").value; o.note = $("#note").value.trim(); await db.put(o); };
    $("#view").onchange = (e) => { if (e.target.id === "pickOrder") { openId = e.target.value; render(); } else save(); };
    $("#view").onclick = async (e) => {
      if (e.target.id !== "send") return; await save();
      if (o.checks.length < STEPS.length) return toast("أكمل خطوات الفحص الخمس أولًا.");
      if (!o.finding) return toast("اختر نتيجة الفحص أولًا.");
      o.status = "review"; await db.put(o); openId = null; toast("أُرسل للمدير لاعتماده."); render();
    };
  }
  document.querySelector(".tabs").onclick = (e) => { const b = e.target.closest("[data-r]"); if (b) { role = b.dataset.r; $("#view").onchange = null; render(); } };
  render();
})();
