// Small, dependency-free simulations. Put <div class="sim" data-sim="NAME"></div> in any page.
// Each sim builds its own canvas + controls. Add new sims to the SIMS object.

const bn = (x, d = 2) =>
  Number(x).toFixed(d).replace(/[0-9]/g, (c) => "০১২৩৪৫৬৭৮৯"[c]);

function slider(parent, label, min, max, step, value, unit) {
  const lab = document.createElement("label");
  lab.textContent = label;
  const inp = document.createElement("input");
  Object.assign(inp, { type: "range", min, max, step, value });
  const out = document.createElement("span");
  const upd = () => (out.textContent = bn(inp.value, 0) + " " + unit);
  inp.addEventListener("input", upd);
  upd();
  parent.append(lab, inp, out);
  return inp;
}

function arrow(ctx, x1, y, x2, color, text) {
  if (Math.abs(x2 - x1) < 2) return;
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
  const d = Math.sign(x2 - x1);
  ctx.beginPath(); ctx.moveTo(x2 + d * 12, y); ctx.lineTo(x2, y - 9); ctx.lineTo(x2, y + 9); ctx.fill();
  if (text) { ctx.font = "bold 18px sans-serif"; ctx.fillText(text, (x1 + x2) / 2 - 10, y - 14); }
}

const SIMS = {
  // ---------- F = ma : push a van ----------
  "force-mass"(box) {
    const W = 800, H = 260;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const ctl = document.createElement("div"); ctl.className = "controls";
    const fIn = slider(ctl, "ধাক্কা (বল) F", 0, 300, 10, 100, "N");
    const mIn = slider(ctl, "ভ্যানের ভর m", 50, 500, 10, 100, "kg");
    const btns = document.createElement("div");
    const go = document.createElement("button"); go.textContent = "▶ চালাও";
    const rs = document.createElement("button"); rs.textContent = "↺ আবার";
    btns.append(go, rs);
    const ro = document.createElement("div"); ro.className = "readout";
    box.append(cv, ctl, btns, ro);
    const ctx = cv.getContext("2d");
    let x = 0, v = 0, t = 0, running = false, last = 0;
    const PX = 40; // pixels per metre

    function draw() {
      const F = +fIn.value, m = +mIn.value, a = F / m;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#777"; ctx.fillRect(0, 200, W, 4);           // road
      for (let i = 0; i < W; i += 80) { ctx.fillStyle = "#bbb"; ctx.fillRect((i - (x * PX) % 80 + 80) % W, 210, 30, 3); }
      const cx = 140;                                                // van stays, road moves
      const load = Math.round((m - 50) / 50);                       // sacks drawn = heavier
      ctx.fillStyle = "#3f51b5"; ctx.fillRect(cx, 140, 170, 45);    // van body
      for (let i = 0; i < load; i++) {                               // rice sacks
        ctx.fillStyle = "#c9a46b";
        ctx.fillRect(cx + 8 + (i % 5) * 32, 112 - Math.floor(i / 5) * 26, 28, 26);
      }
      ctx.fillStyle = "#222";
      ctx.beginPath(); ctx.arc(cx + 35, 190, 14, 0, 7); ctx.arc(cx + 135, 190, 14, 0, 7); ctx.fill();
      arrow(ctx, cx - 110, 160, cx - 110 + F * 0.33, "#e53935", "F");
      arrow(ctx, cx + 200, 70, cx + 200 + a * 60, "#2e7d32", "a");
      ro.innerHTML = `ত্বরণ a = F/m = ${bn(F, 0)}/${bn(m, 0)} = <b>${bn(a)} m/s²</b> &nbsp;|&nbsp; সময় ${bn(t, 1)} s &nbsp;|&nbsp; বেগ ${bn(v, 1)} m/s`;
    }
    function loop(ts) {
      if (!running) return;
      const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
      const a = +fIn.value / +mIn.value;
      v += a * dt; x += v * dt; t += dt;
      if (t > 8) running = false;
      draw();
      requestAnimationFrame(loop);
    }
    go.onclick = () => { if (!running) { running = true; last = 0; requestAnimationFrame(loop); } };
    rs.onclick = () => { running = false; x = v = t = 0; draw(); };
    fIn.addEventListener("input", draw); mIn.addEventListener("input", draw);
    draw();
  },

  // ---------- Catching a ball: same Δp, different Δt ----------
  "catch-impulse"(box) {
    const W = 800, H = 300;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const ctl = document.createElement("div"); ctl.className = "controls";
    const tIn = slider(ctl, "হাত থামাতে সময় Δt", 10, 300, 5, 20, "ms");
    const ro = document.createElement("div"); ro.className = "readout";
    box.append(cv, ctl, ro);
    const ctx = cv.getContext("2d");
    const m = 0.16, u = 30, dp = m * u; // cricket ball ~160 g at 30 m/s (108 km/h)
    function draw() {
      const dt = +tIn.value / 1000, F = dp / dt;
      ctx.clearRect(0, 0, W, H);
      const ox = 70, oy = 260, sx = 2.2, sy = 260 / 500; // 1 ms = 2.2px, 1 N = 0.52px (max 500 N shown)
      ctx.strokeStyle = "#333"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ox, 10); ctx.lineTo(ox, oy); ctx.lineTo(W - 10, oy); ctx.stroke();
      ctx.fillStyle = "#333"; ctx.font = "16px sans-serif";
      ctx.fillText("বল F (N)", 4, 20); ctx.fillText("সময় t (ms) →", W - 120, oy + 30);
      const hgt = Math.min(F, 500) * sy;
      ctx.fillStyle = "rgba(229,57,53,0.35)"; ctx.fillRect(ox, oy - hgt, dt * 1000 * sx, hgt);
      ctx.strokeStyle = "#e53935"; ctx.strokeRect(ox, oy - hgt, dt * 1000 * sx, hgt);
      ctx.fillStyle = "#b71c1c"; ctx.font = "bold 17px sans-serif";
      ctx.fillText("ক্ষেত্রফল = F × Δt = Δp (সবসময় একই!)", ox + 10, Math.max(30, oy - hgt - 10));
      if (F > 500) ctx.fillText("↑ গ্রাফের বাইরে — অনেক বড় বল!", ox + 10, 50);
      ro.innerHTML = `ভরবেগের পরিবর্তন Δp = ${bn(m)} × ${bn(u, 0)} = ${bn(dp, 1)} kg·m/s (স্থির) &nbsp;→&nbsp; হাতে গড় বল F = Δp/Δt = <b>${bn(F, 0)} N</b>`;
    }
    tIn.addEventListener("input", draw);
    draw();
  }
};

function initSims() {
  document.querySelectorAll(".sim[data-sim]").forEach((box) => {
    if (box.dataset.ready) return;
    const fn = SIMS[box.dataset.sim];
    if (fn) { box.dataset.ready = "1"; fn(box); }
  });
}
if (typeof document$ !== "undefined") document$.subscribe(initSims);
else window.addEventListener("load", initSims);
