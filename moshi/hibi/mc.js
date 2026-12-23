// 日々トレ（juken_app/app/lib）からコピー。直すときは元を直して tools/hibi/sync.mjs を動かす
// 物理・化学の4択問題を作る共通の道具。
// 型 {id, f(分野), title, lv, gen(t)} の gen が {q, a, w, steps, point} を返す。
//   q：問題文（$…$ は数式）  a：正解の文字列  w：まちがいの候補（よくあるミス）  steps：解き方  point：ポイント
// 数値は seed（種）から決まるので、まちがえた問題は別の seed で「数値を変えて」出し直せる。
// 問題文・解説はすべてこのアプリ用に自作（過去問・市販教材の文章は使っていない）。

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export class Retry extends Error {}
export const need = (c) => { if (!c) throw new Retry(); };

// 浮動小数の誤差を消して短く書く（例：0.30000000004 → 0.3）
export const num = (x) => {
  const v = Number(Number(x).toPrecision(12));
  return Object.is(v, -0) ? "0" : String(v);
};
// 有効数字 sig けたで丸めた数（表示用の文字列）
export const sigfig = (x, sig = 2) => {
  if (x === 0) return "0";
  const s = Number(x).toPrecision(sig);
  return s.includes("e") ? num(Number(s)) : s;
};
// a×10^n の形（TeX）。有効数字 sig けた
export const sci = (x, sig = 2) => {
  if (x === 0) return "0";
  let e = Math.floor(Math.log10(Math.abs(x)));
  let m = x / 10 ** e;
  let ms = Number(m).toFixed(sig - 1);
  if (Math.abs(Number(ms)) >= 10) { e += 1; ms = Number(x / 10 ** e).toFixed(sig - 1); }
  return e === 0 ? ms : `${ms}\\times 10^{${e}}`;
};

const hashStr = (str) => { let x = 5381; for (const ch of str) x = (Math.imul(x, 33) + ch.codePointAt(0)) | 0; return "h" + (x >>> 0).toString(36) + str.length; };

export function makeBank(types, fields) {
  const byId = Object.fromEntries(types.map((x) => [x.id, x]));
  const cache = new Map();
  function make(id, seed) {
    const key = `${id}:${seed}`;
    if (cache.has(key)) return cache.get(key);
    const tpl = byId[id];
    if (!tpl) return null;
    for (let k = 0; k < 400; k++) {
      const r = rng((seed + k * 7919) >>> 0);
      const t = {
        rand: r,
        ri: (a, b) => a + Math.floor(r() * (b - a + 1)),
        pick: (arr) => arr[Math.floor(r() * arr.length)],
        shuffle: (arr) => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
      };
      try {
        const out = tpl.gen(t);
        const wrong = [];
        // まちがいの候補の長い小数（0.8333333…）は有効数字3けたにまるめる
        const tidy = (s) => s.replace(/\d+\.\d{4,}/g, (m) => String(Number(Number(m).toPrecision(3))));
        for (const w0 of out.w) { const w = tidy(w0); if (w !== out.a && !wrong.includes(w)) wrong.push(w); }
        need(wrong.length >= 3);
        const list = t.shuffle([out.a, ...t.shuffle(wrong).slice(0, 3)]);
        const p = {
          kind: "mc", id, seed, f: tpl.f, field: fields[tpl.f], lv: tpl.lv, title: tpl.title, c: tpl.c,
          q: out.q, choices: list, ans: list.indexOf(out.a), steps: out.steps ?? [], point: out.point ?? "",
          sig: hashStr(out.q + "|" + list.join("|")),
        };
        cache.set(key, p);
        return p;
      } catch (e) { if (!(e instanceof Retry)) throw e; }
    }
    throw new Error("問題を作れませんでした: " + id);
  }
  return { types, byId, make };
}

// 知識問題（数値の変わらない4択）を型にする。list の各要素：[問題文, 正解, [まちがい…], 解説]
// seed で「どの問題か」と選択肢の並びが変わる
export function knowledge(id, f, title, lv, list) {
  return {
    id, f, title, lv,
    gen: (t) => {
      const [q, a, w, why] = t.pick(list);
      return { q, a, w, steps: [], point: why };
    },
  };
}
