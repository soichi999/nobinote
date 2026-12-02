// 毎日の数学シリーズ（数学ⅡB・数学ⅢC・難関大数学）で共通に使う道具。
// 作りは今日の数学ⅠA（math_daily.js）と同じ：問題は「問」ごとの gen(t, F) で、数値は seed（種）から決まる。
// gen が返すもの：q 問題文、form 答えの形（[ア] がマーク欄）、steps 解き方、point ポイント（fig・choices・talk は任意）

export const CIRC = [..."⓪①②③④⑤⑥⑦⑧⑨"];
const LBL = [..."アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモ"];

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
export const comb = (n, k) => (k < 0 || k > n ? 0 : Math.round(fact(n) / (fact(k) * fact(n - k))));
// n = k²·m（m はそれ以上平方因数をもたない）
export function sqf(n) { let k = 1, m = n; for (let p = 2; p * p <= m; p++) while (m % (p * p) === 0) { m /= p * p; k *= p; } return [k, m]; }
export class Retry extends Error {}
export const need = (c) => { if (!c) throw new Retry(); };
// 既約分数 [分子, 分母]（分母は正）
export const red = (p, q) => { if (q < 0) { p = -p; q = -q; } const g = gcd(p, q) || 1; return [p / g, q / g]; };

// 答えの枠。plain=true なら枠を作らずに数字をそのまま書く（解説用）
export class Form {
  constructor(plain) { this.plain = plain; this.k = 0; this.ans = {}; }
  box(ch) { if (this.plain) return ch === "−" ? "-" : ch; const l = LBL[this.k++]; this.ans[l] = ch; return `[${l}]`; }
  n(v) { return (v < 0 ? this.box("−") : "") + [...String(Math.abs(v))].map(c => this.box(c)).join(""); }
  fr(p, q) {
    [p, q] = red(p, q);
    return q === 1 ? this.n(p) : `\\dfrac{${this.n(p)}}{${this.n(q)}}`;
  }
  // a√b / c
  rad(a, b, c = 1) {
    const [k, m] = sqf(b); a *= k;
    if (m === 1) return this.fr(a, c);
    const g = gcd(a, c); a /= g; c /= g;
    if (c < 0) { a = -a; c = -c; }
    const num = (a < 0 ? this.box("−") : "") + (Math.abs(a) === 1 ? "" : this.n(Math.abs(a))) + `\\sqrt{${this.n(m)}}`;
    return c === 1 ? num : `\\dfrac{${num}}{${this.n(c)}}`;
  }
  ratio(p, q) { const g = gcd(p, q); return `${this.n(p / g)}:${this.n(q / g)}`; }
  // 小数 v を小数点以下 k けたで（小数点はそのまま見せる）
  dec(v, k) {
    const s = Math.abs(v).toFixed(k), [i, d] = s.split(".");
    return (v < 0 ? this.box("−") : "") + [...i].map(c => this.box(c)).join("") + "." + [...d].map(c => this.box(c)).join("");
  }
  ch(i, n) {
    if (this.plain) return CIRC[i];
    const l = LBL[this.k++];
    this.ans[l] = String(i);
    (this.opts ??= {})[l] = Array.from({ length: n }, (_, j) => String(j));
    return `[${l}]`;
  }
}
export const P = () => new Form(true);

// 式を書く道具（TeX）
export const cf1 = (a, v) => (a === 1 && v ? v : a === -1 && v ? `-${v}` : `${a}${v}`);
export const cfn = (a, v) => (a === 0 ? "" : (a > 0 ? "+" : "-") + (Math.abs(a) === 1 && v ? "" : Math.abs(a)) + v);
export function poly(cs, v = "x") {
  const d = cs.length - 1; let s = "";
  cs.forEach((c, i) => {
    if (!c) return;
    const p = d - i, w = p === 0 ? "" : p === 1 ? v : `${v}^{${p}}`;
    s += s ? cfn(c, w) : cf1(c, w);
  });
  return s || "0";
}
export const xm = (p, v = "x") => (p === 0 ? v : `(${v}${p > 0 ? "-" : "+"}${Math.abs(p)})`);
export const sgn = (n) => (n < 0 ? `${n}` : `+${n}`);
export const par = (n) => (n < 0 ? `(${n})` : `${n}`);
// 分数の TeX（約分して、分母1なら整数）
export const frT = (p, q) => { [p, q] = red(p, q); return q === 1 ? `${p}` : p < 0 ? `-\\dfrac{${-p}}{${q}}` : `\\dfrac{${p}}{${q}}`; };
// 根号の TeX：a√b / c
export const radT = (a, b, c = 1) => P().rad(a, b, c);
// 符号つきで足す項（分数）：+\dfrac{..}{..} / -\dfrac{..}{..}
export const frS = (p, q) => { [p, q] = red(p, q); return (p < 0 ? "-" : "+") + frT(Math.abs(p), q); };
// 枠つきで「＋□」「−□」の符号を問題に見せる（値の正負は答えではないとき）
export const sgnBox = (F, v, fn = (x) => F.n(x)) => (v < 0 ? "-" : "+") + fn(Math.abs(v));

const hashStr = (str) => { let x = 5381; for (const ch of str) x = (Math.imul(x, 33) + ch.codePointAt(0)) | 0; return "h" + (x >>> 0).toString(36) + str.length; };

// コースを作る：fields（分野）・levels（レベル名）・types（問の配列 {id, f, title, lv, gen}）
export function makeCourse({ key, name, short, fields, levels, types }) {
  const BY_ID = Object.fromEntries(types.map(x => [x.id, x]));
  const cache = new Map();
  function makeProblem(id, seed) {
    const ck = `${id}:${seed}`;
    if (cache.has(ck)) return cache.get(ck);
    const tpl = BY_ID[id];
    if (!tpl) return null;
    for (let k = 0; k < 400; k++) {
      const r = rng((seed + k * 7919) >>> 0);
      const ri = (a, b) => a + Math.floor(r() * (b - a + 1));
      const t = {
        ri, rand: r, pick: (arr) => arr[Math.floor(r() * arr.length)],
        shuffle: (arr) => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
      };
      const F = new Form(false);
      try {
        const out = tpl.gen(t, F);
        const labels = Object.keys(F.ans);
        const sig = hashStr([out.q, out.form, out.fig ?? "", (out.choices ?? []).join("|"), JSON.stringify(out.talk ?? [])].join("|"));
        const p = { id, seed, course: key, f: tpl.f, lv: tpl.lv, field: fields[tpl.f], title: tpl.title, ...out, labels, key: F.ans, opts: F.opts ?? {}, sig };
        cache.set(ck, p);
        return p;
      } catch (e) { if (!(e instanceof Retry)) throw e; }
    }
    throw new Error("問題を作れませんでした: " + id);
  }
  return { key, name, short: short ?? name, FIELDS: fields, LEVELS: levels, TYPES: types, BY_ID, makeProblem };
}

// 問を集める道具：add(id, 分野, 名前, レベル, gen)
export function collector() {
  const T = [];
  const add = (id, f, title, lv, gen) => T.push({ id, f, title, lv, gen });
  return { T, add };
}
