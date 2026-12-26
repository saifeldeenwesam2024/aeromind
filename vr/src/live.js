/**
 * Bridge between the VR story and the real AeroMind model.
 *
 * Runs the trained model (../js/engine.js) on one NASA C-MAPSS test engine,
 * chosen with ?engine=<1..100>. Everything the panels show about remaining
 * life, sensors and evidence comes from here. The visual blade inspection is a
 * scripted scenario and is labelled as such in the experience.
 */
const { AeroMind, AEROMIND_ENGINES, AEROMIND_METRICS } = window;
const wanted = Number(new URLSearchParams(location.search).get('engine')) || 76;
const engine = AEROMIND_ENGINES.find((e) => e.id === wanted) ?? AEROMIND_ENGINES[75];
const x = engine.x.at(-1);
const F = AeroMind.model.features;
const S = AeroMind.model.stats;
const NAMES = {
  s2: 'حرارة ضاغط الضغط المنخفض', s3: 'حرارة ضاغط الضغط العالي', s4: 'حرارة خرج التوربين', s7: 'ضغط خرج الضاغط',
  s8: 'سرعة المروحة', s9: 'سرعة القلب', s11: 'الضغط الساكن للضاغط', s12: 'نسبة الوقود إلى الضغط',
  s13: 'سرعة المروحة المصححة', s14: 'سرعة القلب المصححة', s15: 'نسبة التحويل', s17: 'طاقة هواء السحب',
  s20: 'هواء تبريد التوربين العالي', s21: 'هواء تبريد التوربين المنخفض',
};
const shift = (f) => {
  const { healthy, worn } = S[f];
  return Math.min(1, Math.max(0, (x[F.indexOf(f)] - healthy) / (worn - healthy)));
};
const phi = AeroMind.explain(x);
const top = phi.map((v, i) => ({ f: F[i], v })).sort((a, b) => a.v - b.v).slice(0, 4);
const p = AeroMind.predict(x);
const t = AEROMIND_METRICS.test;

export const LIVE = {
  id: engine.id,
  cycles: engine.x.length,
  rul: Math.round(p.rul), low: Math.round(p.low), high: Math.round(p.high),
  level: p.level,
  levelAr: { alert: 'تنبيه', watch: 'مراقبة', normal: 'سليم' }[p.level],
  state: { alert: 'fault', watch: 'warn', normal: 'ok' }[p.level],
  cap: AeroMind.model.cap,
  top: top.map((e) => ({ f: e.f, name: NAMES[e.f], cycles: e.v })),
  shift,
  sensor: (f) => x[F.indexOf(f)],
  /** Real Ps30 history of this engine, replayed on the telemetry panel. */
  trace: engine.x.map((r) => r[F.indexOf('s11')]),
  truth: engine.rul,
  mae: Math.round(t.mae_capped * 10) / 10,
  hit: t.alert.confusion[1][1], positives: t.alert.positives, falseAlarms: t.alert.confusion[0][1],
};
