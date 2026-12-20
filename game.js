const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], EP = window.EPISODES, LS = window.LESSONS;
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const LEVEL = { 하: "번역을 중심으로 읽기", 중: "원문과 번역을 함께 읽기", 상: "원문을 먼저 읽고 판본 대조하기" };
let save = { level: "하", done: [], notes: {} };
try { save = { ...save, ...JSON.parse(localStorage.getItem("yusa-game") || "{}") }; } catch { }
const keep = () => { try { localStorage.setItem("yusa-game", JSON.stringify(save)); } catch { } };
const nextEp = () => { const i = EP.findIndex((_, i) => !save.done.includes(i)); return i < 0 ? EP.length - 1 : i; };

/* ---------- 원문 ---------- */
const plain = ts => ts.map(t => t[0] === "w" ? plain(t[1]) : t[0] === "g" ? "" : t[1]).join("");
const html = (ts, on = []) => ts.map(t => t[0] === "g" ? "" : t[0] === "w" ? `<small>${html(t[1], on)}</small>` : t[0] === "l" ? `<a role="button" tabindex="0" data-pl="${esc(t[2] || t[1])}"${on.includes(t[2] || t[1]) ? ' class="on"' : ""}>${esc(t[1])}</a>` : esc(t[1])).join("");
let here = () => home(); // 지도에서 돌아갈 화면
function variant(a) { // “○○본에는 X로 되어 있다” 형식의 교감주
  for (const c of a.c) for (const p of c.p) for (let i = 1; i < p.length; i++) {
    const m = p[i][0] === "g" && p[i - 1][0] === "t" && p[i][1].match(/^([^.]*본)에는 (\S)(?:로|으로) 되어 있다/), pre = m && [...plain(p.slice(0, i))], x = pre && pre.at(-1);
    if (m && /[㐀-鿿]/.test(x) && x !== m[2]) return { x, y: m[2], src: m[1], pre: pre.slice(-12, -1).join(""), post: [...plain(p.slice(i + 1))].slice(0, 10).join(""), note: p[i][1] };
  }
}
const A = window.YUSA.arts, P = window.YUSA.places, EPA = EP.map(e => A.findIndex(a => a.id === e.id));
const related = i => { // 같은 인명이 나오는 조목
  const m = new Map; for (const [n, l] of Object.entries(window.YUSA.links.p)) if (l.includes(i)) for (const j of l) if (j !== i) m.set(j, [...(m.get(j) || []), n]);
  return [...m].sort((x, y) => y[1].length - x[1].length).slice(0, 6);
};
function source(i, j, on) {
  const a = A[i], d = $("dialog"), r = related(i), p = P[a.pl];
  d.innerHTML = `<header><h2>${esc(a.k)} ${esc(a.h)}</h2><form method="dialog"><button class="btn sub">닫기</button></form></header><div class="txt" tabindex="0"><p class="src">${[a.v, a.e, p && `${p.n}(${p.m})`].filter(Boolean).map(esc).join(" | ")}</p>${a.c.map((c, n) => `<h3 data-c="${n}">${esc(c.t === a.h ? "본문" : c.t)}</h3>${c.p.map(p => `<p>${html(p, n === j ? on : [])}</p>`).join("")}`).join("")}${r.length ? `<h3>같은 인물이 나오는 조목</h3><div class="rel">${r.map(([j, n]) => `<button data-j="${j}">${esc(A[j].k)}<small>${esc(n.slice(0, 3).join(", "))}</small></button>`).join("")}</div>` : ""}<p class="src">출처: 국사편찬위원회 한국사데이터베이스 <a href="http://db.history.go.kr/id/${a.id}" target="_blank" rel="noopener">${a.id}</a></p></div>`;
  d.onclick = e => { const b = e.target.closest("[data-j]"); if (b) return source(+b.dataset.j); const l = e.target.closest("[data-pl]"); if (l) { d.close(); atlas({ name: GEO.N.get(l.dataset.pl) }); } };
  d.onkeydown = e => { if (e.key === "Enter" && e.target.dataset.pl) e.target.click(); }; if (!d.open) d.showModal(); $(".txt", d).scrollTop = j ? $(`[data-c="${j}"]`, d).offsetTop - $(".txt", d).offsetTop - 10 : 0;
}
/* ---------- 삼국유사 지도: 책의 흐름(story.js)을 따라 이야기가 이어진다 ---------- */
const ACT = i => ACTS.findLastIndex(a => a[2] <= i), inAct = k => A.map((a, i) => i).filter(i => ACT(i) === k);
const chap = i => { const k = EPA.indexOf(i); return k >= 0 ? `<button class="btn" data-ep="${k}">걸으며 읽기</button>` : ""; };
const photo = n => { const p = PHOTO[n], s = GEO.site.find(s => s.n === n), r = REF[n] || {}; return `${p ? `<figure><img alt="${n}의 오늘 모습" src="${p[0]}" loading="lazy"><figcaption>사진: <a href="${esc(p[3])}" target="_blank" rel="noopener">${esc(p[1] || "위키미디어 공용")}</a>, ${esc(p[2])}</figcaption></figure>` : ""}<p class="refs">${[r.e && ["한국민족문화대백과", "https://encykorea.aks.ac.kr/Article/" + r.e], r.k && ["위키백과", r.k], ["구글 지도", `https://www.google.com/maps/search/?api=1&query=${s.at}`]].filter(Boolean).map(([t, u]) => `<a class="btn sub" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`).join("")}</p>`; };
function today(n) { const d = $("dialog"), s = GEO.site.find(s => s.n === n); d.onclick = null; d.innerHTML = `<header><h2>${n}</h2><form method="dialog"><button class="btn sub">닫기</button></form></header><div class="txt" tabindex="0">${photo(n)}<p>${lines(s.t)}</p></div>`; if (!d.open) d.showModal(); }
function atlas(go) {
  mode = "lib"; cv.hidden = true; const back = here; let act = 0, art = -1;
  const near = i => { const q = P[A[i].pl], d = s => q && s.pt ? Math.hypot(s.pt.at[0] - q.la, s.pt.at[1] - q.lo) : 9; return [...GEO.of(i).site].sort((a, b) => d(a) - d(b)); }; // 이야기의 대표 장소에 가까운 유적부터
  const spot = A.map((a, i) => { const q = P[a.pl], own = near(i)[0]?.pt; return (own && (!q || Math.hypot(own.at[0] - q.la, own.at[1] - q.lo) < .05) ? own : null) || (q && a.pl !== "tang" ? GEO.pts.find(p => Math.hypot(p.at[0] - q.la, p.at[1] - q.lo) < 3e-3) || GEO.add([+q.la, +q.lo], 3e-3) : null); });
  const parts = [...new Set(ACTS.map(a => a[0]))];
  ui(`<div class="atlas"><canvas aria-label="삼국유사 지도"></canvas><header><button class="btn sub" data-b>이전 화면</button><input type="search" aria-label="이야기와 지명 검색" placeholder="이야기, 지명 검색"></header><div class="zoom"><button data-z="1.6" aria-label="확대">+</button><button data-z=".625" aria-label="축소">−</button></div><aside hidden tabindex="-1"></aside><footer><div class="tales"></div><nav aria-label="책의 흐름">${parts.map(p => `<div style="flex-grow:${ACTS.filter(a => a[0] === p).length}"><span>${p}</span><p>${ACTS.map((a, k) => a[0] === p ? `<button data-act="${k}">${a[1]}</button>` : "").join("")}</p></div>`).join("")}</nav></footer></div>`);
  const side = $(".atlas aside"), tales = $(".tales"), foot = $(".atlas footer"), name = p => { const l = inAct(act).filter(i => spot[i] === p); return l.includes(art) ? STORY[art][0] : l.length > 1 ? P[A[l[0]].pl]?.n || p.names[0]?.r : l.length ? STORY[l[0]][0] : p.names[0]?.r || p.site[0]?.n || p.m || ""; };
  const M = Atlas($(".atlas canvas"), p => { const l = inAct(act).filter(i => spot[i] === p); l.length === 1 ? story(l[0]) : l.length ? shelf(name(p), l) : place(p); }, () => [side.hidden || innerWidth < 1000 ? 0 : side.offsetWidth, foot.offsetHeight + (side.hidden || innerWidth >= 1000 ? 0 : side.offsetHeight), 70]); window.__atlas = M; clean = M.stop;
  const item = i => `<button class="it" data-art="${i}"><b>${STORY[i][0]}</b><small>${STORY[i][1]}</small></button>`;
  const open1 = h => { side.innerHTML = `<button class="btn sub" data-c>닫기</button>${h}`; side.hidden = false; side.scrollTop = 0; };
  const mark = () => { $$("[data-act]").forEach(b => b.ariaPressed = String(+b.dataset.act === act)); $$(".tales [data-art]").forEach(b => b.ariaPressed = String(+b.dataset.art === art)); const b = $(".tales [aria-pressed=true]"); b ? tales.scrollTo({ left: b.offsetLeft - tales.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" }) : tales.scrollLeft = 0; $("[aria-pressed=true][data-act]").scrollIntoView({ block: "nearest", inline: "center" }); };
  function flow(k) { // 한 마디: 이야기가 일어난 곳을 책의 순서대로 잇는다
    act = k; art = -1; side.hidden = true; const ps = inAct(k).map(i => spot[i]).filter(Boolean), road = ps.filter((p, i) => p !== ps[i - 1]); GEO.pts.forEach(p => p.w = 1);
    tales.innerHTML = inAct(k).map(i => `<button data-art="${i}">${STORY[i][0]}</button>`).join(""); M.show([...new Set(ps)], name); M.select(road, true); M.fit(ps); mark();
  }
  function story(i) {
    if (ACT(i) !== act) flow(ACT(i)); art = i; const a = A[i], r = GEO.of(i), ns = [...new Set(GEO.scene.filter(s => s.i === i).flatMap(s => s.names))], ps = ns.map(p => p.pt).filter(Boolean), s = near(i)[0];
    open1(`<h2>${STORY[i][0]}</h2><p class="ko">${lines(STORY[i][1])}</p>${s ? photo(s.n) : ""}${ns.length ? `<h3>이야기에 나오는 곳</h3><div class="chips">${ns.map(p => `<button data-pl="${p.h}"><b class="hj">${p.h}</b> ${p.r}</button>`).join("")}</div>` : ""}${r.lit.length ? `<h3>문학</h3>${r.lit.map(l => `<p class="ko"><b>${l.n}</b> ${lines(l.t)}</p>`).join("")}` : ""}${r.now ? `<h3>오늘의 문화</h3><p class="ko">${lines(r.now)}</p>` : ""}<div class="row">${chap(i)}<button class="btn sub" data-src="${i}">원문</button></div><div class="turn"><button class="btn sub" data-art="${i - 1}"${i ? "" : " disabled"}>앞 이야기</button><button class="btn sub" data-art="${i + 1}"${i < A.length - 1 ? "" : " disabled"}>다음 이야기</button></div>`);
    const on = spot[i] ? [spot[i]] : [], all = [...new Set([...on, ...ps])]; M.show([...new Set([...all, ...inAct(act).map(i => spot[i]).filter(Boolean)])], p => all.includes(p) && p !== spot[i] ? p.names[0]?.r || "" : name(p)); M.select(all, false); M.fit(all); mark();
  }
  const shelf = (n, l) => { open1(`<h2>${n}</h2>${l.map(item).join("")}`); M.select([spot[l[0]]]); };
  function place(p, n = p.names[0]) { // 지명이나 유적에서 이야기로 되돌아간다
    const ns = n && !p ? [n] : p.names, l = [...new Set([...GEO.scene.filter(s => s.names.some(x => ns.includes(x))).map(s => s.i), ...(p ? p.site.flatMap(s => s.a.map(GEO.art)) : [])])].sort((a, b) => a - b), s = p?.site[0];
    open1(`<h2>${n ? `${n.r} <i class="hj">${n.h}</i>` : s?.n || p.m}</h2><p class="src">${n ? n.m || "위치 미상" : ""}${n?.c === "이설 있음" ? " | 위치에 여러 설이 있습니다." : ""}</p>${s ? `${photo(s.n)}<p class="ko">${lines(s.t)}</p>` : ""}<h3>이곳이 나오는 이야기</h3>${l.map(item).join("")}`); if (p) { M.show([...new Set([p, ...inAct(act).map(i => spot[i]).filter(Boolean)])], x => x === p && n ? n.r : name(x)); M.select([p]); M.fit([p]); }
    art = -1; mark();
  }
  $(".atlas input").oninput = e => {
    const q = e.target.value.trim(); if (!q) { side.hidden = true; return; }
    const l = A.map((a, i) => i).filter(i => [A[i].k, A[i].h, ...STORY[i]].join(" ").includes(q)), n = GEO.name.filter(p => [p.h, p.r, p.m].join(" ").includes(q));
    open1(`${l.length ? `<h3>이야기</h3>${l.map(item).join("")}` : ""}${n.length ? `<h3>지명</h3><div class="chips">${n.map(p => `<button data-pl="${p.h}"><b class="hj">${p.h}</b> ${p.r}</button>`).join("")}</div>` : ""}${l.length + n.length ? "" : "<p>찾은 항목이 없습니다.</p>"}`);
  };
  $("#ui").onclick = e => {
    const b = e.target.closest("button"), d = b?.dataset; if (!b) return;
    if ("b" in d) back(); else if ("c" in d) flow(act); else if (d.z) M.zoom(+d.z); else if (d.act) flow(+d.act); else if (d.art) story(+d.art); else if (d.src) source(+d.src, 0, []); else if (d.ep) lesson(+d.ep); else if (d.pl) { const n = GEO.N.get(d.pl); place(n.pt, n); }
  };
  flow(go?.art >= 0 ? ACT(go.art) : 0); if (go?.art >= 0) story(go.art); if (go?.name) place(go.name.pt, go.name);
}

/* ---------- 여정 지도 ---------- */
const cv = $("#map"), g = cv.getContext("2d"), { far, near, hash } = PixelMap, pic = f => Object.assign(new Image, { src: "그림/" + f }), monk = pic("10.webp"), icons = EP.map(e => pic(e.item[1]));
const N = EP.map(e => near.to(e.at)), F = EP.map(e => far.to(e.at));
const ROAD = N.slice(1).map((b, i) => { const a = N[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = (i % 2 ? -1 : 1) * Math.min(90, d * .22), c = [(a[0] + b[0]) / 2 - (b[1] - a[1]) / d * k, (a[1] + b[1]) / 2 + (b[0] - a[0]) / d * k], n = Math.ceil(d / 4); return Array.from({ length: n + 1 }, (_, j) => { const t = j / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; }); });
const puff = Object.assign(document.createElement("canvas"), { width: 420, height: 200 }); { const p = puff.getContext("2d"); for (let i = 0; i < 26; i++) { const x = 80 + hash(i, 1) * 260, y = 75 + hash(i, 2) * 50, r = 30 + hash(i, 3) * 40, q = p.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(255,255,255,.2)"); q.addColorStop(1, "rgba(255,255,255,0)"); p.fillStyle = q; p.beginPath(); p.arc(x, y, r, 0, 7); p.fill(); } }
let mode = "home", at = nextEp(), pos = [...N[at]], cam = [...pos], walk = null, hover = -1, view, whole = true, zk = 1; // whole: 여덟 장을 한눈에 보는 전체 지도
const FO = [0, 1].map(j => far.to([36, 128])[j] - near.to([36, 128])[j] / 4), BOX = [0, 1].flatMap(j => [Math.min(...N.map(p => p[j])), Math.max(...N.map(p => p[j]))]); // [x0, x1, y0, y1]
const line = (pts, w, col, dash = []) => { g.beginPath(); pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p)); g.lineWidth = w; g.strokeStyle = col; g.setLineDash(dash); g.lineCap = g.lineJoin = "round"; g.stroke(); g.setLineDash([]); };
const disc = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const dragon = Object.assign(new Image, { src: "그림/용.webp" }), OLD = "叙曰大抵古之聖人方其禮樂興邦仁義設敎則怪力亂神在所不語";
function dusk(t, W, H, Q) { // 첫 화면: 해 질 녘 빛, 바다에 비친 『삼국유사』 첫머리, 나라를 지키는 동해의 용(문무왕)
  const wide = W > H, l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, "rgba(34,24,58,.62)"); l.addColorStop(.5, "rgba(122,62,40,.34)"); l.addColorStop(1, "rgba(16,22,40,.62)"); g.fillStyle = l; g.fillRect(0, 0, W, H);
  const [sx, sy] = Q(far.to([38.6, 131.4])), o = g.createRadialGradient(sx, sy, 0, sx, sy, H * .62); o.addColorStop(0, "rgba(255,206,120,.5)"); o.addColorStop(1, "rgba(255,170,90,0)"); g.fillStyle = o; g.fillRect(0, 0, W, H);
  if (wide) { const f = Math.max(20, H / 30), n = 9, x0 = W - f * 1.6; g.font = `600 ${f}px "Serif KR"`; g.textAlign = "center"; g.textBaseline = "middle"; [...OLD].forEach((c, i) => { const k = i / n | 0; g.fillStyle = `rgba(255,232,176,${.34 + .2 * Math.sin(t / 1500 - i * .22)})`; g.fillText(c, x0 - k * f * 1.75, H * .06 + (i % n) * f * 1.32); }); }
  if (dragon.complete && dragon.naturalWidth) { const [x, y] = Q(far.to(wide ? [35.6, 130.75] : [38.2, 129.1])), dw = wide ? H * .5 : W * .46, dh = dw * dragon.naturalHeight / dragon.naturalWidth; g.drawImage(dragon, Math.min(x, W - dw * .98), y - dh * .55 + Math.sin(t / 2200) * 4, dw, dh); }
}
function frame(t) {
  requestAnimationFrame(frame); if (cv.hidden) return;
  const dp = devicePixelRatio, w = Math.round(cv.clientWidth * dp), h = Math.round(cv.clientHeight * dp); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  let home = mode === "home", m = home ? far : near, sc = home ? Math.max(h / 1230, w / 4000) : Math.max(h / 900, w / m.W), vw = w / sc, vh = h / sc;
  if (walk) { const k = Math.min(1, (t - (walk.t0 ??= t)) / walk.ms), r = walk.road; pos = r[Math.min(r.length - 1, Math.floor((k * k * (3 - 2 * k)) * (r.length - 1)))]; if (k === 1) { const f = walk.then; walk = null; f(); } }
  cam[0] += (pos[0] - cam[0]) * .08; cam[1] += (pos[1] - cam[1]) * .08; let ox, oy;
  if (home) { const c = far.to([38.2, 127.4]); ox = c[0] - vw * (w > h ? .68 : .5); oy = c[1] - vh * (w > h ? .5 : .42); } else { // zk: 가까운 지도(0)와 전체 지도(1) 사이. 전체 지도는 지명표와 교수님 말풍선 자리를 비워 둔다
    zk += ((whole ? 1 : 0) - zk) * .1; if (Math.abs(zk - whole) < .002) zk = +whole;
    const X = w / dp, Y = h / dp, nar = w < h, L = nar ? X * .3 : Math.min(480, X * .3), R = nar ? X * .4 : 260, T = nar ? 160 : 140, B = nar ? 300 : 140;
    if (zk) { sc += (Math.min(sc, (X - L - R) * dp / (BOX[1] - BOX[0]), (Y - T - B) * dp / (BOX[3] - BOX[2])) - sc) * zk; vw = w / sc; vh = h / sc; }
    ox = cam[0] - vw / 2; oy = cam[1] - vh * .52; ox += ((BOX[0] + BOX[1]) / 2 - (L + X - R) / 2 * dp / sc - ox) * zk; oy += ((BOX[2] + BOX[3]) / 2 - (T + Y - B) / 2 * dp / sc - oy) * zk; }
  if (!zk || home) { ox = Math.max(0, Math.min(m.W - vw, ox)); oy = Math.max(0, Math.min(m.H - vh, oy)); } view = { ox, oy, sc, dp };
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = "high"; g.fillStyle = "#1c4866"; g.fillRect(0, 0, w, h); if (!home && zk && far.c.complete) g.drawImage(far.c, ox / 4 + FO[0], oy / 4 + FO[1], vw / 4, vh / 4, 0, 0, w, h); /* 여정 지형도 밖은 전국 지형도로 채운다 */ if (m.c.complete) g.drawImage(m.c, ox, oy, vw, vh, 0, 0, w, h);
  const P2 = ([x, y]) => [(x - ox) * sc, (y - oy) * sc]; g.scale(dp, dp); const Q = p => P2(p).map(v => v / dp);
  if (home) { dusk(t, w / dp, h / dp, Q); line(F.map(Q), 2, "rgba(255,244,214,.75)", [1, 7]); F.forEach((p, i) => { const [x, y] = Q(p); disc(x, y, 7, "rgba(20,28,32,.35)"); disc(x, y, 4.5, "#fff6df"); disc(x, y, 3, save.done.includes(i) ? "#c9962f" : "#a93b2a"); }); }
  else {
    ROAD.forEach((r, i) => { const p = r.map(Q), on = save.done.includes(i); line(p, 6, "rgba(24,30,30,.28)"); line(p, 3, on ? "#ffe3a1" : "rgba(255,250,235,.65)", on ? [] : [2, 9]); });
    EP.forEach((e, i) => { const [x, y] = Q(N[i]), d = save.done.includes(i), cur = !d && i === nextEp(); if (cur) { const k = t / 1400 % 1; g.globalAlpha = 1 - k; disc(x, y, 15 + k * 24, "#f3d58b"); g.globalAlpha = 1; } disc(x, y + 2, 13, "rgba(15,22,26,.35)"); disc(x, y, 12, "#fffaf0"); disc(x, y, 8.5, d ? "#c9962f" : "#a93b2a"); g.textBaseline = "middle"; });
    const [mx, my] = Q(pos), b = walk ? Math.abs(Math.sin(t / 110)) * 4 : 0, ms = 1 - .45 * zk; g.fillStyle = "rgba(15,22,26,.35)"; g.beginPath(); g.ellipse(mx - 40 * ms, my + 8 * ms, 24 * ms, 7 * ms, 0, 0, 7); g.fill(); if (monk.complete) g.drawImage(monk, mx - 88 * ms, my - (108 + b) * ms, 90 * ms, 120 * ms);
    const low = { l: -1e9, r: -1e9 }; [...EP.keys()].sort((a, b) => N[a][1] - N[b][1]).forEach(i => { // 지명표. 전체 지도에서는 제목만 작게 달고, 겹치면 아래로 민다
      const e = EP[i], [x, y] = Q(N[i]), o = zk < .5, a = e.title, ft = `600 ${o ? 17 : 15}px "Serif KR"`; g.font = ft; const s = e.place, tw = Math.max(g.measureText(a).width, (g.font = '500 13px "Sans KR"', o ? g.measureText(s).width : 0)), bw = tw + 22, bh = o ? 50 : 28, bx = e.side === "r" ? x + 22 : x - 22 - bw - (at === i ? 62 * ms : 0), by = o ? y - bh / 2 : Math.max(y - bh / 2, low[e.side] + 4); low[e.side] = by + bh;
      g.fillStyle = "rgba(15,22,26,.25)"; g.beginPath(); g.roundRect(bx + 1, by + 2, bw, bh, 4); g.fill(); g.fillStyle = "#fbf7ec"; g.strokeStyle = i === hover ? "#a93b2a" : "rgba(90,70,40,.45)"; g.lineWidth = i === hover ? 2 : 1; g.beginPath(); g.roundRect(bx, by, bw, bh, 4); g.fill(); g.stroke();
      g.textAlign = "left"; g.fillStyle = "#23282a"; g.font = ft; g.fillText(a, bx + 11, by + (o ? 18 : 14)); if (o) { g.font = '500 13px "Sans KR"'; g.fillStyle = "#6d6147"; g.fillText(s, bx + 11, by + 37); } e.box = [bx, by, bw, bh];
    });
  }
  for (let i = 0; i < 7; i++) { const k = .7 + hash(i, 5), x = (hash(i, 3) * w / dp + t / 130 * k) % (w / dp + 440) - 420, y = hash(i, 8) * h / dp - 80; g.globalAlpha = home ? .5 : .32; g.drawImage(puff, x, y, 420 * k, 190 * k); } g.globalAlpha = 1;
}
const spot = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return EP.findIndex((p, i) => { const b = p.box, px = (N[i][0] - view.ox) * view.sc / view.dp, py = (N[i][1] - view.oy) * view.sc / view.dp; return Math.hypot(px - x, py - y) < 22 || b && x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3]; }); };
cv.onpointermove = e => { if (mode === "map") { hover = spot(e); cv.style.cursor = hover >= 0 ? "pointer" : "default"; } };
cv.onclick = e => { if (mode === "map" && !walk) { const i = spot(e); if (i >= 0) { whole = false; travel(i); } } };

/* ---------- 흐름 ---------- */
let clean = null;
const ui = h => { clean?.(); clean = null; $("#ui").innerHTML = h; const s = $("#ui [data-fx]"); if (s) FX(s.dataset.fx, s); };
const guide = (t, b = "") => `<aside class="guide"><img alt="" src="${GUIDE.img}"><div><b>${GUIDE.name}</b><p aria-live="polite">${lines(t)}</p>${b}</div></aside>`;
const sndBtn = () => `<button class="btn sub" data-snd aria-pressed="${save.sound !== false}">소리 ${save.sound === false ? "끔" : "켬"}</button>`;
SND.set(save.sound !== false);
addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if ("snd" in b.dataset) { save.sound = save.sound === false; keep(); SND.set(save.sound); b.outerHTML = sndBtn(); } if (!b.closest(".box")) SND.tap(); });
const focus = () => $("#ui .btn:not(.sub):not(:disabled)")?.focus({ preventScroll: true });
function home() {
  mode = "home"; here = home; cv.hidden = false;
  ui(`<div class="home"><h1><small>걸으며 읽는</small> 삼국유사</h1><p class="hj">三國遺事</p><div class="lv" role="radiogroup" aria-label="난이도">${Object.entries(LEVEL).map(([k, v]) => `<button role="radio" aria-checked="${k === save.level}" data-l="${k}"><b>${k}</b><span>${v}</span></button>`).join("")}</div><div class="row"><button class="btn" data-go>시작하기</button><button class="btn sub" data-at>삼국유사 지도</button></div><p class="credit">이 사이트는 공공데이터포털 &lt;교육부 국사편찬위원회_한국사데이터베이스 정보_삼국유사 원문&gt;을 활용하여 개발되었습니다. <button data-cr>출처</button></p></div>`);
  $("#ui").onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.l) { save.level = b.dataset.l; keep(); $$(".lv button").forEach(o => o.ariaChecked = String(o === b)); } if ("at" in b.dataset) atlas(); if ("cr" in b.dataset) credit(); if ("go" in b.dataset) map(); };
  focus();
}
function credit() {
  const d = $("dialog"); d.onclick = null; d.innerHTML = `<header><h2>출처</h2><form method="dialog"><button class="btn sub">닫기</button></form></header><div class="txt credits" tabindex="0"><h3>원문</h3><p>공공데이터포털 &lt;교육부 국사편찬위원회_한국사데이터베이스 정보_삼국유사 원문&gt;, 공공누리 제1유형</p><h3>지도</h3><p>지형: Terrain Tiles(Mapzen), SRTM, GMTED2010, ETOPO1<br>위치: Wikidata, © OpenStreetMap contributors</p><h3>사진</h3><p>위키미디어 공용. 지은이와 이용 허락 조건은 사진마다 적었습니다.</p><h3>한자 훈음</h3><p>libhangul(© 2005, 2006 Choe Hwanjin, BSD License), Unicode Han Database</p><h3>번역, 독음, 풀이, 지명의 현재 위치</h3><p>전문가 감수 전의 초안입니다.</p></div>`; if (!d.open) d.showModal();
}
function map(then) {
  mode = "map"; here = () => map(); cv.hidden = false; whole = !then; if (!then) zk = 1; if (!then) { at = Math.min(at, nextEp()); pos = [...N[at]]; } cam = [...pos]; const n = nextEp(), all = save.done.length === EP.length;
  ui(`<div class="top"><span class="row"><button class="btn sub" data-h>처음 화면</button><button class="btn sub" data-w aria-pressed="${whole}">전체 지도</button></span><div class="bag" aria-label="모은 유물">${EP.map((e, i) => `<i title="${save.done.includes(i) ? e.item[0] : ""}">${save.done.includes(i) ? `<img alt="${e.item[0]}" src="그림/${e.item[1]}">` : ""}</i>`).join("")}</div>${Object.keys(save.notes).length ? '<button class="btn sub" data-note>나의 기록</button>' : ""}${sndBtn()}</div>${all ? guide(GUIDE.bye) : n ? "" : guide(GUIDE.hello)}<div class="foot"><button class="btn" data-n>${all ? "마지막 이야기" : EP[n].title}</button></div>`);
  $("#ui").onclick = e => { const b = e.target.closest("button"); if (!b || walk) return; if ("h" in b.dataset) home(); if ("w" in b.dataset) { whole = !whole; b.ariaPressed = String(whole); } if ("note" in b.dataset) notes(); if ("n" in b.dataset) all ? ending() : travel(n); };
  then ? then() : focus();
}
function travel(i) {
  $(".foot")?.remove(); $("#ui > .guide")?.remove(); if (i === at) return setTimeout(() => arrive(i), 350);
  let road = []; if (i > at) for (let k = at; k < i; k++) road.push(...ROAD[k]); else for (let k = at - 1; k >= i; k--) road.push(...[...ROAD[k]].reverse());
  at = i; walk = { road, ms: Math.max(1500, Math.min(4200, road.length * 14)), then: () => setTimeout(() => arrive(i), 350) };
}
function arrive(i) {
  const e = EP[i]; mode = "scene"; cv.hidden = true; let t;
  ui(`<div class="cine" data-fx="${e.fx}">${e.video ? `<video src="${e.video}" autoplay playsinline></video>` : `<img alt="" src="그림/${e.img}">`}<div class="cap"><span>${e.place} | ${e.when}</span><b>${e.title}</b></div><button class="btn">출발</button></div>`);
  const key = ev => { if (/^(Arrow|Key[WASD]$)/.test(ev.code)) { ev.preventDefault(); go(); } }, off = () => { clearTimeout(t); removeEventListener("keydown", key); }, go = () => { off(); lesson(i); }; addEventListener("keydown", key); if (e.video) $("video").onended = go; else t = setTimeout(go, 5000); clean = off;
  $("#ui").onclick = ev => { if (ev.target.closest("button")) go(); }; focus();
}

/* ---------- 한 장 읽기: 구절, 구절 놀이, 확인, 풀이, 생각 쓰기 ---------- */
function lesson(i, k0 = 0) {
  const e = EP[i], L = LS[i], lv = save.level, v = lv === "상" && variant(A[EPA[i]]); let k = k0, stop;
  const steps = []; L.read.forEach((r, j) => { steps.push(["read", r]); if (j === e.playAt) steps.push(["play", r]); }); steps.push(["ask"]); if (lv !== "하") steps.push(["match"]); if (v) steps.push(["variant"]); steps.push(["teach"], ["field"], ["think"], ["item"]);
  const mark = h => L.words.reduce((s, [w]) => s.replace(w, `<em>${w}</em>`), esc(h)).replaceAll("𡆮", "因");
  const passage = ([h, so, ko], hide) => `<p class="han">${mark(h)}</p>${so ? `<p class="so">${so}</p>` : '<p class="so">향찰: 한자의 음과 뜻을 빌려 우리말을 적은 표기</p>'}${h.includes("𡆮") ? '<p class="so">因은 원문에 모양이 다른 글자로 적혀 있습니다.</p>' : ""}${hide ? '<button class="btn sub" data-ko>번역 보기</button>' : ""}<p class="ko"${hide ? " hidden" : ""}>${lines(ko)}</p>`;
  ui(`<div class="lesson lv-${{ 하: 1, 중: 2, 상: 3 }[lv]}"><div class="pic"><img class="far" alt="" src="그림/${e.img}"><img class="eye" alt="" src="그림/${e.img}"><p class="line" aria-live="polite"></p><div class="scroll" hidden></div><button class="btn sub" data-skip hidden>바로 도착</button></div><section class="paper"><header><div><h2>${e.title}</h2><span>${e.place} | ${e.when}</span></div><button class="btn sub" data-x>지도</button></header><div class="bar">${steps.map(() => "<i></i>").join("")}</div><div class="body" tabindex="-1"></div><footer><button class="btn sub" data-p>이전</button><button class="btn sub" data-s>원문 전체</button><button class="btn" data-n>다음</button></footer></section></div>`);
  const root = $(".lesson"), W = WAY[i], eye = $(".eye"), far = $(".far"), scroll = $(".scroll"), skip = $("[data-skip]"), view = n => `그림/길/${i}-${n}.webp`; let spot = -1, walkT, yard, yardN = -1, seen = -1;
  W.stops.forEach((_, n) => new Image().src = view(n));
  const body = $(".body"), next = $("[data-n]"), box0 = $(".pic"), end = () => { stop?.(); stop = null; $(".box")?.remove(); box0.classList.remove("on"); }; clean = () => { end(); yard?.stop(); yard = null; };
  const T = {
    read: r => {
      const j = L.read.indexOf(r), n = W.at[j], [name, site] = W.stops[n], long = [...r[0]].length;
      const arrive = () => { clearTimeout(walkT); walkT = null; root.classList.remove("walking", "roam"); skip.hidden = true; yard?.place(j); eye.src = view(n); scroll.hidden = false; scroll.className = "scroll" + (long > 44 ? " long" : ""); scroll.innerHTML = `<div class="han">${mark(r[0])}</div><span>${name}</span>`; next.disabled = false; next.focus({ preventScroll: true }); };
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, fresh = j === seen + 1; seen = j;
      if (W.yard) {
        if (yardN !== n) { yard?.stop(); yard = Walk(box0, W.yard[n]); yardN = n; }
        if (fresh && !calm) { $(".line").innerHTML = `${n === spot ? "빛나는 곳으로 걸어갑니다." : lines(W.line[n])}<small>방향키로 걷고 Shift를 누르면 달립니다.<br>땅을 누르면 그곳까지 걸어갑니다.</small>`; root.classList.add("roam"); scroll.hidden = true; skip.hidden = false; next.disabled = true; skip.onclick = arrive; yard.walk(j, arrive); } else arrive(); spot = n;
      } else if (n === spot + 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) { far.src = view(n); if (spot < 0) eye.src = "그림/" + e.img; $(".line").textContent = W.line[n]; root.classList.add("walking"); scroll.hidden = true; skip.hidden = false; next.disabled = true; SND.step(); walkT = setTimeout(arrive, 4200); skip.onclick = arrive; skip.focus({ preventScroll: true }); stop = () => clearTimeout(walkT); } else arrive(); spot = n;
      body.innerHTML = passage(r, lv === "상").replace(/<p class="han">.*?<\/p>/, site ? `<button class="btn sub today" data-today="${site}">오늘의 ${site}</button>` : "") + `<dl>${L.words.filter(w => r[0].includes(w[0])).map(([a, b, c]) => `<div><dt><b class="hj">${a}</b> ${b}</dt><dd>${c}</dd></div>`).join("")}</dl>`; },
    play: r => {
      eye.src = "그림/" + e.img; next.textContent = "넘기기"; body.innerHTML = `${passage(r)}<div class="do"><h3>${e.goal}</h3><p>${e.how}</p></div>${guide("어려우면 도움을 누르십시오.", '<button class="btn sub" data-help>도움</button>')}`; const box = document.createElement("div"); box.className = "box"; box0.append(box); box0.classList.add("on"); document.activeElement?.blur();
      const me = k; stop = PLAY[e.game](e, box, () => { if (k !== me || !stop) return; end(); SND.item(); $(".do").innerHTML = "<h3>구절을 완성했습니다.</h3>"; next.disabled = true; next.textContent = "다음"; setTimeout(() => { if (k === me) { next.disabled = false; next.focus(); } }, 800); }) || (() => { });
      $("[data-help]").onclick = ev => { const b = ev.currentTarget; $(".guide p").textContent = e.help; box.help?.(); b.disabled = true; b.blur(); setTimeout(() => b.disabled = false, 5000); };
    },
    ask: () => {
      const [q, o, ev] = L.ask, r = o.map((t, j) => [t, j]).sort((a, b) => hash(i, a[1]) - hash(i, b[1])); next.disabled = true;
      body.innerHTML = `<h3>내용 확인</h3><p class="ko">${lines(q)}</p><div class="opts">${r.map(([t, j]) => `<button data-o="${j}">${t}</button>`).join("")}</div><div class="proof"></div>${guide("원문의 한 구절에 답이 있습니다.", '<button class="btn sub" data-help>도움</button>')}`;
      const show = () => $(".proof").innerHTML = `<span>근거 구절</span><p class="han">${esc(ev)}</p>`; $("[data-help]").onclick = show;
      $(".opts").onclick = x => { const b = x.target.closest("button"); if (!b) return; const ok = b.dataset.o === "0"; b.className = ok ? "right" : "wrong"; show(); ok ? SND.ok(5) : SND.no(); $(".guide p").textContent = ok ? "맞았습니다. 근거 구절을 다시 읽어 봅니다." : "근거 구절을 다시 읽고 선택합니다."; if (ok) { $$(".opts button").forEach(y => y.disabled = true); next.disabled = false; next.focus(); } };
    },
    match: () => {
      next.disabled = true; const m = L.words.map((w, j) => j).sort((a, b) => hash(i + 9, a) - hash(i + 9, b)); let sel, n = 0;
      body.innerHTML = `<h3>낱말 연결</h3><p class="msg" aria-live="polite">한자어와 풀이를 차례로 누릅니다.</p><div class="match"><div>${L.words.map((w, j) => `<button data-a="${j}"><b class="hj">${w[0]}</b> ${w[1]}</button>`).join("")}</div><div>${m.map(j => `<button data-b="${j}">${L.words[j][2]}</button>`).join("")}</div></div>`;
      $(".match").onclick = x => { const b = x.target.closest("button"); if (!b || b.disabled) return; if (b.dataset.a) { sel = b; $$(".match [data-a]").forEach(y => y.ariaPressed = String(y === b)); return; } if (!sel) return; if (sel.dataset.a === b.dataset.b) { for (const y of [sel, b]) { y.disabled = true; y.className = "right"; y.ariaPressed = "false"; } SND.ok(n); sel = null; if (++n === 4) { next.disabled = false; next.focus(); } } else { SND.no(); b.classList.remove("no"); void b.offsetWidth; b.classList.add("no"); } };
    },
    variant: () => {
      next.disabled = true; body.innerHTML = `<h3>판본 대조</h3><p class="han">${esc(v.pre)}<mark>□</mark>${esc(v.post)}</p><div class="pick">${[[v.x, "교감 본문"], [v.y, v.src]].map(([c, s]) => `<button data-c="${c}"><b class="hj">${c}</b>${esc(s)}</button>`).join("")}</div><p class="note" aria-live="polite">문맥에 맞는 글자를 선택합니다.</p>`;
      $(".pick").onclick = x => { const b = x.target.closest("button"); if (!b) return; $$(".pick button").forEach(y => y.ariaPressed = String(y === b)); $(".note").textContent = "교감주: " + v.note; next.disabled = false; };
    },
    teach: () => { body.innerHTML = `<h3>풀이</h3>${guide(L.teach)}`; },
    field: () => {
      const r = GEO.of(EPA[i]), c = document.createElement("canvas"), n = r.pts.filter(p => !r.site.some(s => s.pt === p)), ps = [...new Set([...r.site.map(s => s.pt), ...r.lit.map(l => l.pt), ...r.pts])], M = Atlas(c, p => go(p)); c.className = "field"; c.ariaLabel = "이야기의 현장 지도"; box0.append(c); window.__atlas = M;
      const go = p => { M.select([p]); M.fit([p]); $$("[data-g]").forEach(b => b.ariaPressed = String(ps[b.dataset.g] === p)); }, all = () => { M.select([]); M.fit(r.site.length ? r.site.map(s => s.pt) : ps); }; ps.forEach(p => p.w = 4); M.show(ps, p => p.site[0]?.n || p.names[0]?.r || p.m); all(); stop = () => { M.stop(); c.remove(); };
      body.innerHTML = `${r.site.length ? "<h3>이야기의 현장</h3>" : ""}${r.site.map(s => `<button class="it" data-g="${ps.indexOf(s.pt)}"><b>${s.n}</b><small>${s.t}</small></button>`).join("")}${r.lit.length ? `<h3>문학</h3>${r.lit.map(l => `<p class="ko"><b>${l.n}</b> ${lines(l.t)}</p>`).join("")}` : ""}${r.now ? `<h3>오늘의 문화</h3><p class="ko">${lines(r.now)}</p>` : ""}${n.length ? `<h3>원문에 나오는 곳</h3><div class="chips">${n.map(p => `<button data-g="${ps.indexOf(p)}">${p.names[0] ? `<b class="hj">${p.names[0].h}</b> ${p.names[0].r}` : p.m}</button>`).join("")}</div>` : ""}<button class="btn sub" data-atlas>삼국유사 지도</button>`;
      body.onclick = ev => { const b = ev.target.closest("[data-g]"); if (b) go(ps[b.dataset.g]); };
    },
    think: () => { body.innerHTML = `<h3>생각 쓰기</h3><p class="ko">${lines(L.think)}</p><textarea aria-label="나의 생각" rows="6"></textarea><p class="note">쓴 글은 이 컴퓨터의 ‘나의 기록’에 저장됩니다.</p>`; const a = $("textarea"); a.value = save.notes[i] || ""; a.oninput = () => { if (a.value.trim()) save.notes[i] = a.value; else delete save.notes[i]; keep(); }; },
    item: () => { if (!save.done.includes(i)) save.done.push(i); keep(); SND.item(); body.innerHTML = `<div class="got"><img alt="" src="그림/${e.item[1]}"><h3>${e.item[0]}</h3></div>`; next.textContent = save.done.length === EP.length ? "마지막 이야기" : i === EP.length - 1 ? "지도" : "다음 장"; },
  };
  const draw = () => { end(); root.classList.remove("walking", "roam"); skip.hidden = true; root.classList.toggle("way", steps[k][0] === "read"); if (steps[k][0] !== "read") { scroll.hidden = true; if (spot >= 0) eye.src = view(spot); } here = () => lesson(i, k); body.onclick = null; next.disabled = false; next.textContent = "다음"; $("[data-p]").disabled = k === 0; $$(".bar i").forEach((b, j) => b.className = j <= k ? "on" : ""); body.dataset.step = steps[k][0]; T[steps[k][0]](steps[k][1]); body.scrollTop = 0; if (steps[k][0] !== "play" && !next.disabled) next.focus({ preventScroll: true }); };
  $("#ui").onclick = ev => {
    const b = ev.target.closest("button"); if (!b) return; if ("x" in b.dataset) return map(); if ("atlas" in b.dataset) return atlas({ art: EPA[i] }); if ("s" in b.dataset) source(EPA[i]); if (b.dataset.today) return today(b.dataset.today); if ("ko" in b.dataset) { $(".ko", body).hidden = false; b.remove(); } if ("p" in b.dataset && k) { k--; draw(); }
    if ("n" in b.dataset) { if (++k < steps.length) draw(); else { k--; save.done.length === EP.length ? ending() : i === EP.length - 1 ? map() : map(() => travel(i + 1)); } }
  };
  box0.onpointermove = ev => { if (ev.pointerType !== "touch") { box0.style.setProperty("--mx", (ev.clientX / innerWidth - .5).toFixed(3)); box0.style.setProperty("--my", (ev.clientY / innerHeight - .5).toFixed(3)); } }; // 고개 돌리기
  draw();
}
function notes() {
  mode = "lib"; cv.hidden = true; ui(`<div class="lib"><header><button class="btn sub" data-h>이전 화면</button><h2>나의 기록</h2></header><div class="memo">${EP.map((e, i) => save.notes[i] ? `<article><h3>${e.title}</h3><p class="q">${lines(LS[i].think)}</p><p>${esc(save.notes[i])}</p></article>` : "").join("")}</div></div>`);
  $("#ui").onclick = e => { if (e.target.closest("[data-h]")) map(); };
}
function ending() {
  mode = "scene"; cv.hidden = true;
  ui(`<div class="cine"><img alt="" src="그림/13.webp"><div class="cap"><span>고려 후기</span><b>일연</b><p>일연은 전해 오던 기록과 이야기를 모아 『삼국유사』를 엮었습니다.</p></div><button class="btn">지도</button><button class="btn sub" data-cr>출처</button></div>`); focus();
  $("#ui").onclick = ev => { const b = ev.target.closest("button"); if (b) "cr" in b.dataset ? credit() : map(); };
}
home(); Promise.all(['600 17px "Serif KR"', '700 17px "Serif KR"', '500 13px "Sans KR"', '700 16px "Sans KR"'].map(f => document.fonts.load(f, "가日"))).finally(() => requestAnimationFrame(frame));
