/* Explainer player — reusable engine for animated topic explainers.
   A topic defines scenes: [{title, dur, cap:[[t0,t1,"caption"],...], draw(g, t, T)}]
   and calls Explainer.start({scenes, el}).
   ?film in the URL hides controls and exposes window.EX.seek(t) for video export. */
(function () {
  const W = 1280, H = 720;
  const FONT = "'Hind Siliguri', 'Noto Sans Bengali', sans-serif";
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = (x) => { x = clamp(x); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  const BN = "০১২৩৪৫৬৭৮৯";
  const bn = (x, d = 0) => Number(x).toFixed(d).replace(/[0-9]/g, (c) => BN[c]);

  function makeG(ctx) {
    const g = { ctx, W, H, clamp, ease, seg, lerp, bn };
    g.font = (size, weight = 600) => `${weight} ${size}px ${FONT}`;
    g.bg = (c = "#fdfbf6") => { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); };
    g.alpha = (a, fn) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= clamp(a); fn(); ctx.restore(); };
    g.width = (s, size = 32, weight = 600) => { ctx.font = g.font(size, weight); return ctx.measureText(s).width; };
    g.text = (s, x, y, o = {}) => {
      ctx.save();
      ctx.font = g.font(o.size || 32, o.weight || 600);
      ctx.fillStyle = o.color || "#222";
      ctx.textAlign = o.align || "left";
      ctx.textBaseline = o.base || "alphabetic";
      ctx.globalAlpha *= o.alpha == null ? 1 : clamp(o.alpha);
      ctx.fillText(s, x, y);
      ctx.restore();
    };
    // Equation: tokens are strings or {f:[num, den]} (fractions) or {box:true} handled by caller
    g.eqWidth = (tokens, size) => tokens.reduce((w, k) => {
      if (typeof k === "string") return w + g.width(k, size, 500);
      return w + Math.max(g.width(k.f[0], size * 0.8, 500), g.width(k.f[1], size * 0.8, 500)) + 12;
    }, 0);
    g.eq = (tokens, x, y, o = {}) => {
      const size = o.size || 44, color = o.color || "#222";
      let cx = o.align === "center" ? x - g.eqWidth(tokens, size) / 2 : x;
      const x0 = cx;
      for (const k of tokens) {
        if (typeof k === "string") {
          g.text(k, cx, y, { size, color, weight: 500, alpha: o.alpha });
          cx += g.width(k, size, 500);
        } else {
          const fs = size * 0.8, w = Math.max(g.width(k.f[0], fs, 500), g.width(k.f[1], fs, 500)) + 8;
          g.text(k.f[0], cx + 4 + w / 2, y - size * 0.42, { size: fs, color, weight: 500, align: "center", alpha: o.alpha });
          g.text(k.f[1], cx + 4 + w / 2, y + size * 0.48, { size: fs, color, weight: 500, align: "center", alpha: o.alpha });
          g.alpha(o.alpha == null ? 1 : o.alpha, () => {
            ctx.strokeStyle = color; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(cx + 4, y - size * 0.3); ctx.lineTo(cx + 4 + w, y - size * 0.3); ctx.stroke();
          });
          cx += w + 12;
        }
      }
      return { x0, x1: cx };
    };
    g.arrow = (x1, y1, x2, y2, color = "#e53935", w = 7, label, o = {}) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      if (len < 3) return;
      const ux = (x2 - x1) / len, uy = (y2 - y1) / len, hs = 8 + w * 1.6;
      ctx.save();
      ctx.globalAlpha *= o.alpha == null ? 1 : clamp(o.alpha);
      ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = w; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - ux * hs * 0.8, y2 - uy * hs * 0.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - ux * hs - uy * hs * 0.6, y2 - uy * hs + ux * hs * 0.6);
      ctx.lineTo(x2 - ux * hs + uy * hs * 0.6, y2 - uy * hs - ux * hs * 0.6);
      ctx.fill();
      ctx.restore();
      if (label) g.text(label, (x1 + x2) / 2 + (o.dx || 0), Math.min(y1, y2) - 14 + (o.dy || 0), { size: o.size || 26, color, align: "center", alpha: o.alpha });
    };
    g.line = (x1, y1, x2, y2, color = "#333", w = 3, dash) => {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
    };
    g.rect = (x, y, w, h, fill, stroke, lw = 2, r = 0) => {
      ctx.save(); ctx.beginPath();
      if (r) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
      ctx.restore();
    };
    g.circle = (x, y, r, fill, stroke, lw = 3) => {
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
      ctx.restore();
    };
    // Road with dashes that scroll by `offset` px (camera follows the vehicle)
    g.road = (y, offset = 0, x0 = 0, x1 = W) => {
      g.rect(x0, y, x1 - x0, 6, "#6b6b6b");
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y, x1 - x0, 40); ctx.clip();
      const sp = 90, o = ((offset % sp) + sp) % sp;
      for (let x = x0 - o; x < x1 + sp; x += sp) g.rect(x, y + 16, 44, 5, "#c7c7c7");
      ctx.restore();
    };
    // Cargo van (rickshaw-van): x = rear edge, yg = ground
    g.van = (x, yg, o = {}) => {
      const s = o.s || 1, sacks = o.sacks || 0;
      g.line(x + 192 * s, yg - 50 * s, x + 222 * s, yg - 96 * s, "#333", 5 * s);        // front fork
      g.line(x + 206 * s, yg - 96 * s, x + 238 * s, yg - 96 * s, "#333", 5 * s);        // handlebar
      g.rect(x, yg - 56 * s, 196 * s, 14 * s, o.color || "#8d5a2b", "#5d3a1a", 2);     // platform
      for (let i = 0; i < sacks; i++) {
        const col = i % 5, row = Math.floor(i / 5);
        g.rect(x + 6 * s + col * 37 * s, yg - 86 * s - row * 29 * s, 34 * s, 29 * s, "#d9b77e", "#8d6e3f", 2, 6 * s);
      }
      for (const wx of [x + 34 * s, x + 168 * s]) { g.circle(wx, yg - 18 * s, 18 * s, "#2b2b2b"); g.circle(wx, yg - 18 * s, 6 * s, "#999"); }
    };
    // Stick person pushing to the right; hand touches (hx, hy)
    g.pusher = (hx, yg, o = {}) => {
      const c = o.color || "#1565c0", s = o.s || 1;
      const hip = [hx - 62 * s, yg - 62 * s], sh = [hx - 34 * s, yg - 112 * s], hy = o.hy || yg - 70 * s;
      ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 7 * s; ctx.lineCap = "round"; ctx.lineJoin = "round";
      const step = o.step || 0;
      ctx.beginPath();
      ctx.moveTo(hx - 100 * s + step * 14, yg); ctx.lineTo(hip[0], hip[1]); ctx.lineTo(hx - 50 * s - step * 14, yg); // legs
      ctx.moveTo(hip[0], hip[1]); ctx.lineTo(sh[0], sh[1]);                                                         // body
      ctx.moveTo(sh[0], sh[1]); ctx.lineTo(hx, hy);                                                                 // arm
      ctx.stroke(); ctx.restore();
      g.circle(sh[0] + 12 * s, sh[1] - 22 * s, 16 * s, "#ffd7b0", c, 4 * s);
    };
    g.cycle = (x, yg, o = {}) => {
      const s = o.s || 1, c = o.color || "#2e7d32";
      for (const wx of [x, x + 110 * s]) g.circle(wx, yg - 30 * s, 30 * s, null, "#222", 5 * s);
      g.line(x, yg - 30 * s, x + 45 * s, yg - 70 * s, c, 6 * s); g.line(x + 45 * s, yg - 70 * s, x + 100 * s, yg - 70 * s, c, 6 * s);
      g.line(x + 100 * s, yg - 70 * s, x + 110 * s, yg - 30 * s, c, 6 * s); g.line(x + 55 * s, yg - 30 * s, x + 45 * s, yg - 70 * s, c, 6 * s);
      g.line(x + 55 * s, yg - 30 * s, x, yg - 30 * s, c, 6 * s);
      // rider
      g.line(x + 45 * s, yg - 76 * s, x + 70 * s, yg - 130 * s, "#6a1b9a", 7 * s);
      g.line(x + 70 * s, yg - 130 * s, x + 102 * s, yg - 84 * s, "#6a1b9a", 7 * s);
      g.line(x + 45 * s, yg - 76 * s, x + 58 * s, yg - 36 * s, "#6a1b9a", 7 * s);
      g.circle(x + 78 * s, yg - 150 * s, 15 * s, "#ffd7b0", "#6a1b9a", 4 * s);
    };
    g.rickshaw = (x, yg, o = {}) => {
      const s = o.s || 1;
      g.rect(x + 20 * s, yg - 100 * s, 110 * s, 52 * s, "#e53935", "#8e0000", 2, 8 * s);         // seat box
      ctx.save(); ctx.strokeStyle = "#1e88e5"; ctx.lineWidth = 8 * s; ctx.beginPath();
      ctx.arc(x + 75 * s, yg - 100 * s, 62 * s, Math.PI, Math.PI * 1.9); ctx.stroke(); ctx.restore(); // hood
      g.line(x + 130 * s, yg - 60 * s, x + 230 * s, yg - 60 * s, "#333", 6 * s);
      g.line(x + 230 * s, yg - 60 * s, x + 250 * s, yg - 110 * s, "#333", 6 * s);
      for (const wx of [x + 50 * s, x + 245 * s]) { g.circle(wx, yg - 22 * s, 22 * s, "#2b2b2b"); g.circle(wx, yg - 22 * s, 7 * s, "#aaa"); }
      g.line(x + 180 * s, yg - 64 * s, x + 200 * s, yg - 130 * s, "#2e7d32", 7 * s);                 // puller
      g.circle(x + 205 * s, yg - 148 * s, 15 * s, "#ffd7b0", "#2e7d32", 4 * s);
    };
    g.panel = (x, y, w, h, o = {}) => g.rect(x, y, w, h, o.fill || "rgba(255,255,255,0.92)", o.stroke || "#c9c3b5", 2, 12);
    g.meter = (x, y, label, val, unit, o = {}) => {
      g.panel(x, y, o.w || 230, 70);
      g.text(label, x + 14, y + 28, { size: 22, color: "#555" });
      g.text(`${val} ${unit}`, x + 14, y + 60, { size: 30, color: o.color || "#2e7d32", weight: 700 });
    };
    g.title = (s, x, y, o = {}) => g.text(s, x, y, Object.assign({ size: 46, weight: 700, color: "#1a237e" }, o));
    return g;
  }

  function wrap(g, s, maxW, size) {
    const words = s.split(" "), lines = []; let cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (g.width(t, size, 600) > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  // Scenes: {title, lines:[ "text" | {c:"caption", s:"speech", min:sec} ], draw(g, t, B)}
  // B[k] = start time (s) of narration line k inside the scene; B.end = scene length.
  // Timing comes from timing.json (real narration lengths) or is estimated from text.
  const LEAD = 0.6, GAP = 0.45, TAIL = 0.9;
  const capOf = (l) => (typeof l === "string" ? l : l.c);
  const speechOf = (l) => (typeof l === "string" ? l : (l.s || l.c));
  const estimate = (l) => Math.max(1.6, speechOf(l).length * 0.075);

  function layout(scenes, timing) {
    let acc = 0;
    scenes.forEach((sc, i) => {
      const B = []; let tt = LEAD;
      sc.lines.forEach((l, k) => {
        B.push(tt);
        const said = timing && timing.durs && timing.durs[i] ? timing.durs[i][k] : estimate(l);
        tt += Math.max(said + GAP, (typeof l === "object" && l.min) || 0);
      });
      B.end = tt + TAIL; sc.B = B; sc.dur = B.end; sc.start = acc; acc += sc.dur;
    });
    return acc;
  }

  async function start({ scenes, el }) {
    const film = new URLSearchParams(location.search).has("film");
    const wrapEl = document.querySelector(el);
    let timing = null;
    try { const r = await fetch("timing.json", { cache: "no-store" }); if (r.ok) timing = await r.json(); } catch (e) {}
    const total = layout(scenes, timing);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; cv.className = "ex-canvas";
    wrapEl.appendChild(cv);
    const ctx = cv.getContext("2d"), g = makeG(ctx);
    let audio = null, voice = "female";
    const voices = timing && timing.audio ? (typeof timing.audio === "string" ? { female: timing.audio } : timing.audio) : null;
    if (!film && voices) {
      try { voice = new URLSearchParams(location.search).get("voice") || localStorage.getItem("ex-voice") || "female"; } catch (e) {}
      if (!voices[voice]) voice = Object.keys(voices)[0];
      audio = new Audio(voices[voice]); audio.preload = "auto";
    }
    let t = 0, playing = false, rate = 1, last = 0;

    function render(time) {
      t = clamp(time, 0, total);
      let i = scenes.findIndex((s) => t < s.start + s.dur); if (i < 0) i = scenes.length - 1;
      const sc = scenes[i], lt = t - sc.start, B = sc.B;
      ctx.save(); g.bg(); sc.draw(g, lt, B); ctx.restore();
      g.rect(18, 16, g.width(`${bn(i + 1)}. ${sc.title}`, 24, 700) + 28, 42, "#1a237e", null, 0, 21);
      g.text(`${bn(i + 1)}. ${sc.title}`, 32, 45, { size: 24, weight: 700, color: "#fff" });
      let k = -1; for (let q = 0; q < B.length; q++) if (lt >= B[q]) k = q;
      if (k >= 0) {
        const lines = wrap(g, capOf(sc.lines[k]), 1150, 30);
        const endK = k + 1 < B.length ? B[k + 1] : B.end;
        const a = Math.min(seg(lt, B[k], B[k] + 0.25), 1 - seg(lt, endK - 0.2, endK));
        const bh = 20 + lines.length * 42;
        g.alpha(a, () => {
          g.rect(40, H - bh - 12, W - 80, bh, "rgba(20,20,30,0.82)", null, 0, 14);
          lines.forEach((ln, q) => g.text(ln, W / 2, H - bh - 12 + 44 + q * 42, { size: 30, color: "#fff", align: "center" }));
        });
      }
      const f = Math.max(1 - seg(lt, 0, 0.35), seg(lt, sc.dur - 0.35, sc.dur));
      if (f > 0 && !(i === 0 && lt < 0.35)) g.alpha(f * 0.9, () => g.rect(0, 0, W, H, "#fdfbf6"));
      if (ui) ui.update(i);
    }

    let ui = null;
    if (!film) ui = buildUI();
    function loop(ts) {
      if (!playing) return;
      const dt = Math.min(0.1, (ts - (last || ts)) / 1000); last = ts;
      // the narration audio is the master clock when it is playing
      render(audio && !audio.paused && audio.readyState >= 2 ? audio.currentTime : t + dt * rate);
      if (t >= total) { playing = false; if (audio) audio.pause(); ui && ui.sync(); return; }
      requestAnimationFrame(loop);
    }
    function play() {
      if (t >= total) t = 0;
      playing = true; last = 0;
      if (audio) { audio.currentTime = t; audio.playbackRate = rate; audio.play().catch(() => {}); }
      requestAnimationFrame(loop); ui && ui.sync();
    }
    function pause() { playing = false; if (audio) audio.pause(); ui && ui.sync(); }
    function seekTo(x) { render(x); if (audio) audio.currentTime = t; }

    function buildUI() {
      const bar = document.createElement("div"); bar.className = "ex-bar";
      const pp = document.createElement("button"); pp.textContent = "▶";
      const rng = document.createElement("input"); Object.assign(rng, { type: "range", min: 0, max: total, step: 0.1, value: 0 });
      const tm = document.createElement("span"); tm.className = "ex-time";
      const sp = document.createElement("select");
      [0.75, 1, 1.25, 1.5].forEach((r) => { const o = document.createElement("option"); o.value = r; o.textContent = r + "×"; if (r === 1) o.selected = true; sp.appendChild(o); });
      const fs = document.createElement("button"); fs.textContent = "⛶"; fs.title = "Fullscreen";
      bar.append(pp, rng, tm, sp);
      if (voices && Object.keys(voices).length > 1) {
        const vs = document.createElement("select"); vs.title = "কণ্ঠ";
        const names = { female: "👩 নারী কণ্ঠ", male: "👨 পুরুষ কণ্ঠ" };
        Object.keys(voices).forEach((v) => { const o = document.createElement("option"); o.value = v; o.textContent = names[v] || v; if (v === voice) o.selected = true; vs.appendChild(o); });
        vs.onchange = () => {
          voice = vs.value; try { localStorage.setItem("ex-voice", voice); } catch (e) {}
          const was = playing; audio.pause(); audio.src = voices[voice]; audio.currentTime = t; audio.playbackRate = rate;
          if (was) audio.play().catch(() => {});
        };
        bar.append(vs);
      }
      bar.append(fs);
      const ch = document.createElement("div"); ch.className = "ex-chapters";
      const btns = scenes.map((s, i) => { const b = document.createElement("button"); b.textContent = `${bn(i + 1)}. ${s.title}`; b.onclick = () => { seekTo(s.start + 0.01); play(); }; ch.appendChild(b); return b; });
      wrapEl.append(bar, ch);
      pp.onclick = () => (playing ? pause() : play());
      rng.oninput = () => seekTo(+rng.value);
      sp.onchange = () => { rate = +sp.value; if (audio) audio.playbackRate = rate; };
      fs.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : wrapEl.requestFullscreen());
      cv.onclick = () => (playing ? pause() : play());
      document.addEventListener("keydown", (e) => { if (e.code === "Space") { e.preventDefault(); playing ? pause() : play(); } });
      const mmss = (x) => `${bn(Math.floor(x / 60))}:${bn(Math.floor(x % 60)).padStart(2, "০")}`;
      let cur = -1;
      return {
        update(i) { rng.value = t; tm.textContent = `${mmss(t)} / ${mmss(total)}`; if (i !== cur) { btns.forEach((b, k) => b.classList.toggle("on", k === i)); cur = i; } },
        sync() { pp.textContent = playing ? "❚❚" : "▶"; }
      };
    }

    await document.fonts.ready;
    await Promise.all([600, 700, 500].map((w) => document.fonts.load(g.font(32, w), "অআ")));
    render(0);
    window.EX = { seek: render, total, ready: true, canvas: cv, scenes, speech: scenes.map((s) => s.lines.map(speechOf)) };
  }

  window.Explainer = { start };
})();
