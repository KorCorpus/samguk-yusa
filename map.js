// 실제 고도 자료로 만든 지형도(도구/relief.py) 두 장. 투영은 웹 메르카토르이다.
window.PixelMap = (() => {
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sheet = (name, z, lo0, la1, W, H) => {
    const n = 256 * 2 ** z, X = lo => (lo + 180) / 360 * n, Y = la => (1 - Math.asinh(Math.tan(la * Math.PI / 180)) / Math.PI) / 2 * n, x0 = Math.floor(X(lo0)), y0 = Math.floor(Y(la1));
    return { c: Object.assign(new Image, { src: `그림/${name}.webp` }), W, H, to: ([la, lo]) => [X(lo) - x0, Y(la) - y0] };
  };
  const part = (name, z, lo0, la1) => { const n = 256 * 2 ** z, m = { n, x0: Math.floor((lo0 + 180) / 360 * n), y0: Math.floor((1 - Math.asinh(Math.tan(la1 * Math.PI / 180)) / Math.PI) / 2 * n), load(f) { m.c ??= Object.assign(new Image, { src: `그림/${name}.webp`, onload: f }); return m.c.complete && m.c.naturalWidth ? m.c : null; } }; return m; };
  const sheets = [part("지형_전국", 7, 98.5, 45.6), part("지형_여정", 9, 123.5, 41.9), part("지형_개성", 11, 126.2, 38.1), part("지형_동해안", 11, 128.25, 38.3), part("지형_익산", 11, 126.6, 36.55), part("지형_대구", 11, 128.15, 36.45), part("지형_김해", 11, 128.5, 35.6), part("지형_경주", 12, 129, 36.12)];
  return { hash, sheets, far: sheet("지형_전국", 7, 98.5, 45.6, 4278, 1619), near: sheet("지형_여정", 9, 123.5, 41.9, 3095, 3741) };
})();
