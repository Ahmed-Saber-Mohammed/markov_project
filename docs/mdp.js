// Same model and algorithm as robot_battery_mdp.py, for the browser and for Node tests.
(function (root) {
  const TOL = 1e-4, MAX = 200;
  // The penalty for running flat can be varied for the what-if map; the assignment uses -10.
  const model = (flat = -10) => ({
    High: { Work: [["High", 0.6, 4], ["Low", 0.4, 4]], Recharge: [["High", 1, -1]] },
    Low: { Work: [["Low", 0.3, 4], ["Empty", 0.7, flat]], Recharge: [["High", 0.8, -1], ["Low", 0.2, -1]] },
  });
  const q = (m, s, a, V, g) => m[s][a].reduce((t, [n, p, r]) => t + p * (r + g * V[n]), 0);
  const best = (m, s, V, g) => (q(m, s, "Work", V, g) >= q(m, s, "Recharge", V, g) ? "Work" : "Recharge");
  function solve(g, flat = -10, max = MAX) {
    const m = model(flat), history = [{ High: 0, Low: 0, Empty: 0 }], changes = [null];
    while (history.length <= max) {
      const V = history[history.length - 1], N = { Empty: 0 };
      for (const s of ["High", "Low"]) N[s] = Math.max(q(m, s, "Work", V, g), q(m, s, "Recharge", V, g));
      const d = Math.max(Math.abs(N.High - V.High), Math.abs(N.Low - V.Low));
      history.push(N); changes.push(d);
      if (d < TOL) break;
    }
    const V = history[history.length - 1];
    return { values: V, history, changes, iterations: history.length - 1,
      policy: { High: best(m, "High", V, g), Low: best(m, "Low", V, g) } };
  }
  function sample(s, a, rnd = Math.random) {
    const outs = model()[s][a]; let u = rnd();
    for (const o of outs) { if ((u -= o[1]) < 0) return o; }
    return outs[outs.length - 1];
  }
  const api = { model, q, solve, sample };
  if (typeof module !== "undefined") module.exports = api; else root.MDP = api;
})(this);
