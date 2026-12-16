// 소리와 움직이는 장면. 음원 파일 없이 브라우저가 직접 만든다.
window.SND = (() => {
  let ac, out, step = 0, deg = 4, timer, on = true;
  const SC = [196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3]; // 다섯 음 음계
  const tone = (f, at = 0, v = .2, d = .8, type = "triangle") => {
    if (!on || !ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), l = ac.createBiquadFilter(), a = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f * 1.015, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); l.type = "lowpass"; l.frequency.setValueAtTime(f * 7, t); l.frequency.exponentialRampToValueAtTime(f * 1.5, t + d);
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(v, t + .012); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(l).connect(a).connect(out); o.start(t); o.stop(t + d + .05);
  };
  const beat = () => { // 여섯 박 장단 위를 천천히 오르내리는 가락
    if (document.hidden) return; const b = step++ % 12;
    if (b === 0 || b === 6) tone(SC[b ? 1 : 0] / 2, 0, .13, 2.4);
    if ([0, 2, 3, 5, 6, 8, 11].includes(b) && Math.random() < .85) { deg = Math.max(1, Math.min(8, deg + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); tone(SC[deg], 0, .075, 1.6); }
  };
  const wake = () => { if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.connect(ac.destination); } ac.resume(); timer ??= setInterval(beat, 380); };
  addEventListener("pointerdown", wake, { capture: true }); addEventListener("keydown", wake, { capture: true });
  const S = {
    set: v => { on = v; if (out) out.gain.value = v ? 1 : 0; }, state: () => ac?.state, note: i => tone(SC[4 + i], 0, .25, .7),
    foot: () => tone(78, 0, .07, .05, "sine"), step: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 74 : 84, i * .42, .2, .16, "sine"); }, tap: () => tone(330, 0, .07, .12), no: () => { tone(150, 0, .18, .3); tone(140, .08, .15, .3); },
    ok: (k = 0) => { const f = SC[Math.min(9, 3 + k % 7)]; tone(f, 0, .16, .45); tone(f * 2, .05, .06, .35); },
    item: () => [3, 5, 6, 8].forEach((d, i) => tone(SC[d], i * .12, .2, 1.1)), flute: () => [5, 6, 8].forEach((d, i) => tone(SC[d], i * .2, .13, .9, "sine")),
  };
  return S;
})();

window.FX = (kind, box) => { // 시간만으로 자리를 정하므로 이야기를 넘겨도 끊기지 않는다
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas"); c.className = "fx"; c.width = 1920; c.height = 1080; box.querySelector("img, video").after(c);
  const g = c.getContext("2d"), dot = (x, y, w, h) => { g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); g.fill(); }, H = PixelMap.hash, TAU = Math.PI * 2, W = (v, m) => ((v % m) + m) % m;
  g.scale(4, 4);
  const D = {
    dust: t => { for (let i = 0; i < 45; i++) { const x = 190 + H(i, 1) * 250 + Math.sin(t / 2 + i) * 10, y = W(H(i, 2) * 270 + t * (3 + H(i, 3) * 5), 270); g.fillStyle = `rgba(255,240,190,${.25 + .4 * Math.abs(Math.sin(t + i))})`; dot(x, y, 1 + (i % 3 === 0), 1 + (i % 3 === 0)); } },
    glow: t => { for (let i = 0; i < 40; i++) { const y = 200 - W(H(i, 2) * 170 + t * (8 + H(i, 3) * 12), 170); g.fillStyle = `rgba(255,224,120,${.2 + y / 260})`; const x = 130 + H(i, 1) * 220 + Math.sin(t + i * 2) * 6; dot(x, y, 2, 2); } },
    spray: t => { for (let i = 0; i < 60; i++) { const s = Math.sin(t * 1.4 + i * 1.7); if (s > 0) { g.fillStyle = `rgba(255,190,150,${s * .7})`; dot(H(i, 1) * 480, 165 + H(i, 2) * 95, 3 + H(i, 3) * 7, 1); } } },
    petal: t => { for (let i = 0; i < 38; i++) { const v = 14 + H(i, 3) * 16, x = W(H(i, 1) * 500 - t * v * .7 + Math.sin(t * 1.3 + i) * 12, 500) - 10, y = W(H(i, 2) * 290 + t * v, 290) - 10; g.fillStyle = i % 3 ? "#f4a3bb" : "#ffd5de"; const f = Math.sin(t * 3 + i) > 0; dot(x, y, f ? 3 : 2, f ? 2 : 3); } },
    fly: t => { for (let i = 0; i < 26; i++) { const a = Math.max(0, Math.sin(t * 1.2 + i * 2.1)), x = H(i, 1) * 480 + Math.sin(t * .5 + i) * 18, y = 130 + H(i, 2) * 130 + Math.cos(t * .4 + i) * 10; g.fillStyle = `rgba(255,226,120,${a * .25})`; dot(x - 2, y - 2, 6, 6); g.fillStyle = `rgba(255,240,170,${a})`; dot(x, y, 2, 2); } },
    rain: t => { g.strokeStyle = "rgba(190,215,235,.45)"; g.beginPath(); for (let i = 0; i < 130; i++) { const v = 330 + H(i, 3) * 200, y = W(H(i, 2) * 300 + t * v, 300) - 20, x = W(H(i, 1) * 560 - t * v * .22, 560) - 40; g.moveTo(x, y); g.lineTo(x - 3, y + 12); } g.stroke(); const b = W(t, 7); if (b < .12 || b > .22 && b < .3) { g.fillStyle = "rgba(225,235,255,.35)"; g.fillRect(0, 0, 480, 270); } },
    night: t => D.petal(t),
  };
  const f = t => { if (!c.isConnected) return; g.clearRect(0, 0, 480, 270); D[kind](t / 1000); requestAnimationFrame(f); }; requestAnimationFrame(f);
};
