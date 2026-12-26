/* AeroMind inference engine.
   Evaluates the trained scikit-learn gradient-boosting trees (data/model.js)
   directly in the browser, plus exact path-dependent TreeSHAP explanations. */
(function () {
  "use strict";
  const M = window.AEROMIND_MODEL;
  const clip = (v, a, b) => Math.min(b, Math.max(a, v));

  // scikit-learn compares float32 inputs with float64 thresholds.
  const goLeft = (tree, node, x) => Math.fround(x[tree.f[node]]) <= tree.t[node];

  function raw(x) {
    let sum = 0;
    for (const tree of M.trees) {
      let n = 0;
      while (tree.l[n] !== -1) n = goLeft(tree, n, x) ? tree.l[n] : tree.r[n];
      sum += tree.v[n];
    }
    return M.init + M.lr * sum;
  }

  const levelOf = (rul) => (rul <= M.alert ? "alert" : rul <= M.watch ? "watch" : "normal");

  function predict(x) {
    const rul = clip(raw(x), 0, M.cap);
    const band = M.bands.find((b) => rul > b.lo && rul <= b.hi);
    return {
      rul,
      low: clip(rul + band.q_low, 0, M.cap),
      high: clip(rul + band.q_high, 0, M.cap),
      level: levelOf(rul),
    };
  }

  /* ---- TreeSHAP (Lundberg et al.), path-dependent variant ---- */
  function extend(path, z, o, d) {
    const p = path.map((e) => ({ ...e }));
    const l = p.length;
    p.push({ d, z, o, w: l === 0 ? 1 : 0 });
    for (let i = l - 1; i >= 0; i--) {
      p[i + 1].w += (o * p[i].w * (i + 1)) / (l + 1);
      p[i].w = (z * p[i].w * (l - i)) / (l + 1);
    }
    return p;
  }
  function unwind(path, i) {
    const p = path.map((e) => ({ ...e }));
    const l = p.length - 1;
    const { o, z } = p[i];
    let next = p[l].w;
    for (let j = l - 1; j >= 0; j--) {
      if (o !== 0) {
        const keep = p[j].w;
        p[j].w = (next * (l + 1)) / ((j + 1) * o);
        next = keep - (p[j].w * z * (l - j)) / (l + 1);
      } else p[j].w = (p[j].w * (l + 1)) / (z * (l - j));
    }
    for (let j = i; j < l; j++) { p[j].d = p[j + 1].d; p[j].z = p[j + 1].z; p[j].o = p[j + 1].o; }
    p.pop();
    return p;
  }
  function walk(tree, x, phi, node, path, z, o, d) {
    let p = extend(path, z, o, d);
    if (tree.l[node] === -1) {
      for (let i = 1; i < p.length; i++) {
        const w = unwind(p, i).reduce((s, e) => s + e.w, 0);
        phi[p[i].d] += w * (p[i].o - p[i].z) * tree.v[node];
      }
      return;
    }
    const f = tree.f[node], left = goLeft(tree, node, x);
    const hot = left ? tree.l[node] : tree.r[node], cold = left ? tree.r[node] : tree.l[node];
    let iz = 1, io = 1;
    const k = p.findIndex((e, i) => i > 0 && e.d === f);
    if (k > 0) { iz = p[k].z; io = p[k].o; p = unwind(p, k); }
    walk(tree, x, phi, hot, p, (iz * tree.c[hot]) / tree.c[node], io, f);
    walk(tree, x, phi, cold, p, (iz * tree.c[cold]) / tree.c[node], 0, f);
  }
  function explain(x) {
    const phi = new Array(M.features.length).fill(0);
    for (const tree of M.trees) walk(tree, x, phi, 0, [], 1, 1, -1);
    return phi.map((v) => v * M.lr);
  }

  /* Compare this file with the Python reference (data/parity.js). */
  function parity(ref) {
    let dp = 0, ds = 0;
    ref.x.forEach((x, i) => {
      dp = Math.max(dp, Math.abs(raw(x) - ref.pred[i]));
      explain(x).forEach((v, j) => { ds = Math.max(ds, Math.abs(v - ref.shap[i][j])); });
    });
    return { rows: ref.x.length, prediction: dp, shap: ds };
  }

  window.AeroMind = { model: M, predict, explain, parity, levelOf, raw };
})();
