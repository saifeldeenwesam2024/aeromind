(function () {
  "use strict";
  const { $, fmt } = UI, K = RISK, S = K.R.story, N = S.risk.length, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  /* Hero: the riskiest aircraft, switching between outside and inside. */
  const a = OPS.aircraft.slice().sort((p, q) => p.worst.rul - q.worst.rul)[0], stage = PLANE3D.mount($("#stage"));
  stage.set(a.e.slice().sort((p, q) => p.rul - q.rul).map((e) => ({ id: e.id, x: e.last, rul: e.rul, level: e.level })));
  if (!still) { let x = false; setInterval(() => { if (document.hidden || scrollY > innerHeight) return; x = !x; stage.view(x ? "xray" : "all"); }, 6500); }

  /* Story: one held-out engine from its first flight to the end of its life. */
  const W = innerWidth < 700 ? 400 : 760, H = innerWidth < 700 ? 290 : 330, T = 44, B = 46, X = (i) => 16 + (i / (N - 1)) * (W - 32), Y = (v) => T + (1 - v) * (H - T - B);
  const line = (n) => S.risk.slice(0, n + 1).map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join("");
  const COL = { normal: "#2f9e62", watch: "#d08a13", alert: "#c8372d" }, first = S.first - 1;
  let timer;
  function draw(i) {
    const p = S.risk[i], end = i === N - 1, l = i >= first ? "alert" : K.level(p) === "alert" ? "watch" : K.level(p);
    $("#life").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="خطر العطل يرتفع في آخر عمر المحرك"><rect x="16" y="${T}" width="${W - 32}" height="${H - T - B}" rx="8" fill="#f1f5fa"/>
      <path d="${line(N - 1)}" fill="none" stroke="#cfdae7" stroke-width="2.5"/><path d="${line(i)}L${X(i)},${Y(0)}L16,${Y(0)}Z" fill="${COL[l]}" opacity=".16"/><path d="${line(i)}" fill="none" stroke="${COL[l]}" stroke-width="4" stroke-linejoin="round"/>
      ${i >= first ? `<line x1="${X(first)}" x2="${X(first)}" y1="${T}" y2="${H - B}" stroke="#12233d" stroke-dasharray="4 4"/><text x="${X(first) - 8}" y="28" text-anchor="end" direction="ltr" style="font-size:17px;font-weight:600;fill:#12233d">تنبيه AeroMind</text>` : ""}
      <circle cx="${X(i)}" cy="${Y(p)}" r="8" fill="${COL[l]}" stroke="#fff" stroke-width="3"/>
      <text x="16" y="${H - 16}" text-anchor="start" direction="ltr" style="font-size:16px">أول رحلة</text><text x="${W - 16}" y="${H - 16}" text-anchor="end" direction="ltr" style="font-size:16px">العطل</text><text x="28" y="${T + 24}" text-anchor="start" direction="ltr" style="font-size:16px">خطر العطل القريب</text></svg>`;
    const [h, t] = end ? ["وصل المحرك إلى العطل", `نبّه AeroMind قبله بـ <b>${K.flights(S.life - S.first)}</b>. هذا وقت يكفي لتجهيز فحص وقرار هادئ.`]
      : i >= first ? ["هنا ينبه AeroMind المهندس", `بقيت ${K.flights(S.life - 1 - i)} قبل العطل. يعرف المهندس السبب ويختار وقت الفحص.`]
      : l === "watch" ? ["بدأ التآكل يظهر في القراءات", "التغير صغير، لكن النموذج لاحظه."] : ["كل شيء يبدو طبيعيًا", "القراءات تشبه محركًا سليمًا. لا يوجد خطر قريب."];
    $("#state").className = `sstate ${l}`; $("#state").innerHTML = `<h3>${h}</h3><p>${t}</p>`;
  }
  const at = $("#at"), stop = () => { clearInterval(timer); timer = null; $("#play").textContent = "شغّل عمر المحرك"; };
  at.max = N - 1; at.oninput = () => { stop(); draw(+at.value); };
  function play() { if (timer) return stop(); if (+at.value >= N - 1) at.value = 0; $("#play").textContent = "إيقاف"; timer = setInterval(() => { const i = +at.value; at.value = Math.min(N - 1, i + (i < first - 45 ? 4 : 1)); draw(+at.value); if (+at.value >= N - 1) stop(); }, 60); }
  $("#play").onclick = play;
  if (still) { at.value = N - 1; draw(N - 1); } else { draw(0); const o = new IntersectionObserver((r) => { if (r[0].isIntersecting) { o.disconnect(); play(); } }, { threshold: 0.6 }); o.observe($("#life")); }
  GREEN($("#green"));
})();
