// 지도 자료(장면, 지명, 유적, 문학을 한 점에 모음)와 확대, 이동이 되는 지형도.
window.GEO = (() => {
  const A = YUSA.arts, N = new Map(PLACES.map(p => [p.h, p])), pts = [], near = (at, d) => pts.find(p => Math.abs(p.at[0] - at[0]) < d && Math.abs(p.at[1] - at[1]) < d);
  const add = (at, d = 1e-5) => { let p = near(at, d); if (!p) pts.push(p = { at, names: [], site: [], lit: [], scene: [] }); return p; };
  for (const p of PLACES) if (p.la) { p.pt = add([p.la, p.lo]); p.pt.names.push(p); }
  const site = SITES.map(([n, at, t, a]) => { const s = { n, at, t, a, pt: add(at, 6e-4) }; s.pt.site.push(s); return s; });
  const lit = LIT.map(([n, kind, a, at, t]) => { const l = { n, kind, a, t, pt: add(at, 6e-4) }; l.pt.lit.push(l); return l; });
  const inText = ts => ts.flatMap(t => t[0] === "w" ? inText(t[1]) : t[0] === "l" ? [N.get(t[2] || t[1])] : []);
  const scene = A.flatMap((a, i) => a.c.map((c, j) => {
    const names = [...new Set(c.p.flatMap(inText))], s = { i, j, n: c.t === a.h ? a.k : c.t, names, pts: [...new Set(names.map(p => p.pt).filter(Boolean))] };
    if (!s.pts.length) { const q = YUSA.places[a.pl]; const own = site.filter(x => x.a.includes(a.k)).map(x => x.pt); if (q && a.pl !== "tang") { s.base = true; const d = p => Math.hypot(p.at[0] - q.la, p.at[1] - q.lo); s.pts = [own.length ? own.sort((x, y) => d(x) - d(y))[0] : add([+q.la, +q.lo], 3e-3)]; s.pts[0].m ??= q.n; } }
    s.pts.forEach(p => p.scene.push(s)); return s;
  }));
  const idx = new Map(A.map((a, i) => [a.k, i]));
  return { add, pts, scene, name: PLACES, site, lit, N, art: k => idx.get(k), of: i => ({ site: site.filter(s => s.a.includes(A[i].k)), lit: lit.filter(l => l.a === A[i].k), now: NOW[A[i].k], pts: [...new Set(scene.filter(s => s.i === i).flatMap(s => s.pts))] }) };
})();
window.Atlas = (cv, onpick, pad = () => [0, 0, 0]) => { // pad: 지도를 가리는 [오른쪽, 아래, 위] 너비
  const g = cv.getContext("2d"), X = lo => (lo + 180) / 360, Y = la => (1 - Math.asinh(Math.tan(la * Math.PI / 180)) / Math.PI) / 2;
  const S = PixelMap.sheets; let c = [X(127.6), Y(37.4)], s = 60000, to = null, list = [], label = () => "", sel = new Set, num = false, live = true, dirty = true, boxes = [], hov = null;
  const size = () => [cv.clientWidth || 1, cv.clientHeight || 1], fitS = () => Math.max(...size().map((v, i) => v / (i ? .042 : .038))) * .45;
  const limit = () => { s = Math.max(fitS() * .8, Math.min(6e6, s)); c = [Math.max(X(118), Math.min(X(134), c[0])), Math.max(Y(43.5), Math.min(Y(33), c[1]))]; };
  const soft = m => m.soft ??= (() => { const k = Object.assign(document.createElement("canvas"), { width: m.c.naturalWidth, height: m.c.naturalHeight }), q = k.getContext("2d"), f = .07; q.drawImage(m.c, 0, 0); q.globalCompositeOperation = "destination-in"; for (const v of [0, 1]) { const l = v ? q.createLinearGradient(0, 0, 0, k.height) : q.createLinearGradient(0, 0, k.width, 0); l.addColorStop(0, "transparent"); l.addColorStop(f, "#000"); l.addColorStop(1 - f, "#000"); l.addColorStop(1, "transparent"); q.fillStyle = l; q.fillRect(0, 0, k.width, k.height); } return k; })();
  const at = p => { const [w, h] = size(); return [(X(p.at[1]) - c[0]) * s + w / 2, (Y(p.at[0]) - c[1]) * s + h / 2]; };
  function draw(t) {
    if (!live || !cv.isConnected) return; requestAnimationFrame(draw);
    if (to) { const k = Math.min(1, (t - (to.t0 ??= t)) / 900), e = k * k * (3 - 2 * k); s = Math.exp(Math.log(to.s0) + (Math.log(to.s) - Math.log(to.s0)) * e); c = to.c0.map((v, i) => v + (to.c[i] - v) * e); if (k === 1) to = null; dirty = true; }
    const dp = devicePixelRatio, [w, h] = size(); if (cv.width !== Math.round(w * dp) || cv.height !== Math.round(h * dp)) { cv.width = Math.round(w * dp); cv.height = Math.round(h * dp); dirty = true; }
    if (!dirty) return; dirty = false; g.setTransform(dp, 0, 0, dp, 0, 0); g.fillStyle = "#1c4866"; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = "high";
    S.forEach((m, i) => { const a = i < 2 ? 1 : Math.min(1, (s / m.n - .28) / .2); if (a <= 0) return; const im = m.load(() => dirty = true); if (!im) return; const r = s / m.n, x = (m.x0 / m.n - c[0]) * s + w / 2, y = (m.y0 / m.n - c[1]) * s + h / 2, W = im.naturalWidth * r, H = im.naturalHeight * r; if (x > w || y > h || x + W < 0 || y + H < 0) return; g.globalAlpha = a; g.drawImage(i ? soft(m) : im, x, y, W, H); g.globalAlpha = 1; });
    const on = list.map(p => [p, ...at(p)]).filter(([, x, y]) => x > -60 && y > -30 && x < w + 60 && y < h + 30).sort((a, b) => sel.has(b[0]) - sel.has(a[0])), big = s > 5e5; boxes = []; const used = [];
    const order = [...sel]; if (num && order.length > 1) { g.beginPath(); order.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...at(p))); g.setLineDash([2, 8]); g.lineCap = "round"; g.lineWidth = 3; g.strokeStyle = "rgba(255,250,235,.85)"; g.stroke(); g.setLineDash([]);
      order.slice(1).forEach((p, i) => { const a = at(order[i]), b = at(p), d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 44) return; g.save(); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -7); g.lineTo(-6, 7); g.fillStyle = "#fffaf0"; g.fill(); g.restore(); }); } // 화살표는 이야기의 차례
    for (const [p, x, y] of [...on].reverse()) { const z = sel.has(p), r = z ? 8 : Math.min(9, (big ? 5 : 3.5) + Math.sqrt(p.w || 1) * .5); g.beginPath(); g.arc(x, y, r + 1.8, 0, 7); g.fillStyle = "#fffaf0"; g.fill(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = z ? "#a93b2a" : p.site.length ? "#1d5570" : "#8a5a2b"; g.fill(); }
    for (const [p, x, y] of on) {
      const z = sel.has(p), n = label(p); g.font = `600 ${z ? 17 : 15}px "Serif KR"`; const bw = g.measureText(n).width + 14, bh = z ? 28 : 24, hit = b => used.some(u => b[0] < u[0] + u[2] && u[0] < b[0] + bw && b[1] < u[1] + u[3] && u[1] < b[1] + bh);
      const b = [[x + 13, y - bh / 2], [x - 13 - bw, y - bh / 2], [x - bw / 2, y - bh - 13], [x - bw / 2, y + 13]].find(b => !hit(b)); if (!b || !n) { boxes.push([p, x, y]); continue; }
      used.push([b[0] - 3, b[1] - 3, bw + 6, bh + 6], [x - 6, y - 6, 12, 12]); boxes.push([p, x, y, ...b, bw, bh]); g.beginPath(); g.roundRect(...b, bw, bh, 4); g.fillStyle = z ? "#fffaf0" : "rgba(251,247,236,.86)"; g.fill(); if (z || p === hov) { g.lineWidth = 2; g.strokeStyle = "#a93b2a"; g.stroke(); } g.fillStyle = "#23282a"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(n, b[0] + 7, b[1] + bh / 2 + 1);
    }
  }
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const spot = e => { const [x, y] = pos(e), l = boxes.find(b => b[5] && x > b[3] && x < b[3] + b[5] && y > b[4] && y < b[4] + b[6]); if (l) return l[0]; return boxes.map(b => [Math.hypot(b[1] - x, b[2] - y), b[0]]).filter(b => b[0] < 20).sort((a, b) => a[0] - b[0])[0]?.[1]; };
  const zoom = (k, x, y) => { const [w, h] = size(), o = s; to = null; s *= k; limit(); c[0] += (x - w / 2) * (1 / o - 1 / s); c[1] += (y - h / 2) * (1 / o - 1 / s); limit(); dirty = true; };
  const P = new Map; let moved = 0, gap = 0;
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, pos(e)); if (P.size === 1) moved = 0; gap = 0; };
  cv.onpointermove = e => {
    if (!P.has(e.pointerId)) { const h = spot(e); if (h !== hov) { hov = h; cv.style.cursor = h ? "pointer" : "grab"; dirty = true; } return; }
    const a = P.get(e.pointerId), b = pos(e); P.set(e.pointerId, b); moved += Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (P.size > 1) { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) zoom(d / gap, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); gap = d; moved += 9; }
    else if (moved > 5) { to = null; c = [c[0] - (b[0] - a[0]) / s, c[1] - (b[1] - a[1]) / s]; limit(); dirty = true; }
  };
  cv.onpointerup = e => { const n = P.size; P.delete(e.pointerId); gap = 0; if (n === 1 && moved <= 5) { const p = spot(e); if (p) onpick(p); } }; cv.onpointercancel = e => { P.delete(e.pointerId); gap = 0; };
  cv.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .006), ...pos(e)); }, { passive: false });
  const me = {
    show(l, f) { list = l; label = f; dirty = true; }, select(p, n = false) { sel = new Set(p); num = n; dirty = true; }, zoom: k => zoom(k, ...size().map(v => v / 2)), stop() { live = false; },
    box(lo0, lo1, la1, la0) { const [w, h] = size(), [r, d, u] = pad(), a = X(lo0), b = X(lo1), p = Y(la1), q = Y(la0), z = Math.max(fitS() * .8, Math.min(1.1e6, (w - r - 200) / Math.max(1e-7, b - a), (h - d - u - 90) / Math.max(1e-7, q - p))); to = { s0: s, c0: [...c], s: z, c: [(a + b) / 2 + r / 2 / z, (p + q) / 2 + (d - u) / 2 / z] }; if (matchMedia("(prefers-reduced-motion: reduce)").matches) to.t0 = -1e9; },
    fit(ps) { const o = ps.map(p => p.at[1]), a = ps.map(p => p.at[0]); if (ps.length) me.box(Math.min(...o), Math.max(...o), Math.max(...a), Math.min(...a)); }, where: p => at(p), // where: 시험용
  };
  new ResizeObserver(() => dirty = true).observe(cv); document.fonts.ready.then(() => dirty = true); requestAnimationFrame(draw); return me;
};
// 한자에 커서를 올리거나 손가락을 대면 훈과 음을 띄운다.
(() => {
  const tip = Object.assign(document.createElement("div"), { className: "tip", popover: "manual" }); document.body.append(tip); let key = "", last, node;
  const han = c => /\p{Script=Han}/u.test(c), range = (n, i) => { let a = i; if (a && /[\uDC00-\uDFFF]/.test(n.data[a])) a--; const c = String.fromCodePoint(n.data.codePointAt(a) || 0); if (!han(c)) return; const r = document.createRange(); r.setStart(n, a); r.setEnd(n, a + c.length); return [r, c]; };
  const inside = (r, x, y) => [...r.getClientRects()].some(b => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom);
  function find(x, y) {
    const q = document.caretPositionFromPoint?.(x, y), z = q ? [q.offsetNode, q.offset] : (r => r && [r.startContainer, r.startOffset])(document.caretRangeFromPoint?.(x, y));
    if (z?.[0].nodeType === 3) for (const i of [z[1], z[1] - 1]) if (i >= 0 && i < z[0].data.length) { const r = range(z[0], i); if (r && inside(r[0], x, y)) return r; }
    for (const n of document.elementFromPoint(x, y)?.childNodes || []) if (n.nodeType === 3 && n.data.length < 80) for (let i = 0; i < n.data.length; i++) { const r = range(n, i); if (r && inside(r[0], x, y)) return r; } // 선택이 막힌 단추 글자
  }
  const hide = () => { if (key) { key = ""; tip.hidePopover(); CSS.highlights?.delete("hj"); } };
  const show = e => {
    const r = find(e.clientX, e.clientY); if (!r) return hide(); const b = r[0].getBoundingClientRect(), k = r[1] + b.left + "," + b.top; if (k === key) return; key = k; node = r[0].startContainer;
    const v = HANJA[r[1]], [m, s] = Array.isArray(v) ? v : [v]; tip.replaceChildren(...[["b", r[1]], ["span", m || "훈음 자료 없음"], s && ["small", `${s}의 이체자`]].filter(Boolean).map(([t, x]) => Object.assign(document.createElement(t), { textContent: x })));
    if (tip.matches(":popover-open")) tip.hidePopover(); tip.showPopover(); if (window.Highlight) CSS.highlights.set("hj", new Highlight(r[0]));
    const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2)) + "px"; tip.style.top = (b.top - h - 8 < 8 ? b.bottom + 8 : b.top - h - 8) + "px";
  };
  addEventListener("pointermove", e => { if (e.pointerType === "touch") return; last = e; requestAnimationFrame(() => { if (last === e) show(e); }); }, true);
  addEventListener("pointerdown", e => e.pointerType === "touch" ? show(e) : 0, true); addEventListener("click", () => setTimeout(() => node?.isConnected === false && hide())); addEventListener("scroll", hide, true); document.documentElement.addEventListener("pointerleave", hide);
})();
