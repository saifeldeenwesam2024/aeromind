/* Environment figures, shared by the landing page, dashboard and impact page. */
(function () {
  "use strict";
  const L = RISK.R.life, F = RISK.R.fuel, p = (v) => Math.round(v * 100);
  window.GREEN = (el) => {
    el.innerHTML = `<div class="green"><h3>كم نستخدم من عمر المحرك قبل فحصه؟</h3>
      <div class="gbar"><span>موعد ثابت للجميع</span><i style="--w:${p(L.fixed)}%"></i><b class="num">${p(L.fixed)}%</b></div>
      <div class="gbar on"><span>حسب حالة كل محرك</span><i style="--w:${p(L.condition)}%"></i><b class="num">${p(L.condition)}%</b></div>
      <p>عمر أطول لكل قطعة يعني خامات ونفايات أقل.</p>
      <h3>كم يزيد الوقود مع التآكل؟</h3><p><b class="gnum num">+${F.worn_vs_healthy_pct.toFixed(1)}%</b> وقود في المحرك المتآكل، ومثلها في انبعاث الكربون. اكتشافه مبكرًا يوقف هذه الزيادة.</p>
      <p class="small muted">النسب محسوبة من محاكاة ناسا، وليست من شركة طيران.</p></div>`;
  };
})();
