const $ = (id) => document.getElementById(id);
const MODEL = MDP.model(), GAMMA = 0.9, BEST = { High: "Work", Low: "Recharge" };
const signed = (n) => (n < 0 ? "−" : "+") + Math.abs(n);
const num = (n, d = 2) => n.toFixed(d).replace("-", "−");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const press = (btns, on) => btns.forEach((b) => b.setAttribute("aria-pressed", b === on));

/* ---------- play a shift ---------- */
const LAST_STEP = 60;
let game, auto = null;
const odds = (s, a) => MODEL[s][a].map(([n, p, r]) =>
  `${Math.round(p * 100)}% ${n === "Empty" ? "runs flat" : n === s ? "stays " + n.toLowerCase() : "goes " + n.toLowerCase()}, ${signed(r)}`);

function drawGame() {
  const over = game.s === "Empty" || game.step >= LAST_STEP;
  $("gState").textContent = game.s;
  $("gStep").textContent = game.step;
  $("gScore").textContent = num(game.score);
  $("robot").setAttribute("class", game.s);
  $("robot").setAttribute("aria-label", `Tin robot, battery ${game.s.toLowerCase()}`);
  for (const [b, o, a] of [["bWork", "oWork", "Work"], ["bCharge", "oCharge", "Recharge"]]) {
    $(b).disabled = over || !!auto;
    $(o).replaceChildren(...(over ? ["Shift over"] : odds(game.s, a)).flatMap((t, i) => i ? [document.createElement("br"), t] : [t]));
  }
  $("bAuto").disabled = over;
  $("bAuto").textContent = auto ? "Pause" : "Let the best policy play";
  $("tape").replaceChildren(...game.tape.slice(-8).map(([a, r, n]) => {
    const li = document.createElement("li");
    li.className = n === "Empty" ? "flat" : a; li.textContent = signed(r); li.title = `${a}, now ${n}`;
    return li;
  }));
  return over;
}
function step(a) {
  const from = game.s, [n, , r] = MDP.sample(from, a);
  game.score += GAMMA ** game.step * r; game.step++; game.s = n; game.tape.push([a, r, n]);
  const verb = a === "Work" ? "Worked" : "Recharged";
  let msg = `${verb} for ${signed(r)}. Battery ${n === from ? "still" : "now"} ${n.toLowerCase()}.`;
  if (n === "Empty") msg = `Ran flat on step ${game.step}. ${from === "Low" ? "Working on a low battery is a 70% risk." : ""}`;
  else if (game.step >= LAST_STEP) msg = `Shift over after ${LAST_STEP} steps. Anything later would barely count.`;
  $("gMsg").textContent = msg;
  if (drawGame()) stopAuto();
  const cls = a === "Work" ? "doWork" : "doCharge";
  $("robot").classList.add(cls);
  setTimeout(() => $("robot").classList.remove(cls), 540);
}
function stopAuto() { clearInterval(auto); auto = null; drawGame(); }
function newGame() { clearInterval(auto); auto = null; game = { s: "High", step: 0, score: 0, tape: [] }; $("gMsg").textContent = "Pick an action to start."; drawGame(); }
$("bWork").onclick = () => step("Work");
$("bCharge").onclick = () => step("Recharge");
$("bNew").onclick = newGame;
$("bAuto").onclick = () => {
  if (auto) return stopAuto();
  auto = setInterval(() => step(BEST[game.s]), 750);
  step(BEST[game.s]);
};
newGame();

/* ---------- model diagram and table ---------- */
for (const s in MODEL) for (const a in MODEL[s]) MODEL[s][a].forEach(([n, p, r], i, all) => {
  const total = i ? "" : num(all.reduce((t, o) => t + o[1], 0), 1);
  $("modelTable").tBodies[0].insertAdjacentHTML("beforeend",
    `<tr class="${a}"><td>${s}</td><td>${a}</td><td>${n}</td><td class="n">${p.toFixed(1)}</td><td class="n">${signed(r)}</td><td class="n">${total}</td></tr>`);
});
const X = { High: 100, Low: 320, Empty: 540 }, Y = 165, R = 48;
function drawDiagram(a) {
  const col = a === "Work" ? "#E0A019" : "#3D5AA8";
  let h = `<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${col}"/></marker></defs>`;
  for (const s in MODEL) for (const [n, p, r] of MODEL[s][a]) {
    const w = 2 + p * 6, lab = `${p.toFixed(1)}, ${signed(r)}`, x = X[s];
    if (n === s) h += `<path d="M${x - 24} ${Y - 45}C${x - 58} ${Y - 125} ${x + 58} ${Y - 125} ${x + 26} ${Y - 53}" fill="none" stroke="${col}" stroke-width="${w}" marker-end="url(#ah)"/><text x="${x}" y="${Y - 122}" text-anchor="middle" font-size="20" style="font-weight:700">${lab}</text>`;
    else { const d = Math.sign(X[n] - x);
      h += `<path d="M${x + d * R} ${Y}H${X[n] - d * (R + 10)}" stroke="${col}" stroke-width="${w}" marker-end="url(#ah)"/><text x="${(x + X[n]) / 2}" y="${Y - 16}" text-anchor="middle" font-size="20" style="font-weight:700">${lab}</text>`; }
  }
  for (const [s, c] of [["High", "#008C72"], ["Low", "#D1541B"], ["Empty", "#1D2B4F"]])
    h += `<circle cx="${X[s]}" cy="${Y}" r="${R}" fill="${c}"/><text x="${X[s]}" y="${Y + 7}" text-anchor="middle" font-size="21" style="fill:#fff;font-weight:900">${s}</text>`;
  $("diagram").innerHTML = h;
  document.querySelectorAll("#modelTable tbody tr").forEach((t) => t.classList.toggle("on", t.classList.contains(a)));
}
const segA = [...document.querySelectorAll("[data-a]")];
segA.forEach((b) => (b.onclick = () => { press(segA, b); drawDiagram(b.dataset.a); }));
drawDiagram("Work");

/* ---------- value iteration ---------- */
const SOL = { 0.9: MDP.solve(0.9), 0.5: MDP.solve(0.5) };
let g = "0.9", playing = null;
const cx = (k) => 50 + k * 7.5, cy = (v) => 320 - (v + 2) * 10.7;
function drawChart() {
  const sol = SOL[g]; let h = "";
  for (const v of [0, 5, 10, 15, 20, 25]) h += `<path d="M50 ${cy(v)}H800" stroke="${v ? "#DFE7EA" : "#8E9BB0"}"/><text x="40" y="${cy(v) + 5}" text-anchor="end" font-size="15">${v}</text>`;
  for (let k = 0; k <= 100; k += 20) h += `<text x="${cx(k)}" y="342" text-anchor="middle" font-size="15">${k}</text>`;
  h += `<text class="xl" x="425" y="359" text-anchor="middle" font-size="15">Iteration</text><text x="50" y="16" font-size="15">State value</text>`;
  for (const [s, c] of [["High", "#008C72"], ["Low", "#D1541B"]]) {
    h += `<path d="${sol.history.map((v, k) => (k ? "L" : "M") + cx(k) + " " + cy(v[s]).toFixed(1)).join("")}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`;
    const e = sol.iterations; h += `<text x="${cx(e) + 12}" y="${cy(sol.values[s]) + 5}" font-size="17" style="font-weight:700">${s} ${num(sol.values[s])}</text>`;
  }
  $("chart").innerHTML = h + `<g id="cur"></g>`;
  $("k").max = sol.iterations;
  $("iterTable").tBodies[0].innerHTML = sol.history.map((v, k) => `<tr><td class="n">${k}</td><td class="n">${num(v.High, 4)}</td><td class="n">${num(v.Low, 4)}</td><td class="n">${k ? num(sol.changes[k], 6) : "none"}</td></tr>`).join("");
}
function setK(k) {
  const sol = SOL[g], v = sol.history[k];
  $("k").value = k; $("kOut").textContent = `${k} of ${sol.iterations}`;
  $("rH").textContent = num(v.High, 4); $("rL").textContent = num(v.Low, 4); $("rD").textContent = k ? num(sol.changes[k], 6) : "none yet";
  $("cur").innerHTML = `<path d="M${cx(k)} 26V320" stroke="#1D2B4F" stroke-dasharray="4 4"/>` + [["High", "#008C72"], ["Low", "#D1541B"]].map(([s, c]) => `<circle cx="${cx(k)}" cy="${cy(v[s])}" r="6" fill="${c}" stroke="#FCFDFB" stroke-width="2"/>`).join("");
}
function stopPlay() { clearInterval(playing); playing = null; $("bPlay").textContent = "Play"; }
$("k").oninput = (e) => { stopPlay(); setK(+e.target.value); };
$("chart").onpointermove = (e) => {
  const b = $("chart").getBoundingClientRect(), k = Math.round(((e.clientX - b.left) / b.width * 900 - 50) / 7.5);
  stopPlay(); setK(Math.max(0, Math.min(SOL[g].iterations, k)));
};
$("bPlay").onclick = () => {
  if (playing) return stopPlay();
  const end = SOL[g].iterations; let k = +$("k").value; if (k >= end) k = 0;
  if (reduced) return setK(end);
  $("bPlay").textContent = "Pause"; setK(k);
  playing = setInterval(() => { setK(++k); if (k >= end) stopPlay(); }, g === "0.9" ? 60 : 220);
};
const segG = [...document.querySelectorAll("[data-g]")];
segG.forEach((b) => (b.onclick = () => { stopPlay(); press(segG, b); g = b.dataset.g; drawChart(); setK(SOL[g].iterations); }));
drawChart(); setK(SOL[g].iterations);

/* ---------- results and simulation ---------- */
$("resTable").tBodies[0].innerHTML = ["0.9", "0.5"].map((x) => { const s = SOL[x];
  return `<tr><td>γ = ${x}</td><td class="n">${num(s.values.High, 4)}</td><td class="n">${num(s.values.Low, 4)}</td><td class="n">${s.iterations}</td><td>${s.policy.High}</td><td>${s.policy.Low}</td></tr>`; }).join("");
$("bSim").onclick = () => {
  const run = (pol) => { let sum = 0;
    for (let i = 0; i < 2000; i++) for (let s = "High", d = 1, k = 0; k < 150 && s !== "Empty"; k++, d *= GAMMA) { const [n, , r] = MDP.sample(s, pol[s]); sum += d * r; s = n; }
    return sum / 2000; };
  $("s1").textContent = num(run(BEST)); $("s2").textContent = num(run({ High: "Work", Low: "Work" }));
};

/* ---------- policy map ---------- */
const mx = (i) => 62 + i * 31, my = (p) => 14 + -p * 28;
const low = (i, p) => MDP.solve(i / 20, p, 3000).policy.Low;
{
  let h = "";
  for (let p = 0; p >= -10; p--) {
    h += `<text x="52" y="${my(p) + 18}" text-anchor="end" font-size="15">${num(p, 0)}</text>`;
    for (let i = 0; i < 20; i++) h += `<rect class="c" data-i="${i}" data-p="${p}" x="${mx(i)}" y="${my(p)}" width="29" height="26" rx="4" fill="${low(i, p) === "Work" ? "#E0A019" : "#3D5AA8"}"/>`;
  }
  for (let i = 0; i < 20; i += 2) h += `<text x="${mx(i) + 14}" y="342" text-anchor="middle" font-size="15">${(i / 20).toFixed(1)}</text>`;
  h += `<text x="370" y="368" text-anchor="middle" font-size="16">Discount γ (higher is more patient)</text>`;
  for (const i of [10, 18]) h += `<circle cx="${mx(i) + 14.5}" cy="${my(-10) + 13}" r="6" fill="#fff" pointer-events="none"/>`;
  $("pmap").innerHTML = h + `<rect id="pick" width="33" height="30" rx="6" fill="none" stroke="#1D2B4F" stroke-width="4" pointer-events="none"/>`;
}
function drawPick() {
  const i = Math.round($("mg").value * 20), p = +$("mp").value, a = low(i, p);
  $("gO").textContent = (i / 20).toFixed(2); $("pO").textContent = num(p, 0);
  $("pick").setAttribute("x", mx(i) - 2); $("pick").setAttribute("y", my(p) - 2);
  const given = p === -10 && (i === 10 || i === 18);
  $("mapMsg").textContent = `On a low battery the robot should ${a === "Work" ? "keep working" : "recharge"}. ` +
    (given ? "This is one of the two assignment settings, marked with white dots." : a === "Work" ? "The quick 4 points outweigh a future it hardly values." : "Getting back to High is worth more than the risk.");
}
$("mg").oninput = $("mp").oninput = drawPick;
$("pmap").onclick = (e) => { const d = e.target.dataset; if (d.i === undefined) return; $("mg").value = d.i / 20; $("mp").value = d.p; drawPick(); };
drawPick();
