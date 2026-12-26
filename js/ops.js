/* Operations layer: demo aircraft, demo engineers, and work orders built on the
   real model output. The engines and predictions are real model results on NASA
   simulated data. Grouping engines into aircraft and the team are examples. */
(function () {
  "use strict";
  const { SENSORS, db } = UI, A = AeroMind, F = A.model.features;
  const STEPS = ["تأكد من تأمين المحرك وعزله وفق إجراءات الشركة.", "راجع آخر سجل صيانة للمحرك.", "تأكد أن الحساسات المؤثرة تعمل وأن قراءاتها سليمة.", "افحص مدخل الضاغط وريشه بالمنظار بحثًا عن تآكل أو اتساخ.", "قارن ما رأيته بحدود دليل الشركة المصنعة."];
  const MODULE = { fan: "المروحة", lpc: "الضاغط المنخفض", hpc: "الضاغط العالي", comb: "غرفة الاحتراق", hpt: "التوربين العالي", lpt: "التوربين المنخفض", core: "عمود القلب" };
  const TEAM = [
    { id: "E1", role: "مهندس المروحة", mods: ["fan"] },
    { id: "E2", role: "مهندس الضواغط", mods: ["lpc", "hpc"] },
    { id: "E3", role: "مهندس التوربينات والاحتراق", mods: ["comb", "hpt", "lpt"] },
    { id: "E4", role: "مهندس القلب والسرعات", mods: ["core"] },
    { id: "E5", role: "مهندس الفحص بالمنظار", mods: [], spare: true },
    { id: "E6", role: "مهندس جديد تحت التدريب", mods: [], trainee: true },
  ];
  const engines = AEROMIND_ENGINES.map((e) => ({ id: e.id, cycle: e.x.length, x: e.x, last: e.x[e.x.length - 1], ...A.predict(e.x[e.x.length - 1]) }));
  const byId = (id) => engines.find((e) => e.id === id);
  const RANK = { normal: 0, watch: 1, alert: 2 };
  /* Engines 1+2 form aircraft 1, 3+4 aircraft 2, and so on. */
  const aircraft = Array.from({ length: engines.length / 2 }, (_, i) => {
    const e = [engines[2 * i], engines[2 * i + 1]], worst = e[0].rul <= e[1].rul ? e[0] : e[1];
    return { id: i + 1, name: `AM-${String(i + 1).padStart(2, "0")}`, e, worst, level: RANK[e[0].level] > RANK[e[1].level] ? e[0].level : e[1].level };
  });
  const cause = new Map();
  /* Sensors that lowered this engine's prediction the most (SHAP). */
  function causes(e) {
    const k = `${e.id}:${e.cycle}`;
    if (!cause.has(k)) cause.set(k, A.explain(e.last).map((v, i) => ({ f: F[i], v, name: SENSORS[F[i]][0], mod: SENSORS[F[i]][3] })).sort((a, b) => a.v - b.v));
    return cause.get(k);
  }
  /* Assignment rule: the module of the top sensor picks the specialist. A
     specialist who already has two open jobs passes the next one to inspection. */
  function assign(e, orders) {
    const load = (id) => orders.filter((o) => o.engineer === id && o.status !== "closed").length;
    const t = TEAM.find((p) => p.mods.includes(causes(e)[0].mod)), spare = TEAM.find((p) => p.spare);
    return load(t.id) >= 2 && load(spare.id) < load(t.id) ? spare.id : t.id;
  }
  const newId = (n = 0) => `W-${(Date.now() + n).toString(36).toUpperCase()}`;
  const make = (e, orders, extra = {}) => ({ id: newId(orders.length), engine: e.id, cycle: e.cycle, rul: Math.round(e.rul), low: Math.round(e.low), high: Math.round(e.high), level: e.level, status: "open", created: new Date().toISOString(), checks: [], finding: "", note: "", engineer: assign(e, orders), ...extra });
  const FLAG = "aeromind-sample";
  const flag = (v) => { try { return v === undefined ? localStorage.getItem(FLAG) : localStorage.setItem(FLAG, v); } catch { return v === undefined ? null : undefined; } };
  /* First visit only: example orders so the board shows who works on what. */
  async function seed(force) {
    const now = await db.all();
    if (!force && (flag() || now.length)) { flag("1"); return now; }
    const taken = new Set(now.map((o) => o.engine)), out = now.slice();
    const pick = engines.filter((e) => e.level === "alert" && !taken.has(e.id)).sort((a, b) => a.rul - b.rul).slice(0, 9);
    const state = [["closed", 5, "وجدت تآكلًا أو اتساخًا"], ["review", 5, "لم أجد مشكلة ظاهرة"], ["open", 3], ["open", 2], ["open", 4], ["open", 1], ["open", 0], ["open", 0], ["open", 0]];
    for (let i = 0; i < pick.length; i++) {
      const [status, n, finding = ""] = state[i];
      const o = make(pick[i], out, { status, checks: [...Array(n).keys()], finding, sample: true, created: new Date(Date.now() - (pick.length - i) * 2700e3).toISOString() });
      out.push(o); await db.put(o);
    }
    flag("1"); return out;
  }
  const lane = (o) => (o.status === "closed" ? "closed" : o.status === "review" ? "review" : o.checks.length ? "doing" : "todo");
  const LANE = { todo: "بانتظار البدء", doing: "قيد الفحص", review: "بانتظار الاعتماد", closed: "مغلق" };
  const person = (id) => TEAM.find((p) => p.id === id);
  /* Top view of a twin-engine aircraft. */
  function jet(a, big) {
    const pod = (e, x, side) => `<rect class="e ${e.level}" x="${x}" y="44" width="11" height="24" rx="5"/>${big ? `<text x="${x + 5.5}" y="${84}" text-anchor="middle" font-size="7.500" font-weight="600" fill="currentColor">${e.id}</text>` : ""}`;
    return `<svg class="jet" viewBox="0 0 140 ${big ? 134 : 130}" role="img" aria-label="طائرة ${a.name}"><path class="body" d="M70 4c5 0 8 9 8 20v22l56 34v9L78 74v32l17 13v7l-25-7-25 7v-7l17-13V74L6 89v-9l56-34V24c0-11 3-20 8-20z"/>${pod(a.e[0], 38)}${pod(a.e[1], 91)}</svg>`;
  }
  window.OPS = { STEPS, MODULE, TEAM, LANE, engines, aircraft, byId, planeOf: (id) => aircraft[Math.ceil(id / 2) - 1], causes, assign, make, seed, flag, lane, person, jet };
})();
