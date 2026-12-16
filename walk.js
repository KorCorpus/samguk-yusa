// 비스듬히 내려다본 땅을 길손이 여덟 방향으로 걷는다. 방향키와 WASD로 걷고, Shift로 달리고, 누른 곳까지는 스스로 길을 찾아간다.
// yard: {img, w, h, land: 걸을 수 있는 다각형(ground.js), path: 길의 중심선, wide: 중심선의 폭, at: {구절 번호: path의 꼭짓점 번호}, front: [[바닥 y, clip-path]…], zoom: 배율, low: 읽을 때 길손의 높이(0~1)} 좌표는 원본 그림의 픽셀이다.
window.Walk = (host, yard) => {
  const { w, h, wide = 7, zoom = 1.4, low = .44, path } = yard, SIZE = 56, C = 2, GW = Math.ceil(w / C), GH = Math.ceil(h / C), WALK = 48, RUN = 88, el = document.createElement("div");
  el.className = "yard"; el.innerHTML = `<div class="ground"><img alt="" src="${yard.img}"><i class="goal" hidden></i><i class="tap" hidden></i><b class="me"></b>${(yard.front || []).map(f => `<img class="front" alt="" src="${yard.img}" style="clip-path:${f[1]}">`).join("")}</div>`; host.append(el);
  const land = el.firstChild, me = land.querySelector(".me"), ring = land.querySelector(".goal"), tap = land.querySelector(".tap"), fronts = land.querySelectorAll(".front"), keys = new Set();
  // 땅을 2픽셀 격자에 칠해 둔다
  const g = Object.assign(document.createElement("canvas"), { width: GW, height: GH }).getContext("2d", { willReadFrequently: true }), k = w / 576 / C; g.lineJoin = g.lineCap = "round"; g.lineWidth = wide * 2 / C;
  (yard.land || []).forEach(a => { g.beginPath(); a.forEach(p => g.lineTo(p[0] * k, p[1] * k)); g.fill(); }); g.beginPath(); path.forEach(p => g.lineTo(p[0] / C, p[1] / C)); g.stroke();
  const D = g.getImageData(0, 0, GW, GH).data, open = (x, y) => { x = x / C | 0; y = y / C | 0; return x >= 0 && y >= 0 && x < GW && y < GH && D[(y * GW + x) * 4 + 3] > 127; };
  const clear = (a, b, r = 0) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / C); for (let i = 1; i <= n; i++) for (const [x, y] of r ? [[r, 0], [-r, 0], [0, r], [0, -r]] : [[0, 0]]) if (!open(a[0] + (b[0] - a[0]) * i / n + x, a[1] + (b[1] - a[1]) * i / n + y)) return false; return true; };
  const route = (x, y) => { // 지금 자리에서 닿는 땅 가운데 (x, y)에 가장 가까운 곳까지의 길
    const from = new Int32Array(GW * GH).fill(-1), s = (p[1] / C | 0) * GW + (p[0] / C | 0), q = [s]; from[s] = s; let best = s, m = 1e9;
    for (let i = 0; i < q.length; i++) { const c = q[i], cx = c % GW, cy = c / GW | 0, d = Math.hypot(cx * C + 1 - x, cy * C + 1 - y); if (d < m) { m = d; best = c; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = c + b * GW + a; if (from[n] === -1 && (!a || !b || open((cx + a) * C + 1, cy * C + 1) && open(cx * C + 1, (cy + b) * C + 1)) && open((cx + a) * C + 1, (cy + b) * C + 1)) { from[n] = c; q.push(n); } } }
    const r = []; for (let c = best; c !== s; c = from[c]) r.push([c % GW * C + 1, (c / GW | 0) * C + 1]); return r.reverse();
  };
  let p = [...path[0]], v = [0, 0], face = 4 /* 동작표의 줄: 남, 남동, 동, 북동, 북, 북서, 서, 남서 */, goal = null, way = [], done, step = 0, beat = 0, cam, raf, t0 = 0, reading = false, held = null, heldAt = 0, home = false, led = false;
  const KEY = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
  const down = e => { if (reading || !goal || !KEY[e.code] || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); keys.add(e.code); way = []; tap.hidden = true; }, up = e => keys.delete(e.code), blur = () => { keys.clear(); held = null; };
  let run = false; const shift = e => run = e.shiftKey; for (const t of ["keydown", "keyup"]) addEventListener(t, shift);
  addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", blur);
  const spot = e => { const r = land.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * h]; };
  const aim = q => { way = route(...q); const l = way.at(-1); tap.hidden = !l; if (l) { tap.style.left = l[0] / w * 100 + "%"; tap.style.top = l[1] / h * 100 + "%"; } };
  el.onpointerdown = e => { if (reading || !goal) return; el.setPointerCapture(e.pointerId); held = [e.clientX, e.clientY]; heldAt = t0; aim(spot(e)); };
  el.onpointermove = e => { if (held) held = [e.clientX, e.clientY]; }; el.onpointerup = el.onpointercancel = () => held = null;
  const frame = now => {
    raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - t0) / 1000 || 0); t0 = now; let d = [0, 0], top = run ? RUN : WALK; led = home;
    if (goal) {
      if (held && now - heldAt > 220) { heldAt = now; aim(spot({ clientX: held[0], clientY: held[1] })); } // 누른 채 움직이면 따라간다
      for (const c of keys) { d[0] += KEY[c][0]; d[1] += KEY[c][1]; }
      if (home) { d = [goal[0] - p[0], goal[1] - p[1]]; top = WALK; }
      else if (!d[0] && !d[1] && way.length) { led = true; // 찾은 길은 모두 땅이므로 벽을 다시 보지 않는다
        let i = 0; while (i < way.length - 1 && i < 60 && clear(p, way[i + 1], 2)) i++; way.splice(0, i); d = [way[0][0] - p[0], way[0][1] - p[1]]; if (Math.hypot(...d) < 2.5) { way.shift(); if (!way.length) { d = [0, 0]; tap.hidden = true; } }
      }
    }
    const l = Math.hypot(...d); if (l) d = [d[0] / l, d[1] / l * .86]; // 비스듬히 본 땅이라 세로로는 조금 덜 나아간다
    const q = led ? 1 : 1 - Math.exp(-(l ? 11 : 16) * dt); v = [v[0] + (d[0] * top - v[0]) * q, v[1] + (d[1] * top - v[1]) * q];
    const was = p, sp = Math.hypot(...v) * dt, a0 = Math.atan2(v[1], v[0]);
    if (goal && sp > .02) for (const t of led ? [0] : [0, .4, -.4, .8, -.8, 1.1, -1.1]) { const c = [p[0] + Math.cos(a0 + t) * sp * Math.cos(t), p[1] + Math.sin(a0 + t) * sp * Math.cos(t)]; if (led || open(...c)) { p = c; break; } } // 막히면 가장자리를 따라 비켜 간다
    const mv = [p[0] - was[0], p[1] - was[1]], far = Math.hypot(...mv), moving = far > 9 * dt && goal;
    if (l) { const t = Math.atan2(-d[1] / .86, d[0]) / (Math.PI / 4), e = Math.abs(((t - (face - 2) + 12) % 8) - 4); if (e > .62) face = (Math.round(t) + 10) % 8; } // 가려는 쪽을 본다. 경계에서 방향이 떨리지 않게 한다
    if (moving) {
      step += far * .2; const b = Math.floor((step % 6) / 3); if (b !== beat) { beat = b; window.SND?.foot?.(); puff(); }
    } else step = 0;
    if (goal) { const m = Math.hypot(goal[0] - p[0], goal[1] - p[1]); if (home ? m < 1.5 || !moving && sp < .02 : m < 11 && clear(p, goal)) { if (!home) { home = true; way = []; held = null; tap.hidden = true; } else { const f = done; stopAt(goal); f?.(); } } }
    draw(dt, moving);
  };
  const puff = () => { const i = document.createElement("i"); i.className = "puff"; i.style.left = p[0] / w * 100 + "%"; i.style.top = p[1] / h * 100 + "%"; me.before(i); i.onanimationend = () => i.remove(); };
  const draw = (dt, moving) => {
    const W = el.clientWidth, H = el.clientHeight, z = Math.max(W * zoom / w, H * Math.min(zoom, 1.3) / h), side = !reading ? .5 : W > 1000 ? .36 : .22;
    const t = goal || p, look = [p[0] + (t[0] - p[0]) * .4, p[1] + (t[1] - p[1]) * .4]; // 목적지가 함께 보이게 조금 앞을 본다
    const edge = reading && host.parentElement.querySelector(".bar")?.getBoundingClientRect().top || H; // 그림은 종이의 윗변까지 채운다
    const cx = Math.max(W - w * z, Math.min(0, W * side - look[0] * z)), cy = Math.max(edge - h * z, Math.min(0, H * (reading ? low : .64) - look[1] * z, H * .72 - p[1] * z));
    const q = cam ? 1 - Math.exp(-4 * dt) : 1; cam = cam ? [cam[0] + (cx - cam[0]) * q, cam[1] + (cy - cam[1]) * q] : [cx, cy];
    land.style.cssText = `width:${w * z}px;height:${h * z}px;transform:translate(${cam[0]}px,${cam[1]}px);--z:${z}px`;
    const u = SIZE * z; me.style.cssText = `width:${u}px;height:${u}px;transform:translate(${p[0] * z - u * .49}px,${p[1] * z - u * .83}px);background-position:${-(moving ? 1 + (step | 0) % 6 : 0) * u}px ${-face * u}px;background-size:${u * 7}px ${u * 8}px`;
    fronts.forEach((f, i) => f.hidden = p[1] > yard.front[i][0]);
  };
  const stopAt = q => { p = [...q]; v = [0, 0]; goal = null; done = null; way = []; held = null; home = false; keys.clear(); ring.hidden = tap.hidden = true; reading = true; };
  raf = requestAnimationFrame(frame);
  return {
    el, where: () => p, open, place: j => stopAt(path[yard.at[j]]),
    walk: (j, f) => { goal = path[yard.at[j]]; done = f; reading = home = false; ring.style.left = goal[0] / w * 100 + "%"; ring.style.top = goal[1] / h * 100 + "%"; ring.hidden = false; },
    stop: () => { cancelAnimationFrame(raf); for (const t of ["keydown", "keyup"]) removeEventListener(t, shift); removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", blur); el.remove(); },
  };
};
