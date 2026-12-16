// 구절을 손으로 익히는 놀이 8종. play(에피소드, 상자, 끝) 형식이며 실패로 끝나지 않는다. 글자와 이름은 모두 해당 조목의 원문에서 왔다.
window.PLAY = (() => {
  const IMG = {}; const img = n => IMG[n] ??= Object.assign(new Image, { src: `그림/${n}.webp` });
  ["bear", "i2", "i3", "14", "7", "3"].forEach(img);
  const el = (p, tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; p.append(e); return e; };
  const pair = (p, tag, cls, han, ko) => { const e = el(p, tag, cls); el(e, "b", "hj", han); el(e, "span", "", ko); return e; };
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const meter = (box, n, name) => { const m = el(box, "div", "meter"), b = el(m, "i"), t = el(m, "span"); let old = 0; return (v, txt) => { if (v > old && Math.floor(v / n * 25) > Math.floor(old / n * 25)) SND.ok(Math.floor(v / n * 14)); old = v; b.style.width = Math.min(100, v / n * 100) + "%"; t.textContent = txt || name; }; };
  const flash = (box, t, good) => { if (!good) SND.no(); $$(".flash", box).forEach(f => f.remove()); const f = el(box, "div", "flash" + (good ? " good" : ""), t); setTimeout(() => f.remove(), 900); };
  // 좌표는 480×270, 실제 화소는 네 배
  const stage = (box, draw) => {
    const c = el(box, "canvas", "board"); c.width = 1920; c.height = 1080; const g = c.getContext("2d"); g.scale(4, 4); let on = true, last = performance.now();
    const f = t => { if (!on) return; const dt = Math.min(.05, (t - last) / 1000); last = t; draw(g, dt, t); requestAnimationFrame(f); }; requestAnimationFrame(f);
    return { c, stop: () => on = false };
  };
  const back = (g, n, dim, y = 25) => { if (img(n).complete) g.drawImage(img(n), 0, -y, 480, 320); g.fillStyle = `rgba(14,20,26,${dim})`; g.fillRect(0, 0, 480, 270); };
  const text = (g, s, x, y, size, col = "#fff", w = 600) => { g.font = `${w} ${size}px "Serif KR"`; g.textAlign = "center"; g.lineWidth = size / 5; g.lineJoin = "round"; g.strokeStyle = "rgba(14,20,26,.75)"; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
  const press = (box, fn) => { const k = e => { if ((e.key === " " || e.key === "Enter") && !e.repeat && !e.target.closest?.("button, textarea")) { e.preventDefault(); fn(); } }, p = e => { e.preventDefault(); document.activeElement?.blur(); fn(); }; addEventListener("keydown", k); box.addEventListener("pointerdown", p); return () => { removeEventListener("keydown", k); box.removeEventListener("pointerdown", p); }; };

  return {
    catch(ep, box, done) { // 艾와 蒜을 받고 日光을 피한다
      const set = meter(box, 21, "날"); let easy = 0, n = 0, x = 240, key = 0, next = 0, hit = 0, over; const drops = []; set(0);
      const s = stage(box, (g, dt, t) => {
        if (over) return; x = Math.max(30, Math.min(450, x + key * 260 * dt));
        if (t > next) { next = t + 560; const r = Math.random() * (t < easy ? .72 : 1); drops.push({ x: 34 + Math.random() * 412, y: -30, k: r < .36 ? "艾" : r < .72 ? "蒜" : "日光", v: 82 + Math.random() * 40 + n * 2 }); }
        back(g, "14", .84);
        for (const d of drops) {
          d.y += d.v * dt;
          if (!d.z && d.y > 182 && d.y < 236 && Math.abs(d.x - x) < 34) { d.z = 1; if (d.k === "日光") { n = Math.max(0, n - 2); hit = .35; flash(box, "日光 햇빛을 보았습니다"); } else n++; set(n); }
          if (d.z) continue;
          if (d.k === "日光") { const q = g.createRadialGradient(d.x, d.y, 2, d.x, d.y, 26); q.addColorStop(0, "#fff6c8"); q.addColorStop(.35, "rgba(255,214,110,.8)"); q.addColorStop(1, "rgba(255,200,80,0)"); g.fillStyle = q; g.beginPath(); g.arc(d.x, d.y, 26, 0, 7); g.fill(); text(g, "日光", d.x, d.y + 5, 13, "#7a3b10", 700); }
          else { g.drawImage(img(d.k === "艾" ? "i2" : "i3"), d.x - 19, d.y - 24, 38, 38); text(g, d.k, d.x, d.y + 25, 13); }
        }
        while (drops[0] && (drops[0].y > 300 || drops[0].z)) drops.shift();
        hit = Math.max(0, hit - dt); g.drawImage(img("bear"), x - 36 + (hit ? Math.sin(t / 20) * 3 : 0), 190, 72, 72);
        if (n >= 21) { over = 1; flash(box, "熊得女身 곰이 여자의 몸을 얻었습니다", 1); setTimeout(done, 1200); }
      });
      box.help = () => { easy = performance.now() + 10000; for (const d of drops) if (d.k === "日光") d.z = 1; };
      const mv = e => { const r = s.c.getBoundingClientRect(); x = (e.clientX - r.left) / r.width * 480; }; box.addEventListener("pointermove", mv); box.addEventListener("pointerdown", mv);
      const kd = e => { const v = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (v) { key = v; e.preventDefault(); } }, ku = e => { if (e.key.startsWith("Arrow")) key = 0; }; addEventListener("keydown", kd); addEventListener("keyup", ku);
      return () => { s.stop(); removeEventListener("keydown", kd); removeEventListener("keyup", ku); };
    },

    song(ep, box, done) { // 번역의 차례에 원문을 놓는다
      const L = [["龜何龜何", "거북아 거북아"], ["首其現也", "머리를 내어라"], ["若不現也", "내어놓지 않으면"], ["燔灼而喫也", "구워서 먹으리"]]; let n = 0;
      const eggs = el(box, "div", "eggs"), rows = el(box, "ol", "slots"), row = el(box, "div", "cards"); for (let i = 0; i < 6; i++) { const e = el(eggs, "img"); e.src = "그림/i5.webp"; e.alt = ""; }
      const slot = L.map(([, k]) => pair(rows, "li", "", "", k)); slot[0].classList.add("now"); let o = shuffle(L); while (o[0] === L[0]) o = shuffle(L);
      box.help = () => [...row.children].find(b => b.dataset.h === L[n]?.[0])?.classList.add("hint");
      for (const l of o) { const b = el(row, "button", "card hj", l[0]); b.dataset.h = l[0]; b.onclick = () => { if (l !== L[n]) { SND.no(); b.classList.remove("no"); void b.offsetWidth; return b.classList.add("no"); } SND.ok(n * 2); slot[n].firstChild.textContent = l[0]; slot[n].className = "ok"; b.disabled = true; b.classList.remove("hint"); n++; slot[n]?.classList.add("now"); [...eggs.children].slice(0, Math.ceil(n * 1.5)).forEach(e => e.classList.add("on")); if (n === 4) setTimeout(done, 900); }; }
    },

    weave(ep, box, done) { // 日月의 빛을 비단으로 되찾는다
      const C = [["日", "해", "#b6452f"], ["月", "달", "#c79a3b"], ["光", "빛", "#3d7d64"], ["綃", "비단", "#2f6690"]], msg = el(box, "p", "msg"), cloth = el(box, "div", "cloth"), row = el(box, "div", "threads"); let round = 0, seq, at, on = true, wait = true;
      const pic = box.parentElement, b = C.map(([h, k, c], i) => { const e = pair(row, "button", "thread", h, k); e.style.setProperty("--c", c); e.onclick = () => hit(i); return e; }), rest = ms => new Promise(r => setTimeout(r, ms));
      const show = async () => { wait = true; b.forEach(e => e.disabled = true); msg.textContent = "글자가 빛나는 차례를 봅니다."; await rest(600); for (const i of seq) { if (!on) return; b[i].classList.add("lit"); SND.note(i); await rest(480); b[i].classList.remove("lit"); await rest(140); } at = 0; wait = false; b.forEach(e => e.disabled = false); msg.textContent = "같은 차례로 누릅니다."; };
      const start = () => { seq = Array.from({ length: 3 + round }, () => Math.random() * 4 | 0); show(); };
      const hit = async i => {
        if (wait) return; SND.note(i); b[i].classList.add("lit"); setTimeout(() => b[i].classList.remove("lit"), 160);
        if (i !== seq[at]) { wait = true; SND.no(); msg.textContent = "실이 엉켰습니다. 다시 봅니다."; await rest(800); return on && show(); }
        el(cloth, "i").style.background = C[i][2];
        if (++at === seq.length) { wait = true; round++; pic.style.setProperty("--dim", 1 - round / 3); if (round === 3) { SND.item(); msg.textContent = "日月如舊 해와 달이 예전과 같아졌습니다."; setTimeout(done, 1300); } else setTimeout(() => on && start(), 700); }
      };
      box.help = () => { if (!wait) show(); }; pic.classList.add("dark"); pic.style.setProperty("--dim", 1); start(); window.__weave = () => wait ? [] : seq; return () => { on = false; pic.classList.remove("dark"); };
    },

    share(ep, box, done) { return whack(box, done, { n: 12, name: "아이", img: "child", cls: "kid", after: "i7", ms: 1700, lines: [["善化公主主隠", "선화공주님은"], ["他密只嫁良置古", "남몰래 정을 통해 두고"], ["薯童房乙", "서동 도련님을"], ["夜矣卵乙抱遣去如", "밤에 몰래 안고 간다"]] }); },
    doors(ep, box, done) { return whack(box, done, { n: 10, name: "문", img: "spirit", cls: "door", after: "i11", ms: 1500, lines: [["誓今已後", "맹세하건대 이제부터"], ["見畫公之形容", "공의 모습을 그린 것만 보아도"], ["不入其門矣", "그 문에 들어가지 않겠습니다"], ["國人門帖處容之形", "나라 사람들이 문에 처용의 모습을 붙였다"]] }); },

    tower(ep, box, done) { // 층의 이름은 조목에 인용된 「동도성립기」의 차례를 따른다
      const N = [["日本", "일본"], ["中華", "중화"], ["吳越", "오월"], ["托羅", "탁라"], ["鷹逰", "응유"], ["靺鞨", "말갈"], ["丹國", "단국"], ["女犾", "여적"], ["獩㹮", "예맥"]], D = "一二三四五六七八九";
      const say = n => n < 9 ? `第${D[n]}層 ${N[n].join(" ")}` : "九層塔 구층탑"; const set = meter(box, 9, "층"); let slow = 1, fl = [{ x: 240, w: 190 }], x = 0, w = 184, dir = 1, over = 0, cam = 0, fall; set(0, say(0));
      const roof = (g, cx, y, w, name) => {
        g.fillStyle = "#6b4128"; g.fillRect(cx - w * .33, y - 14, w * .66, 14); g.fillStyle = "#3b2417"; g.fillRect(cx - w * .33, y - 2, w * .66, 2);
        g.fillStyle = "#2d3a42"; g.beginPath(); g.moveTo(cx - w * .34, y - 25); g.lineTo(cx + w * .34, y - 25); g.quadraticCurveTo(cx + w * .4, y - 15, cx + w / 2 + 5, y - 17); g.lineTo(cx + w / 2, y - 12); g.quadraticCurveTo(cx, y - 9, cx - w / 2, y - 12); g.lineTo(cx - w / 2 - 5, y - 17); g.quadraticCurveTo(cx - w * .4, y - 15, cx - w * .34, y - 25); g.fill();
        g.strokeStyle = "#5c6d76"; g.lineWidth = .8; g.beginPath(); for (let i = -6; i <= 6; i++) { g.moveTo(cx + i * w * .05, y - 24); g.lineTo(cx + i * w * .072, y - 12); } g.stroke(); if (name) { g.font = '700 10px "Serif KR"'; g.textAlign = "center"; g.fillStyle = "#ffe6a8"; g.fillText(name, cx, y - 3); }
      };
      const s = stage(box, (g, dt) => {
        const n = fl.length - 1; if (!over) { x += dir * (115 + n * 12) * slow * dt; if (x > 400) dir = -1; if (x < 80) dir = 1; } cam += (Math.max(0, n - 5) * 26 - cam) * Math.min(1, dt * 5);
        const q = g.createLinearGradient(0, 0, 0, 270); q.addColorStop(0, "#23344f"); q.addColorStop(.6, "#6d6f8c"); q.addColorStop(1, "#d79b78"); g.fillStyle = q; g.fillRect(0, 0, 480, 270);
        for (const [c, y, a, f] of [["#56607a", 178, 22, 60], ["#3d4d5f", 206, 18, 42], ["#2a3d3f", 232, 12, 30]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 270); for (let i = 0; i <= 480; i += 6) g.lineTo(i, y + cam * .5 + Math.sin(i / f) * a + Math.sin(i / f * 2.3) * a * .4); g.lineTo(480, 270); g.fill(); }
        g.fillStyle = "#8d8a80"; g.fillRect(135, 240 + cam, 210, 60); g.fillStyle = "#b5b1a4"; g.fillRect(135, 240 + cam, 210, 3);
        fl.slice(1).forEach((f, i) => roof(g, f.x, 240 - i * 26 + cam, f.w, N[i][0])); if (fall) { fall.y += 260 * dt; roof(g, fall.x, fall.y, w); if (fall.y > 320) fall = null; }
        if (!over) roof(g, x, 230 - n * 26 + cam, w, N[n][0]); else { const f = fl.at(-1), y = 215 - (n - 1) * 26 + cam; g.fillStyle = "#e0bd69"; g.fillRect(f.x - 1, y - 24, 2, 24); for (const r of [5, 10, 15]) { g.beginPath(); g.ellipse(f.x, y - r, 5 - r / 5, 1.4, 0, 0, 7); g.fill(); } }
      });
      box.help = () => { slow = .45; };
      const off = press(box, () => { if (over || fall) return; const p = fl.at(-1), d = Math.abs(x - p.x); if (d > w * .22) { fall = { x, y: 220 - (fl.length - 1) * 26 + cam }; return flash(box, "다시 올립니다"); } fl.push({ x: d < 4 ? p.x : p.x + (x - p.x) * .6, w }); w -= 10; const n = fl.length - 1; set(n, say(n)); if (n === 9) { over = 1; setTimeout(done, 1800); } x = Math.random() < .5 ? 80 : 400; });
      window.__tower = () => Math.abs(x - fl.at(-1).x); return () => { s.stop(); off(); };
    },

    bamboo(ep, box, done) { // 晝爲二 夜合一: 둘일 때는 낮, 하나일 때는 밤
      const set = meter(box, 5, "소리"); let slow = 1, n = 0, ph = 1.2, over = 0, glow = 0; set(0); const gap = () => Math.abs(Math.sin(ph)) * 110;
      const stalk = (g, x, y) => { for (let i = 0; i < 7; i++) { const q = g.createLinearGradient(x - 5, 0, x + 5, 0); q.addColorStop(0, "#8fc078"); q.addColorStop(1, "#356b40"); g.fillStyle = q; g.beginPath(); g.roundRect(x - 5, y - i * 22 - 21, 10, 21, 2); g.fill(); g.fillStyle = "#2a5733"; g.fillRect(x - 5.6, y - i * 22 - 1, 11.2, 1.4); } g.fillStyle = "#4b8f55"; for (const [a, b, r] of [[-5, 120, 2.7], [5, 132, .3], [-5, 92, 2.5], [5, 80, .5], [-5, 146, 3.5], [5, 154, -.4]]) for (const j of [-.35, 0, .35]) { g.save(); g.translate(x + a, y - b); g.rotate(r + j); g.beginPath(); g.ellipse(13, 0, 13, 2.2, 0, 0, 7); g.fill(); g.restore(); } };
      const s = stage(box, (g, dt, t) => {
        if (!over) ph += dt * (1.4 + n * .2) * slow; glow = Math.max(0, glow - dt); const calm = 1 - n / 5, d = over ? 0 : gap(), day = d / 110, mixc = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * day))})`;
        const q = g.createLinearGradient(0, 0, 0, 220); q.addColorStop(0, mixc([17, 28, 48], [104, 158, 186])); q.addColorStop(1, mixc([52, 70, 96], [214, 224, 214])); g.fillStyle = q; g.fillRect(0, 0, 480, 270);
        g.fillStyle = day > .5 ? "#fff3c9" : "#f3edd4"; g.beginPath(); g.arc(400, 46, 15, 0, 7); g.fill(); text(g, day > .5 ? "晝 낮" : "夜 밤", 400, 84, 13); if (glow) { g.fillStyle = `rgba(255,236,170,${glow})`; g.fillRect(0, 0, 480, 270); }
        g.fillStyle = "#41503f"; g.beginPath(); g.ellipse(240, 226, 178, 34, 0, Math.PI, 0); g.fill(); g.fillStyle = "#64845a"; g.beginPath(); g.ellipse(240, 220, 160, 25, 0, Math.PI, 0); g.fill(); stalk(g, 240 - d, 206); stalk(g, 240 + d, 206);
        for (let r = 0; r < 4; r++) { g.fillStyle = ["#39718a", "#2c5f78", "#214d65", "#183b50"][r]; g.beginPath(); g.moveTo(0, 280); for (let i = 0; i <= 480; i += 4) g.lineTo(i, 222 + r * 13 + Math.sin(i / 26 + t / 420 + r * 2) * (1.5 + calm * 10)); g.lineTo(480, 280); g.fill(); }
      });
      box.help = () => { slow = .45; };
      const off = press(box, () => { if (over) return; if (gap() >= 22) return flash(box, "無聲 소리가 없습니다"); n++; SND.flute(); glow = .6; set(n); flash(box, "有聲 소리가 납니다", 1); if (n === 5) { over = 1; flash(box, "風定波平 바람이 멎고 물결이 잔잔해졌습니다", 1); setTimeout(done, 1700); } else ph = Math.floor(ph / Math.PI) * Math.PI + 1.1 + (ph % Math.PI > 1.5 ? Math.PI : 0); });
      window.__gap = gap; return () => { s.stop(); off(); };
    },

    shout(ep, box, done) { // 衆口鑠金
      const L = [["龜乎龜乎出水路", "거북아 거북아, 수로를 내놓아라"], ["掠人婦女罪何極", "남의 아내를 빼앗은 죄 얼마나 큰가"], ["汝若悖逆不出獻", "네가 만약 거역하여 내놓지 않으면"], ["入網捕掠燔之喫", "그물로 잡아 구워 먹으리"]];
      const set = meter(box, 100, "목소리"), p = pair(box, "div", "verse", "", ""), crowd = el(box, "div", "crowd"); let v = 0, over = 0; for (let i = 0; i < 7; i++) { const c = el(crowd, "img"); c.src = "그림/child.webp"; c.alt = ""; }
      const draw = () => { const l = L[Math.min(3, v / 25 | 0)]; p.firstChild.textContent = l[0]; p.lastChild.textContent = l[1]; set(v); }, up = k => { v = Math.min(100, v + k); if (v >= 100 && !over) { over = 1; setTimeout(done, 900); } draw(); }; draw();
      const t = setInterval(() => { if (!over) { v = Math.max(Math.floor(v / 25) * 25, v - .4); draw(); } }, 100); box.help = () => { if (!over) up(25); };
      const off = press(box, () => { if (over) return; const c = crowd.children[Math.random() * 7 | 0]; c.classList.remove("hop"); void c.offsetWidth; c.classList.add("hop"); up(3); });
      return () => { clearInterval(t); off(); };
    },
  };

  function whack(box, done, o) { // 나타난 것을 누르면 구절이 이어진다
    const set = meter(box, o.n, o.name), line = pair(box, "div", "verse", "", ""), grid = el(box, "div", "grid " + o.cls); let n = 0, cur, timer, on = true; set(0);
    const b = Array.from({ length: 6 }, (_, i) => { const e = el(grid, "button", "slot"); e.ariaLabel = `${o.name} ${i + 1}`; for (const [c, s] of [["who", o.img], ["after", o.after]]) { const m = el(e, "img", c); m.src = `그림/${s}.webp`; m.alt = ""; } e.onclick = () => tap(i); return e; });
    const next = () => { if (!on) return; b[cur]?.classList.remove("up"); let k; do k = Math.random() * 6 | 0; while (k === cur); cur = k; b[k].classList.add("up"); timer = setTimeout(next, o.ms); };
    const tap = i => { if (!on || i !== cur || !b[i].classList.contains("up")) return; clearTimeout(timer); n++; set(n); b[i].classList.remove("up", "got"); void b[i].offsetWidth; b[i].classList.add("got"); const l = o.lines[Math.min(3, Math.floor((n - 1) / o.n * 4))]; line.firstChild.textContent = l[0]; line.lastChild.textContent = l[1]; if (n === o.n) { on = false; setTimeout(done, 1200); } else timer = setTimeout(next, 260); };
    box.help = () => { o.ms *= 2; }; timer = setTimeout(next, 500); return () => { on = false; clearTimeout(timer); };
  }
})();
