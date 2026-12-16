// 글을 읽기 좋게 나눈다. 문장이 끝나면 줄을 바꾸고, 긴 문장은 “|”로 정한 자리나 연결 어미 뒤에서 줄을 바꾼다.
window.lines = (t, max = 30) => {
  const END = /(?:[하되이였었았겠셨졌르리오지키]고|으며|[하이되르지치키개]며|지만|면서|는데|은데|던데|[으하었았였겠이기르시]니|더니|므로|으나|었으나|[아어여해려와워겨쳐켜]서|다가|으면|[하되이라보지시]면|[하되이르보]자|[았었였]는데|기에|거든)[,”’]*$/, NO = /^(?:어머니|아니|순서|문서|거기서|여기서|에서|그리고|하지만|그러나|그러면|따라서|그래서|이면|장면|서면|지면|화면)[,”’]*$/;
  const out = []; for (const s of t.split(/(?<=[.?!][”’)]*) +(?=\S)/)) {
    if (s.includes("|")) { out.push(...s.split("|")); continue; } // 직접 정한 자리
    let l = "", words = s.split(" "); words.forEach((w, i) => {
      l += (l ? " " : "") + w; const rest = words.slice(i + 1).join(" ").length; if (s.length > max && l.length >= 12 && rest >= 10 && END.test(w) && !NO.test(w)) { out.push(l); l = ""; }
    }); if (l) out.push(l);
  }
  return out.map(x => `<span class="ln">${x}</span>`).join(" ");
};
