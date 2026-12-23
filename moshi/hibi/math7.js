// 日々トレ（juken_app/app/lib）からコピー。直すときは元を直して tools/hibi/sync.mjs を動かす
// 数学の「本番形式」パターン（math7）。3種類の問題をまとめる。
//  1. 大問形式（xa-b…）：1つの設定で (1)(2)(3) と続く問題。答えは1問の中の複数の枠に入れる（レベル4・5）
//  2. 共通テスト本番形式（xa-c…）：会話文の誘導・⓪〜③から選ぶ枠・グラフや表の読み取り・日常の題材（レベル3〜5）
//  3. 記述の流れ（xa-p…）：証明や答案の手順を正しい順に並べかえる（kind:"order"、レベル4・5）
// 形は math5.js と同じ（mark：q, form, labels, key, opts, talk, fig, choices, steps, point, detail ／ order：q, steps, shuffle, point, detail）。
// 問題文・解説はすべてこのアプリ用に自作（入試問題・教科書の文章は使っていない）。
import { rng } from "./mc.js";

const LBL = [..."アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモ"];
const CIRC = [..."⓪①②③④⑤⑥⑦⑧⑨"];
class Retry extends Error {}
const need = (c) => { if (!c) throw new Retry(); };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
// 分数 [分子, 分母]（約分ずみ・分母は正）
const fr = (n, d) => { need(d !== 0 && Number.isFinite(n) && Number.isFinite(d)); const g = gcd(n, d) || 1; const s = d < 0 ? -1 : 1; return [(s * n) / g, (s * d) / g]; };
const fi = (n) => [n, 1];
const fadd = ([a, b], [c, d]) => fr(a * d + b * c, b * d);
const fsub = (x, [c, d]) => fadd(x, [-c, d]);
const fmul = ([a, b], [c, d]) => fr(a * c, b * d);
const fdiv = ([a, b], [c, d]) => fr(a * d, b * c);
const fcmp = ([a, b], [c, d]) => a * d - c * b;
const ftex = ([n, d]) => (d === 1 ? `${n}` : `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${d}}`);
const fpa = (f) => (f[0] < 0 ? `\\left(${ftex(f)}\\right)` : ftex(f));
const C = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
const isSq = (n) => n >= 0 && Math.round(Math.sqrt(n)) ** 2 === n;
// 答えが枠に入る大きさか（分子・分母とも3けたまで）
const small = (...fs) => fs.every((f) => (Array.isArray(f) ? Math.abs(f[0]) <= 999 && f[1] <= 999 : Math.abs(f) <= 999));

class Form {
  constructor() { this.k = 0; this.ans = {}; this.opts = {}; }
  box(ch) { const l = LBL[this.k++]; this.ans[l] = ch; return `[${l}]`; }
  // 整数：1けたずつ枠、負なら先頭の枠が「−」
  n(v) { need(Number.isInteger(v) && Math.abs(v) <= 999); return (v < 0 ? this.box("−") : "") + [...String(Math.abs(v))].map((c) => this.box(c)).join(""); }
  // 分数（整数なら整数の枠）。符号は先頭の枠
  f([num, den]) { if (den === 1) return this.n(num); return (num < 0 ? this.box("−") : "") + `\\dfrac{${this.n(Math.abs(num))}}{${this.n(den)}}`; }
  // 小数：v は 10^k 倍した整数
  dec(v, k) {
    need(Number.isInteger(v));
    const s = String(Math.abs(v)).padStart(k + 1, "0");
    return (v < 0 ? this.box("−") : "") + [...s.slice(0, -k)].map((c) => this.box(c)).join("") + "." + [...s.slice(-k)].map((c) => this.box(c)).join("");
  }
  // 選ぶ枠：⓪〜 の n 個から i 番
  ch(i, n) { const l = LBL[this.k++]; this.ans[l] = String(i); this.opts[l] = Array.from({ length: n }, (_, j) => String(j)); return `[${l}]`; }
}

// 項の並び [[係数, 文字], ...] → 「2x^2-x+3」
const P = (list) => {
  let s = "";
  for (const [c, v] of list) {
    if (!c) continue;
    const a = Math.abs(c);
    s += (c < 0 ? "-" : s ? "+" : "") + (a === 1 && v ? "" : a) + v;
  }
  return s || "0";
};
const sg = (v) => (v ? (v > 0 ? "+" : "-") + Math.abs(v) : "");
// 符号つきの項：sv(-3, "x") → -3x、sv(1, "x") → +x、sv(0, "x") → なし（sg のあとに文字を続けると、0 のとき文字だけ残る）
const sv = (v, s) => (v ? (v > 0 ? "+" : "-") + (Math.abs(v) === 1 ? "" : Math.abs(v)) + s : "");
const pa = (v) => (v < 0 ? `(${v})` : `${v}`);
const ctex = (a, b) => {
  const im = b === 1 ? "i" : b === -1 ? "-i" : `${b}i`;
  if (a === 0) return b === 0 ? "0" : im;
  return b === 0 ? `${a}` : `${a}${b > 0 ? "+" : "-"}${Math.abs(b) === 1 ? "" : Math.abs(b)}i`;
};
const OV = (s) => `\\overrightarrow{\\mathrm{${s}}}`;
const VA = "\\vec{a}", VB = "\\vec{b}";
// 係数の枠つきの和：最初はそのまま、2つ目から (…) に入れる
const lin = (F, cs, vs) => cs.map((c, i) => (i ? `+\\left(${F.f(c)}\\right)` : F.f(c)) + vs[i]).join("");
const M = (s) => `\\mathrm{${s}}`;

/* ---------- 図（SVG）。色は文字色（currentColor）にそろえ、強調だけ青 ---------- */
const r1 = (n) => Math.round(n * 10) / 10;
const BLUE = "#2f6fd6";
const HI = `stroke="${BLUE}" stroke-width="2.2"`;
const DASH = `stroke-dasharray="4 3" opacity="0.55"`;
const G = {
  svg: (w, h, body, label) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}" font-size="12" fill="none" stroke="currentColor" stroke-width="1.2">${body}</svg>`,
  line: (x1, y1, x2, y2, a = "") => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" ${a}/>`,
  poly: (pts, a = "") => `<polyline points="${pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ")}" ${a}/>`,
  rect: (x, y, w, h, a = "") => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" ${a}/>`,
  circ: (x, y, r, a = "") => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" ${a}/>`,
  text: (x, y, s, anc = "middle", a = "") => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${anc}" fill="currentColor" stroke="none" ${a}>${s}</text>`,
};
const mn = (v) => String(v).replace("-", "−");
// 表：rows[0] が見出し。cw は列の幅
function tableSVG(rows, cw, label) {
  const rh = 26, xs = [1];
  cw.forEach((w) => xs.push(xs[xs.length - 1] + w));
  const W = xs[xs.length - 1] + 1, H = rh * rows.length + 2;
  let b = G.rect(1, 1, W - 2, rh, `fill="${BLUE}" fill-opacity="0.12" stroke="none"`);
  for (let i = 0; i <= rows.length; i++) b += G.line(1, 1 + i * rh, W - 1, 1 + i * rh);
  xs.forEach((x) => (b += G.line(x, 1, x, H - 1)));
  rows.forEach((r, i) => r.forEach((s, j) => (b += G.text((xs[j] + xs[j + 1]) / 2, 1 + i * rh + 17, mn(s), "middle", i === 0 ? 'font-weight="bold"' : ""))));
  return G.svg(W, H, b, label);
}
// y=fn(x) のグラフ（x0〜x1）。marks の x に点線と目盛り
function plotSVG(fn, x0, x1, { w = 300, h = 180, marks = [], label = "グラフ", xl = "x", yl = "y", curve = HI } = {}) {
  const N = 240, pts = [];
  for (let i = 0; i <= N; i++) { const x = x0 + ((x1 - x0) * i) / N; pts.push([x, fn(x)]); }
  let lo = Math.min(0, ...pts.map((p) => p[1])), hi = Math.max(0, ...pts.map((p) => p[1]));
  const pad = (hi - lo) * 0.1 || 1; lo -= pad; hi += pad;
  const L = 22, R = 14, T = 12, B = 22;
  const X = (x) => L + ((x - x0) / (x1 - x0)) * (w - L - R), Y = (y) => T + ((hi - y) / (hi - lo)) * (h - T - B);
  let b = G.line(L - 6, Y(0), w - 4, Y(0)) + G.text(w - 4, Y(0) - 5, xl, "end", 'font-style="italic"');
  if (x0 <= 0 && x1 >= 0) b += G.line(X(0), h - 4, X(0), 4) + G.text(X(0) + 5, 12, yl, "start", 'font-style="italic"') + G.text(X(0) - 4, Y(0) + 13, "O", "end");
  for (const m of marks) b += G.line(X(m), T, X(m), h - B + 4, DASH) + G.text(X(m), Y(0) + (fn(m) > 0 ? 14 : -5) , mn(m), "middle");
  b += G.poly(pts.map(([x, y]) => [X(x), Y(y)]), curve);
  return G.svg(w, h, b, label);
}
// 箱ひげ図：five＝[最小, Q1, 中央値, Q3, 最大]
function boxSVG(five, lo, hi, step, { w = 220, h = 78, label = "箱ひげ図" } = {}) {
  const X = (v) => 12 + ((v - lo) / (hi - lo)) * (w - 24);
  const y0 = 8, y1 = h - 34, my = (y0 + y1) / 2, ay = h - 22;
  let b = G.line(X(lo), ay, X(hi), ay);
  for (let v = lo; v <= hi; v += step) b += G.line(X(v), ay, X(v), ay + 4) + G.text(X(v), ay + 15, v, "middle", 'font-size="10"');
  for (let v = lo; v <= hi; v += step / 2) b += G.line(X(v), y0 - 4, X(v), ay, 'opacity="0.18"');
  const [a, q1, q2, q3, z] = five;
  b += G.line(X(a), my, X(q1), my) + G.line(X(q3), my, X(z), my) + G.line(X(a), y0 + 6, X(a), y1 - 6) + G.line(X(z), y0 + 6, X(z), y1 - 6);
  b += G.rect(X(q1), y0, X(q3) - X(q1), y1 - y0, `fill="${BLUE}" fill-opacity="0.15"`) + G.line(X(q2), y0, X(q2), y1, HI);
  return G.svg(w, h, b, label);
}

const T = [];
const add = (id, u, c, lv, title, gen, kind = "mark") => T.push({ id, u, c, lv, title, gen, kind });

/* =====================================================================
   1. 大問形式（1つの設定で (1)(2)(3)）
   ===================================================================== */

add("xa-bquadmax", "func", "Ⅰ", 4, "［大問］最小値の関数 m(a) と文字定数の範囲", (t, F) => {
  const p = t.ri(1, 3), q = t.ri(1, 6);
  const m2 = 2 * p + q - 4;
  let be;
  if (m2 > 0) be = fr(q + 4, 4 - p);
  else { const D = p * p + 4 * q; need(isSq(D)); be = fr(p + Math.sqrt(D), 2); }
  const al = fr(-q, p), mx = fr(p * p + 4 * q, 4), ax = fr(p, 2);
  const fx = P([[1, "x^2"], [-2, "ax"], [p, "a"], [q, ""]]);
  const mL = P([[p, "a"], [q, ""]]), mC = P([[-1, "a^2"], [p, "a"], [q, ""]]), mR = P([[p - 4, "a"], [q + 4, ""]]);
  const third = m2 > 0
    ? `$0\\le a\\le2$ では $m(a)$ は上に凸で、両はしが $m(0)=${q}>0$、$m(2)=${m2}>0$ なのでつねに正。$a>2$：$${mR}>0$ より $a<${ftex(be)}$`
    : `$a>2$ では $m(a)<m(2)=${m2}\\le0$ で不適。$0\\le a\\le2$：$${mC}>0$、すなわち $${P([[1, "a^2"], [-p, "a"], [-q, ""]])}<0$ を解いて $0\\le a<${ftex(be)}$`;
  return {
    q: `$a$ を実数の定数とし、$f(x)=${fx}$ とする。$0\\le x\\le2$ における $f(x)$ の最小値を $m(a)$ とする。<br>(1) $a>2$ のときの $m(a)$ を $a$ の式で表せ。<br>(2) $a$ がすべての実数を動くとき、$m(a)$ の最大値を求めよ。<br>(3) $0\\le x\\le2$ をみたすすべての $x$ で $f(x)>0$ となるような $a$ の値の範囲を求めよ。`,
    form: `(1) $m(a)=${F.n(p - 4)}a+${F.n(q + 4)}$<br>(2) 最大値 $${F.f(mx)}$<br>(3) $${F.f(al)}<a<${F.f(be)}$`,
    steps: [
      `$f(x)=(x-a)^2${P([[-1, "a^2"], [p, "a"], [q, ""]]).replace(/^(?!-)/, "+")}$ で、軸は $x=a$`,
      `軸の位置で3つに分ける：$a<0$ なら $m(a)=f(0)=${mL}$、$0\\le a\\le2$ なら $m(a)=f(a)=${mC}$、$a>2$ なら $m(a)=f(2)=${mR}$`,
      `(2) $0\\le a\\le2$ で $m(a)=-\\left(a-${ftex(ax)}\\right)^2+${ftex(mx)}$。$a<0$ では増加、$a>2$ では減少するので、最大値は $${ftex(mx)}$（$a=${ftex(ax)}$）`,
      `(3) 条件は「$m(a)>0$」。$a<0$：$${mL}>0$ より $${ftex(al)}<a<0$`,
      third,
      `合わせて $${ftex(al)}<a<${ftex(be)}$`,
    ],
    point: "「範囲のすべての $x$ で $f(x)>0$」は「最小値 $>0$」に言いかえる。最小値は軸と範囲の位置で場合分けし、場合ごとの答えを最後に合わせる。",
    detail: [
      `方針：(3) の「すべての $x$ で正」は、最小値 $m(a)$ が正であることと同じ。だから (1)(2) で $m(a)$ を先に調べておく流れになっている。`,
      `平方完成：$f(x)=(x-a)^2-a^2+${p}a+${q}$。グラフは下に凸、軸は $x=a$。`,
      `場合分け：軸が範囲の左（$a<0$）なら左はし $x=0$ で最小、範囲の中（$0\\le a\\le2$）なら頂点で最小、右（$a>2$）なら右はし $x=2$ で最小。`,
      `(1)：$m(a)=f(2)=4-4a+${p}a+${q}=${mR}$。`,
      `(2)：$m(a)$ をつなげたグラフは、左は傾き $${p}$ の直線、まん中は上に凸の放物線、右は傾き $${p - 4}$ の直線。いちばん高いのは放物線の頂点 $a=${ftex(ax)}$ で、値は $${ftex(mx)}$。`,
      `(3) の左側：$a<0$ で $${mL}>0$ ⇔ $a>${ftex(al)}$。`,
      `(3) の右側：${third}。`,
      `確かめ：$a=${ftex(al)}$ では $f(0)=0$、$a=${ftex(be)}$ では最小値がちょうど $0$ になり、どちらも「$>0$」をみたさないので端は入らない。`,
      `よくあるまちがい：$0\\le a\\le2$ の場合だけで答えを出してしまう。軸が範囲の外にある場合も条件をみたす $a$ がある。`,
    ],
    v: { p, q },
  };
});

add("xa-bseq", "seq", "B", 4, "［大問］漸化式 → 一般項 → 和", (t, F) => {
  const r = t.pick([2, 3]), al = t.ri(-6, 6), c = t.pick([-3, -2, -1, 1, 2, 3]);
  const A = c * (r - 1), a1 = A + al, q = al * (1 - r);
  need(q !== 0 && a1 !== 0);
  return {
    q: `数列 $\\{a_n\\}$ は $a_1=${a1}$、$a_{n+1}=${r}a_n${sg(q)}$ $(n=1,2,3,\\dots)$ をみたす。<br>(1) $a_{n+1}-\\alpha=${r}(a_n-\\alpha)$ と変形できるような定数 $\\alpha$ を求めよ。<br>(2) 一般項 $a_n$ を求めよ。<br>(3) 初項から第 $n$ 項までの和 $S_n$ を求めよ。`,
    form: `(1) $\\alpha=${F.n(al)}$<br>(2) $a_n=${F.n(A)}\\cdot${r}^{n-1}+\\left(${F.n(al)}\\right)$<br>(3) $S_n=${F.n(c)}\\cdot${r}^{n}+\\left(${F.n(al)}\\right)n+\\left(${F.n(-c)}\\right)$`,
    steps: [
      `(1) $\\alpha=${r}\\alpha${sg(q)}$ を解いて $\\alpha=${al}$`,
      `$b_n=a_n-(${al})$ とおくと $b_{n+1}=${r}b_n$、$b_1=${a1}-(${al})=${A}$`,
      `(2) $b_n=${A}\\cdot${r}^{n-1}$ より $a_n=${A}\\cdot${r}^{n-1}${sg(al)}$`,
      `(3) $S_n=\\displaystyle\\sum_{k=1}^{n}${A}\\cdot${r}^{k-1}+${pa(al)}n=\\dfrac{${A}(${r}^n-1)}{${r}-1}${al ? `${sv(al, "n")}` : ""}=${c}\\cdot${r}^n${sg(al)}${al ? "n" : ""}${sg(-c)}$`,
    ],
    point: "$a_{n+1}=pa_n+q$ は、$\\alpha=p\\alpha+q$ の解 $\\alpha$ を引くと等比数列になる。和は「等比数列の和」と「定数 $\\alpha$ の $n$ 個分」に分ける。",
    detail: [
      `方針：$a_{n+1}=${r}a_n${sg(q)}$ は「定数を引くと等比数列」になる形。引く定数 $\\alpha$ を先に求める。`,
      `(1)：$a_{n+1}-\\alpha=${r}(a_n-\\alpha)$ を展開すると $a_{n+1}=${r}a_n-${r - 1}\\alpha$。もとの式と比べて $-${r - 1}\\alpha=${q}$、$\\alpha=${al}$。`,
      `覚え方：$\\alpha$ は、漸化式の $a_{n+1}$ と $a_n$ をどちらも $\\alpha$ に置きかえた式 $\\alpha=${r}\\alpha${sg(q)}$ の解。`,
      `(2)：$b_n=a_n-(${al})$ は初項 $${A}$、公比 $${r}$ の等比数列。$a_n=b_n+(${al})=${A}\\cdot${r}^{n-1}${sg(al)}$。`,
      `確かめ：$n=1$ で $${A}${sg(al)}=${a1}$、$n=2$ で $${A * r}${sg(al)}=${A * r + al}$。漸化式から $a_2=${r}\\cdot${pa(a1)}${sg(q)}=${r * a1 + q}$ と一致。`,
      `(3)：$\\displaystyle\\sum_{k=1}^{n}${A}\\cdot${r}^{k-1}=\\dfrac{${A}(${r}^n-1)}{${r - 1}}=${c}(${r}^n-1)$。定数 $${al}$ を $n$ 個足した分 $${al}n$ を加える。`,
      `よって $S_n=${c}\\cdot${r}^n${al ? `${sv(al, "n")}` : ""}${sg(-c)}$。$n=1$ で $${c * r + al - c}=a_1$ となり合っている。`,
      `よくあるまちがい：等比数列の和で、項数を $n-1$ にしてしまう。$\\sum_{k=1}^{n}r^{k-1}$ は $n$ 項の和。`,
    ],
    v: { r, al, c, a1, q },
  };
});

add("xa-bvec", "vec", "C", 5, "［大問］2直線の交点 → 線分比 → 面積比", (t, F) => {
  const p1 = t.ri(1, 4), q1 = t.ri(1, 4), p2 = t.ri(1, 4), q2 = t.ri(1, 4);
  need(gcd(p1, q1) === 1 && gcd(p2, q2) === 1);
  const u = fr(p1, p1 + q1), w = fr(p2, p2 + q2), den = fsub(fi(1), fmul(u, w));
  const s = fdiv(fmul(u, fsub(fi(1), w)), den), tt = fdiv(fmul(w, fsub(fi(1), u)), den);
  const [m, n] = fdiv(tt, s), ar = fsub(fsub(fi(1), s), tt), k = fdiv(s, u), l = fdiv(tt, w);
  need(small(s, tt, ar) && m <= 99 && n <= 99);
  return {
    q: `$\\triangle${M("OAB")}$ において、辺 $${M("OA")}$ を $${p1}:${q1}$ に内分する点を $${M("P")}$、辺 $${M("OB")}$ を $${p2}:${q2}$ に内分する点を $${M("Q")}$ とし、線分 $${M("AQ")}$ と線分 $${M("BP")}$ の交点を $${M("R")}$ とする。$${OV("OA")}=\\vec{a}$、$${OV("OB")}=\\vec{b}$ とする。<br>(1) $${OV("OR")}$ を $\\vec{a},\\ \\vec{b}$ で表せ。<br>(2) 直線 $${M("OR")}$ と辺 $${M("AB")}$ の交点を $${M("S")}$ とするとき、$${M("AS")}:${M("SB")}$ を求めよ。<br>(3) $\\triangle${M("ABR")}$ の面積は $\\triangle${M("OAB")}$ の面積の何倍か。`,
    form: `(1) $${OV("OR")}=${lin(F, [s, tt], [VA, VB])}$<br>(2) $${M("AS")}:${M("SB")}=${F.n(m)}:${F.n(n)}$<br>(3) $${F.f(ar)}$ 倍`,
    steps: [
      `R は BP 上：$${OV("OR")}=${ftex(u)}k\\vec{a}+(1-k)\\vec{b}$。R は AQ 上：$${OV("OR")}=(1-l)\\vec{a}+${ftex(w)}l\\vec{b}$`,
      `$\\vec{a},\\ \\vec{b}$ は1次独立なので係数を比べて $${ftex(u)}k=1-l$、$1-k=${ftex(w)}l$。解くと $k=${ftex(k)}$、$l=${ftex(l)}$`,
      `(1) $${OV("OR")}=${ftex(s)}\\vec{a}+${ftex(tt)}\\vec{b}$`,
      `(2) $${OV("OS")}=x${OV("OR")}$ とおくと、S は AB 上なので係数の和が1：$x\\left(${ftex(s)}+${ftex(tt)}\\right)=1$。$${OV("OS")}=\\dfrac{${ftex(s)}\\vec{a}+${ftex(tt)}\\vec{b}}{${ftex(fadd(s, tt))}}$ より $${M("AS")}:${M("SB")}=${ftex(tt)}:${ftex(s)}=${m}:${n}$`,
      `(3) $\\triangle${M("OAB")}=1$ とすると $\\triangle${M("OBR")}=${ftex(s)}$、$\\triangle${M("OAR")}=${ftex(tt)}$。$\\triangle${M("ABR")}=1-${ftex(s)}-${ftex(tt)}=${ftex(ar)}$`,
    ],
    point: "交点は「2通りに表して係数比較」。面積は、$\\overrightarrow{\\mathrm{OR}}=s\\vec{a}+t\\vec{b}$ のとき $\\triangle\\mathrm{OBR}:\\triangle\\mathrm{OAB}=s:1$、$\\triangle\\mathrm{OAR}:\\triangle\\mathrm{OAB}=t:1$ と読める。",
    detail: [
      `方針：交点 R を「BP 上の点」「AQ 上の点」の2通りで表し、係数を比べる。これが (2)(3) の土台になる。`,
      `BP 上：$${OV("OP")}=${ftex(u)}\\vec{a}$ なので、$${M("BR")}:${M("RP")}=k:(1-k)$ とおくと $${OV("OR")}=(1-k)\\vec{b}+k\\cdot${ftex(u)}\\vec{a}$。`,
      `AQ 上：$${OV("OQ")}=${ftex(w)}\\vec{b}$ なので、$${M("AR")}:${M("RQ")}=l:(1-l)$ とおくと $${OV("OR")}=(1-l)\\vec{a}+l\\cdot${ftex(w)}\\vec{b}$。`,
      `$\\vec{a}$ と $\\vec{b}$ は平行でなく $\\vec{0}$ でもない（1次独立）ので、係数どうしが等しい。連立方程式を解いて $k=${ftex(k)}$、$l=${ftex(l)}$。`,
      `(1)：$${OV("OR")}=${ftex(s)}\\vec{a}+${ftex(tt)}\\vec{b}$。`,
      `(2)：S は直線 OR 上なので $${OV("OS")}=x${OV("OR")}$、AB 上なので係数の和が1。$x=${ftex(fdiv(fi(1), fadd(s, tt)))}$ となり、$\\vec{b}$ の係数：$\\vec{a}$ の係数 $=${m}:${n}$ がそのまま $${M("AS")}:${M("SB")}$ になる。`,
      `(3)：底辺 OA を共通にすると、$\\triangle${M("OAR")}$ の高さは $\\triangle${M("OAB")}$ の $${ftex(tt)}$ 倍（$\\vec{b}$ の係数）。同じく $\\triangle${M("OBR")}$ は $${ftex(s)}$ 倍。残りが $\\triangle${M("ABR")}$ で $${ftex(ar)}$ 倍。`,
      `よくあるまちがい：(2) で $${M("AS")}:${M("SB")}$ を係数の順そのまま（$\\vec{a}$ の係数：$\\vec{b}$ の係数）にしてしまう。内分点の公式では、A に近いほど $\\vec{a}$ の係数が大きい。`,
    ],
    v: { u, w, p1, q1, p2, q2 },
  };
});

add("xa-bcalc", "diff", "Ⅱ", 4, "［大問］3次関数の接線 → もう1つの共有点 → 面積", (t, F) => {
  const p = t.ri(-3, 3), q = t.ri(-4, 4), r = t.ri(-3, 3), a = t.ri(-2, 2);
  const b = -p - 2 * a;
  need(b !== a);
  const m = 3 * a * a + 2 * p * a + q, fa = a ** 3 + p * a * a + q * a + r, n = fa - m * a;
  need(m !== 0 && Math.abs(n) <= 99 && Math.abs(m) <= 99);
  const S = fr((a - b) ** 4, 12);
  need(small(S));
  const fx = P([[1, "x^3"], [p, "x^2"], [q, "x"], [r, ""]]);
  const lo = Math.min(a, b), hi = Math.max(a, b);
  return {
    q: `$f(x)=${fx}$ とし、曲線 $C:y=f(x)$ 上の点 $${M("P")}(${a},\\ ${fa})$ における接線を $\\ell$ とする。<br>(1) $\\ell$ の方程式を求めよ。<br>(2) $C$ と $\\ell$ の共有点のうち、$${M("P")}$ 以外の点の $x$ 座標を求めよ。<br>(3) $C$ と $\\ell$ で囲まれた部分の面積 $S$ を求めよ。`,
    form: `(1) $y=${F.n(m)}x+\\left(${F.n(n)}\\right)$<br>(2) $x=${F.n(b)}$<br>(3) $S=${F.f(S)}$`,
    steps: [
      `$f'(x)=${P([[3, "x^2"], [2 * p, "x"], [q, ""]])}$、$f'(${a})=${m}$`,
      `(1) $y-${pa(fa)}=${m}(x-${pa(a)})$ より $y=${P([[m, "x"], [n, ""]])}$`,
      `(2) $f(x)-(${P([[m, "x"], [n, ""]])})=(x-${pa(a)})^2(x-${pa(b)})$（接点で2重解）。よって $x=${b}$`,
      `(3) $${lo}\\le x\\le${hi}$ で囲まれる。$S=\\displaystyle\\int_{${lo}}^{${hi}}\\left|(x-${pa(a)})^2(x-${pa(b)})\\right|dx=\\dfrac{(${hi}-${pa(lo)})^4}{12}=${ftex(S)}$`,
    ],
    point: "接線との差 $f(x)-\\ell$ は、接点 $x=a$ を2重解にもつ。3次の係数が1なら $(x-a)^2(x-b)$ で、$x^2$ の係数を比べると $2a+b=-p$。面積は $\\dfrac{|b-a|^4}{12}$。",
    detail: [
      `方針：接線を出したら、曲線との差をとる。接点では「重なって接する」ので、差の式は $(x-${pa(a)})^2$ で割り切れる。`,
      `(1)：$f'(x)=${P([[3, "x^2"], [2 * p, "x"], [q, ""]])}$ より傾き $f'(${a})=${m}$。点 $(${a},\\ ${fa})$ を通るので $y=${m}(x-${pa(a)})+${pa(fa)}=${P([[m, "x"], [n, ""]])}$。`,
      `(2)：$f(x)-(${P([[m, "x"], [n, ""]])})$ は $x^3$ の係数1の3次式で、$(x-${pa(a)})^2$ を因数にもつ。残りを $(x-b)$ とおき、$x^2$ の係数を比べると $-2\\cdot${pa(a)}-b=${p}$、$b=${b}$。`,
      `確かめ：解と係数の関係（3つの解 $${a},\\ ${a},\\ b$ の和 $=-${pa(p)}$）でも $b=${b}$。`,
      `(3)：$${lo}\\le x\\le${hi}$ で、$(x-${pa(a)})^2\\ge0$、$(x-${pa(b)})$ の符号は一定なので、上下が入れかわらない。`,
      `公式 $\\displaystyle\\int_{\\alpha}^{\\beta}(x-\\alpha)^2(\\beta-x)\\,dx=\\dfrac{(\\beta-\\alpha)^4}{12}$ を使うと、$S=\\dfrac{${hi - lo}^4}{12}=${ftex(S)}$。`,
      `よくあるまちがい：(2) で $f(x)=\\ell$ をそのまま3次方程式として解こうとして、因数分解で迷う。接点の $x$ 座標が2重解とわかっているので、組立除法で $(x-${pa(a)})$ を2回くくればよい。`,
    ],
    v: { p, q, r, a },
  };
});

add("xa-bprob", "prob", "A", 4, "［大問］袋の選び方で場合分け → 条件付き確率 → 期待値", (t, F) => {
  const k = t.ri(1, 5), r1 = t.ri(2, 5), w1 = t.ri(1, 4), r2 = t.ri(2, 5), w2 = t.ri(1, 4);
  need(r1 !== r2 || w1 !== w2);
  const n1 = r1 + w1, n2 = r2 + w2;
  const e1 = fr(k * C(r1, 2), 6 * C(n1, 2)), e2 = fr((6 - k) * C(r2, 2), 6 * C(n2, 2));
  const P2 = fadd(e1, e2), cond = fdiv(e1, P2);
  const EA = fr(2 * r1, n1), EB = fr(2 * r2, n2);
  const EX = fadd(fmul(fr(k, 6), EA), fmul(fr(6 - k, 6), EB));
  need(small(P2, cond, EX));
  const die = k === 1 ? "1の目" : `${k}以下の目`;
  return {
    q: `袋 A には赤玉 ${r1} 個と白玉 ${w1} 個、袋 B には赤玉 ${r2} 個と白玉 ${w2} 個が入っている。さいころを1回投げ、${die}が出たら袋 A から、それ以外の目が出たら袋 B から、玉を同時に2個取り出す。取り出した赤玉の個数を $X$ とする。<br>(1) $X=2$ となる確率を求めよ。<br>(2) $X=2$ であったとき、取り出した袋が A である条件付き確率を求めよ。<br>(3) $X$ の期待値を求めよ。`,
    form: `(1) $${F.f(P2)}$<br>(2) $${F.f(cond)}$<br>(3) $E(X)=${F.f(EX)}$`,
    steps: [
      `A から2個とも赤：$\\dfrac{\\nCr{${r1}}{2}}{\\nCr{${n1}}{2}}=${ftex(fr(C(r1, 2), C(n1, 2)))}$、B から：$\\dfrac{\\nCr{${r2}}{2}}{\\nCr{${n2}}{2}}=${ftex(fr(C(r2, 2), C(n2, 2)))}$`,
      `(1) $\\dfrac{${k}}{6}\\cdot${ftex(fr(C(r1, 2), C(n1, 2)))}+\\dfrac{${6 - k}}{6}\\cdot${ftex(fr(C(r2, 2), C(n2, 2)))}=${ftex(e1)}+${ftex(e2)}=${ftex(P2)}$`,
      `(2) $\\dfrac{P(\\text{A かつ } X=2)}{P(X=2)}=${ftex(e1)}\\div${ftex(P2)}=${ftex(cond)}$`,
      `(3) 袋 A から2個取るとき赤玉の個数の期待値は $2\\cdot\\dfrac{${r1}}{${n1}}=${ftex(EA)}$、B では $${ftex(EB)}$`,
      `$E(X)=\\dfrac{${k}}{6}\\cdot${ftex(EA)}+\\dfrac{${6 - k}}{6}\\cdot${ftex(EB)}=${ftex(EX)}$`,
    ],
    point: "最初に「どちらの袋か」で場合分けし、各場合の確率に袋を選ぶ確率をかけて足す。条件付き確率は「その場合の分 ÷ 全体」。",
    detail: [
      `方針：袋が A か B かで結果の確率が変わるので、まず袋で場合分けする（乗法定理と加法定理）。`,
      `袋 A を選ぶ確率は $\\dfrac{${k}}{6}$、袋 B は $\\dfrac{${6 - k}}{6}$。`,
      `(1)：A から2個とも赤の確率は $\\dfrac{\\nCr{${r1}}{2}}{\\nCr{${n1}}{2}}=\\dfrac{${C(r1, 2)}}{${C(n1, 2)}}$、B からは $\\dfrac{${C(r2, 2)}}{${C(n2, 2)}}$。袋の確率をかけて足すと $${ftex(P2)}$。`,
      `(2)：「X=2 になった」ことがわかったうえで A だった確率。$P_{X=2}(\\text{A})=\\dfrac{P(\\text{A かつ } X=2)}{P(X=2)}=\\dfrac{${ftex(e1)}}{${ftex(P2)}}=${ftex(cond)}$。`,
      `(3)：袋を決めたあとの期待値は、1個目・2個目それぞれが赤である確率 $\\dfrac{r}{n}$ の和（期待値の和の性質）で $\\dfrac{2r}{n}$。A では $${ftex(EA)}$、B では $${ftex(EB)}$。`,
      `それを袋を選ぶ確率で重みづけして足す：$E(X)=${ftex(EX)}$。`,
      `確かめ：$P(X=0),\\,P(X=1),\\,P(X=2)$ を全部出して $0\\cdot P(X=0)+1\\cdot P(X=1)+2\\cdot P(X=2)$ を計算しても同じ値になる。`,
      `よくあるまちがい：(2) で袋 A の中だけの確率 $${ftex(fr(C(r1, 2), C(n1, 2)))}$ を答えてしまう。「X=2 だった」が条件で、求めるのは「袋が A」の確率。`,
    ],
    v: { k, r1, w1, r2, w2 },
  };
});

add("xa-bint", "intg", "A", 4, "［大問］1次不定方程式 → 正の解の個数 → 積の最大", (t, F) => {
  const a = t.ri(3, 9), b = t.ri(2, 9);
  need(a !== b && gcd(a, b) === 1);
  const c = t.ri(a + b + 1, 150);
  const sols = [];
  for (let x = 1; a * x < c; x++) if ((c - a * x) % b === 0) sols.push([x, (c - a * x) / b]);
  need(sols.length >= 2 && sols.length <= 9);
  const [x0, y0] = sols[0], N = sols.length;
  const best = sols.reduce((m, [x, y]) => (x * y > m[0] * m[1] ? [x, y] : m), sols[0]);
  const PM = best[0] * best[1];
  need(PM <= 999);
  return {
    q: `$x,\\ y$ を整数とする方程式 $${a}x+${b}y=${c}$ について考える。<br>(1) $x,\\ y$ がともに正の整数である解のうち、$x$ が最小のものを求めよ。<br>(2) $x,\\ y$ がともに正の整数である解は何組あるか。<br>(3) (2) の解のうち、積 $xy$ の最大値を求めよ。`,
    form: `(1) $(x,\\ y)=(${F.n(x0)},\\ ${F.n(y0)})$<br>(2) $${F.n(N)}$ 組<br>(3) $${F.n(PM)}$`,
    steps: [
      `$${a}x=${c}-${b}y$ と見て、$x=1,2,\\dots$ と順に調べると $(x,y)=(${x0},${y0})$ が最初の正の解`,
      `$${a}(x-${x0})=-${b}(y-${y0})$。$${a}$ と $${b}$ は互いに素なので $x=${x0}+${b}k$、$y=${y0}-${a}k$（$k$ は整数）`,
      `(2) $y>0$ より $${y0}-${a}k>0$、$k\\ge0$。$k=0,1,\\dots,${N - 1}$ の $${N}$ 組`,
      `(3) $xy=(${x0}+${b}k)(${y0}-${a}k)$ は $k$ の上に凸な2次式。$k=0\\sim${N - 1}$ を比べて最大は $(x,y)=(${best[0]},${best[1]})$ のとき $${PM}$`,
    ],
    point: "1つの解を見つけたら、引き算して「$a(x-x_0)=-b(y-y_0)$」。$a,\\,b$ が互いに素なら $x-x_0$ は $b$ の倍数になり、一般解が書ける。",
    detail: [
      `方針：まず1組の整数解を見つけ、もとの式から引いて一般解を作る。正の条件は $k$ の範囲に直す。`,
      `(1)：$x=1,2,3,\\dots$ を代入して $${c}-${a}x$ が $${b}$ で割り切れて正になる最初の $x$ を探す。$x=${x0}$ で $y=${y0}$。`,
      `一般解：$${a}x+${b}y=${c}$ と $${a}\\cdot${x0}+${b}\\cdot${y0}=${c}$ を引くと $${a}(x-${x0})=-${b}(y-${y0})$。`,
      `$${a}$ と $${b}$ は互いに素なので、$x-${x0}$ は $${b}$ の倍数。$x=${x0}+${b}k$ とおくと $y=${y0}-${a}k$。`,
      `(2)：$x>0$ から $k\\ge0$（$x_0$ が最小なので）、$y>0$ から $k<\\dfrac{${y0}}{${a}}$。整数 $k$ は $0$ から $${N - 1}$ までの $${N}$ 個。`,
      `(3)：$xy=(${x0}+${b}k)(${y0}-${a}k)$ は上に凸の2次関数なので、頂点に近い整数 $k$ で最大。候補を調べて $(x,y)=(${best[0]},${best[1]})$、$xy=${PM}$。`,
      `確かめ：$${a}\\cdot${best[0]}+${b}\\cdot${best[1]}=${a * best[0] + b * best[1]}$ でもとの式をみたす。`,
      `よくあるまちがい：一般解の $x$ と $y$ の増え方を逆にする（$x$ は $${b}$ ずつ、$y$ は $${a}$ ずつ変わる）。`,
    ],
    v: { a, b, c },
  };
});

add("xa-btrig", "trig", "Ⅱ", 4, "［大問］おきかえて2次関数 → 最大・最小 → 解の個数", (t, F) => {
  const b = t.ri(-5, 5), c = t.ri(-2, 2);
  need(b !== 0);
  const fs = (s) => fadd(fadd(fmul(fi(-2), fmul(s, s)), fmul(fi(b), s)), fi(1 + c));
  const smx = Math.abs(b) <= 4 ? fr(b, 4) : fi(Math.sign(b));
  const mx = fs(smx), mnv = -1 + c - Math.abs(b);
  const f1 = c + b - 1, fm1 = c - b - 1;
  const cand = [];
  for (let k = mnv + 1; fcmp(fi(k), mx) < 0; k++) if (k !== f1 && k !== fm1) cand.push(k);
  need(cand.length);
  const k = t.pick(cand);
  const D = b * b - 8 * (k - 1 - c);
  let cnt = 0;
  for (const sg2 of [1, -1]) { const s = (b + sg2 * Math.sqrt(D)) / 4; if (s > -1 && s < 1) cnt += 2; }
  need(small(mx));
  const yt = P([[1, "\\cos2\\theta"], [b, "\\sin\\theta"], [c, ""]]);
  return {
    q: `$0\\le\\theta<2\\pi$ のとき、$y=${yt}$ について考える。<br>(1) $\\sin\\theta=s$ とおき、$y$ を $s$ の式で表せ。<br>(2) $y$ の最大値と最小値を求めよ。<br>(3) 方程式 $${yt}=${k}$ の解 $\\theta$ の個数を求めよ。`,
    form: `(1) $y=-2s^2+\\left(${F.n(b)}\\right)s+\\left(${F.n(1 + c)}\\right)$<br>(2) 最大値 $${F.f(mx)}$、最小値 $${F.n(mnv)}$<br>(3) $${F.n(cnt)}$ 個`,
    steps: [
      `(1) $\\cos2\\theta=1-2\\sin^2\\theta$ より $y=${P([[-2, "s^2"], [b, "s"], [1 + c, ""]])}$、$-1\\le s\\le1$`,
      `$y=-2\\left(s-${fpa(fr(b, 4))}\\right)^2+${ftex(fadd(fi(1 + c), fr(b * b, 8)))}$。軸 $s=${ftex(fr(b, 4))}$`,
      `(2) ${Math.abs(b) <= 4 ? `軸が $-1\\le s\\le1$ にあるので最大値は頂点の $${ftex(mx)}$` : `軸が範囲の外なので最大値は $s=${Math.sign(b)}$ での $${ftex(mx)}$`}。最小値は軸から遠い $s=${b > 0 ? -1 : 1}$ で $${mnv}$`,
      `(3) $${P([[-2, "s^2"], [b, "s"], [1 + c, ""]])}=${k}$ の解 $s$ を $-1<s<1$ でさがす。$-1<s<1$ の $s$ 1つにつき $\\theta$ は2つ`,
      `$s$ の解は範囲内に $${cnt / 2}$ 個あるので、$\\theta$ は $${cnt}$ 個`,
    ],
    point: "$\\sin\\theta=s$ とおいたら必ず $-1\\le s\\le1$ を書く。解の個数は、$-1<s<1$ の $s$ 1つで $\\theta$ が2つ、$s=\\pm1$ なら1つ、と対応を数える。",
    detail: [
      `方針：$\\cos2\\theta$ と $\\sin\\theta$ がまざるので、2倍角の公式で $\\sin\\theta$ だけの式にして2次関数にする。`,
      `(1)：$\\cos2\\theta=1-2s^2$ を代入して $y=${P([[-2, "s^2"], [b, "s"], [1 + c, ""]])}$。$\\theta$ が $0\\le\\theta<2\\pi$ を動くと、$s$ は $-1\\le s\\le1$ を動く。`,
      `平方完成：$y=-2\\left(s-${fpa(fr(b, 4))}\\right)^2+${ftex(fadd(fi(1 + c), fr(b * b, 8)))}$。上に凸で、軸は $s=${ftex(fr(b, 4))}$。`,
      `(2)：${Math.abs(b) <= 4 ? "軸が範囲内なので頂点で最大" : "軸が範囲より外なので、軸に近いはしで最大"}。最大値 $${ftex(mx)}$。最小値は軸から遠いはし $s=${b > 0 ? -1 : 1}$ で $${mnv}$。`,
      `(3)：グラフ $Y=${P([[-2, "s^2"], [b, "s"], [1 + c, ""]])}$（$-1\\le s\\le1$）と直線 $Y=${k}$ の共有点を見る。はしの値は $s=1$ で $${f1}$、$s=-1$ で $${fm1}$。`,
      `共有点の $s$ は $-1<s<1$ に $${cnt / 2}$ 個。$\\sin\\theta=s$（$-1<s<1$）をみたす $\\theta$ は $0\\le\\theta<2\\pi$ に2つずつあるので、合計 $${cnt}$ 個。`,
      `よくあるまちがい：$s$ の解の個数をそのまま答えてしまう。$s$ と $\\theta$ は1対1ではない。`,
    ],
    v: { b, c, k },
  };
});

add("xa-bexplog", "func", "Ⅱ", 4, "［大問］指数関数をおきかえ → 最小・最大 → 解の個数の条件", (t, F) => {
  const x1 = t.pick([-1, 0]), x2 = t.pick([2, 3]);
  const L = t.ri(0, x2), a = 2 ** L;
  const t1 = fr(2 ** (x1 + 1), 2), t2 = fi(2 ** x2);
  const g = (tt) => fsub(fmul(tt, tt), fmul(fi(2 * a), tt));
  const ge1 = g(t1), ge2 = g(t2);
  const big = fcmp(ge1, ge2) >= 0 ? ge1 : ge2, xb = fcmp(ge1, ge2) >= 0 ? x1 : x2;
  need(fcmp(ge1, ge2) !== 0);
  const Mv = t.ri(1, 30), kv = fsub(fi(Mv), big);
  need(small(kv));
  const yt = `4^x-${2 * a}\\cdot2^x+k`;
  return {
    q: `$k$ を定数とし、$y=${yt}$ とする。<br>(1) $${x1}\\le x\\le${x2}$ における $y$ の最小値を $k$ を用いて表せ。また、そのときの $x$ の値を求めよ。<br>(2) $${x1}\\le x\\le${x2}$ における $y$ の最大値が $${Mv}$ となるような $k$ の値を求めよ。<br>(3) $x$ がすべての実数を動くとき、方程式 $y=0$ が異なる2つの実数解をもつような $k$ の値の範囲を求めよ。`,
    form: `(1) 最小値 $k-${F.n(a * a)}$（$x=${F.n(L)}$ のとき）<br>(2) $k=${F.f(kv)}$<br>(3) $${F.n(0)}<k<${F.n(a * a)}$`,
    steps: [
      `$2^x=t$ とおくと $y=t^2-${2 * a}t+k=(t-${a})^2+k-${a * a}$。$${x1}\\le x\\le${x2}$ では $${ftex(t1)}\\le t\\le${ftex(t2)}$`,
      `(1) $t=${a}$（$x=${L}$）は範囲内なので最小値 $k-${a * a}$`,
      `(2) はしの値：$t=${ftex(t1)}$ で $k${ftex(ge1).startsWith("-") ? "" : "+"}${ftex(ge1)}$、$t=${ftex(t2)}$ で $k${ftex(ge2).startsWith("-") ? "" : "+"}${ftex(ge2)}$。軸から遠い $x=${xb}$ で最大。$k${ftex(big).startsWith("-") ? "" : "+"}${ftex(big)}=${Mv}$ より $k=${ftex(kv)}$`,
      `(3) $x$ と $t\\,(>0)$ は1対1なので、$t^2-${2 * a}t+k=0$ が異なる2つの正の解をもつ条件を考える`,
      `判別式 $\\dfrac{D}{4}=${a * a}-k>0$、軸 $t=${a}>0$、$t=0$ での値 $k>0$。よって $0<k<${a * a}$`,
    ],
    point: "$2^x=t$ とおいたら、$t$ の範囲（つねに $t>0$）を書く。$x$ と $t$ は1対1なので、$x$ の解の個数は「正の $t$ の解の個数」と同じ。",
    detail: [
      `方針：$4^x=(2^x)^2$ なので、$2^x=t$ とおくと $t$ の2次関数になる。範囲つきの2次関数の最大・最小と、解の配置の問題に言いかえる。`,
      `おきかえ：$y=t^2-${2 * a}t+k=(t-${a})^2+k-${a * a}$。$2^x$ は増加関数なので、$${x1}\\le x\\le${x2}$ のとき $${ftex(t1)}\\le t\\le${ftex(t2)}$。`,
      `(1)：軸 $t=${a}$ が範囲内なので、頂点で最小。最小値 $k-${a * a}$、そのとき $2^x=${a}$ より $x=${L}$。`,
      `(2)：下に凸なので最大は範囲のはし。$t=${ftex(t1)}$ と $t=${ftex(t2)}$ のうち、軸 $t=${a}$ から遠い方が大きい。最大値 $k${ftex(big).startsWith("-") ? "" : "+"}${ftex(big)}$ が $${Mv}$ なので $k=${ftex(kv)}$。`,
      `(3)：$t=2^x$ は $t>0$ の値をちょうど1回ずつとるので、「$x$ の異なる2解」⇔「$t$ の異なる2つの正の解」。`,
      `2つの正の解の条件は、判別式 $>0$、軸 $>0$、$f(0)>0$ の3つ。$${a * a}-k>0$、$${a}>0$、$k>0$ より $0<k<${a * a}$。`,
      `よくあるまちがい：(3) で判別式だけを使い $k<${a * a}$ と答える。$k\\le0$ だと $t$ の解の1つが0以下になり、$x$ の解にならない。`,
    ],
    v: { a, x1, x2, Mv },
  };
});

add("xa-bcircle", "fig", "Ⅱ", 5, "［大問］円の外の点からの接線 → 接点を通る直線 → 三角形の面積", (t, F) => {
  const [L, r, tl] = t.pick([[5, 3, 4], [5, 4, 3], [10, 6, 8], [10, 8, 6], [15, 12, 9]]);
  const PTS = { 5: [[3, 4], [4, 3]], 10: [[6, 8], [8, 6]], 15: [[9, 12], [12, 9]] };
  let [p, q] = t.pick(PTS[L]);
  p *= t.pick([1, -1]); q *= t.pick([1, -1]);
  const area = fr(r * tl ** 3, L * L), dist = fr(r * r, L), half = fr(r * tl, L);
  need(small(area));
  return {
    q: `円 $C:x^2+y^2=${r * r}$ と点 $${M("P")}(${p},\\ ${q})$ がある。$${M("P")}$ から $C$ に引いた2本の接線の接点を $${M("T_1")},\\ ${M("T_2")}$ とする。<br>(1) 線分 $${M("PT_1")}$ の長さを求めよ。<br>(2) 直線 $${M("T_1T_2")}$ の方程式を求めよ。<br>(3) $\\triangle${M("PT_1T_2")}$ の面積を求めよ。`,
    form: `(1) $${F.n(tl)}$<br>(2) $${F.n(p)}x+\\left(${F.n(q)}\\right)y=${F.n(r * r)}$<br>(3) $${F.f(area)}$`,
    steps: [
      `(1) $${M("OP")}=\\sqrt{${p * p}+${q * q}}=${L}$。$\\angle${M("OT_1P")}=90^\\circ$ より $${M("PT_1")}=\\sqrt{${L}^2-${r}^2}=${tl}$`,
      `(2) 接点を $(x_1,y_1)$ とすると接線は $x_1x+y_1y=${r * r}$。これが P を通るので $${p}x_1${sv(q, "y_1")}=${r * r}$`,
      `T₁、T₂ の座標はどちらも $${p}x${sv(q, "y")}=${r * r}$ をみたすので、これが直線 T₁T₂`,
      `(3) O から直線 T₁T₂ までの距離は $\\dfrac{${r * r}}{${L}}=${ftex(dist)}$、P から直線までの距離は $${L}-${ftex(dist)}=${ftex(fsub(fi(L), dist))}$`,
      `$${M("T_1T_2")}=2\\sqrt{${r * r}-\\left(${ftex(dist)}\\right)^2}=${ftex(fmul(fi(2), half))}$。面積 $=\\dfrac12\\cdot${ftex(fmul(fi(2), half))}\\cdot${ftex(fsub(fi(L), dist))}=${ftex(area)}$`,
    ],
    point: "円 $x^2+y^2=r^2$ の外の点 $(p,q)$ から引いた2接線の接点を通る直線は $px+qy=r^2$。接点を求めずに、「どちらの接点もみたす1次式」で直線を決める。",
    detail: [
      `方針：接点の座標をまともに求めると計算が重い。(2) は「2つの接点が同じ1次方程式をみたす」ことを使い、(3) は距離だけで面積を出す。`,
      `(1)：半径と接線は垂直なので、$\\triangle${M("OT_1P")}$ は直角三角形。$${M("PT_1")}^2=${M("OP")}^2-r^2=${L * L}-${r * r}=${tl * tl}$。`,
      `(2)：円上の点 $(x_1,y_1)$ における接線は $x_1x+y_1y=${r * r}$。P を通るので $${p}x_1${sv(q, "y_1")}=${r * r}$。`,
      `この式は「点 $(x_1,y_1)$ が直線 $${p}x${sv(q, "y")}=${r * r}$ 上にある」と読める。T₁ も T₂ もこれをみたし、2点を通る直線は1本だけなので、これが直線 T₁T₂。`,
      `(3)：O から直線までの距離 $\\dfrac{|0+0-${r * r}|}{\\sqrt{${p * p}+${q * q}}}=${ftex(dist)}$。直線 T₁T₂ は OP に垂直なので、P までの距離は $${L}-${ftex(dist)}=${ftex(fsub(fi(L), dist))}$。`,
      `弦の半分：$\\sqrt{${r * r}-\\left(${ftex(dist)}\\right)^2}=${ftex(half)}$。底辺 $${ftex(fmul(fi(2), half))}$、高さ $${ftex(fsub(fi(L), dist))}$ で面積 $${ftex(area)}$。`,
      `別の見方：直角三角形 $${M("OT_1P")}$ で、T₁ から OP に下ろした垂線の長さが弦の半分。$\\dfrac{${r}\\cdot${tl}}{${L}}=${ftex(half)}$ と同じ値になる。`,
      `よくあるまちがい：(2) で接線の方程式 $${p}x${sv(q, "y")}=${r * r}$ を「P における接線」と考えてしまう。P は円の外の点なので、これは接線ではなく接点を通る直線（極線）。`,
    ],
    v: { p, q, r },
  };
});

add("xa-bvol", "integ", "Ⅲ", 5, "［大問］放物線と直線の面積 → x軸・y軸まわりの回転体", (t, F) => {
  const a = t.ri(1, 3), m = t.ri(1, 4);
  const S = fr(m ** 3, 6 * a * a), Vx = fr(2 * m ** 5, 15 * a ** 3), Vy = fr(m ** 4, 6 * a ** 3);
  need(small(S, Vx, Vy));
  const xe = fr(m, a), par = a === 1 ? "x^2" : `${a}x^2`, ln = m === 1 ? "x" : `${m}x`;
  return {
    q: `放物線 $y=${par}$ と直線 $y=${ln}$ で囲まれた部分を $D$ とする。<br>(1) $D$ の面積 $S$ を求めよ。<br>(2) $D$ を $x$ 軸のまわりに1回転してできる立体の体積 $V_x$ を求めよ。<br>(3) $D$ を $y$ 軸のまわりに1回転してできる立体の体積 $V_y$ を求めよ。`,
    form: `(1) $S=${F.f(S)}$<br>(2) $V_x=${F.f(Vx)}\\pi$<br>(3) $V_y=${F.f(Vy)}\\pi$`,
    steps: [
      `交点：$${par}=${ln}$ より $x=0,\\ ${ftex(xe)}$`,
      `(1) $S=\\displaystyle\\int_0^{${ftex(xe)}}(${ln}-${par})\\,dx=\\dfrac{${a}}{6}\\left(${ftex(xe)}\\right)^3=${ftex(S)}$`,
      `(2) $V_x=\\pi\\displaystyle\\int_0^{${ftex(xe)}}\\left\\{(${ln})^2-(${par})^2\\right\\}dx=\\pi\\left[\\dfrac{${m * m}}{3}x^3-\\dfrac{${a * a}}{5}x^5\\right]_0^{${ftex(xe)}}=${ftex(Vx)}\\pi$`,
      `(3) $y$ 軸まわり：$V_y=2\\pi\\displaystyle\\int_0^{${ftex(xe)}}x(${ln}-${par})\\,dx=2\\pi\\left[\\dfrac{${m}}{3}x^3-\\dfrac{${a}}{4}x^4\\right]_0^{${ftex(xe)}}=${ftex(Vy)}\\pi$`,
    ],
    point: "x軸まわりは「外側の円 − 内側の円」（ドーナツ型の断面）。y軸まわりは $y$ で積分しても、バームクーヘン型 $2\\pi\\int x\\,(\\text{高さ})\\,dx$ で $x$ のまま積分してもよい。",
    detail: [
      `方針：まず交点で積分の範囲を決める。面積と2つの体積は、同じ範囲で被積分関数だけが変わる。`,
      `交点：$${par}=${ln}$ ⇔ $x(${a === 1 ? "x" : `${a}x`}-${m})=0$ より $x=0,\\ ${ftex(xe)}$。この間では直線が上。`,
      `(1)：$\\displaystyle\\int_0^{\\beta}a x(\\beta-x)\\,dx=\\dfrac{a}{6}\\beta^3$（$\\beta=${ftex(xe)}$）を使うと $S=${ftex(S)}$。`,
      `(2)：$x$ 軸に垂直に切ると断面はドーナツ形で、外の半径 $${ln}$、内の半径 $${par}$。面積 $\\pi\\{(${ln})^2-(${par})^2\\}$ を積分する。`,
      `計算：$\\pi\\left(\\dfrac{${m * m}}{3}\\beta^3-\\dfrac{${a * a}}{5}\\beta^5\\right)$ に $\\beta=${ftex(xe)}$ を代入して $${ftex(Vx)}\\pi$。`,
      `(3)：$y$ 軸のまわりでは、幅 $dx$ の細い帯（高さ $${ln}-${par}$）が半径 $x$ の円筒になる。体積 $2\\pi x(${ln}-${par})\\,dx$ を足し合わせる。`,
      `計算：$2\\pi\\left(\\dfrac{${m}}{3}\\beta^3-\\dfrac{${a}}{4}\\beta^4\\right)=${ftex(Vy)}\\pi$。`,
      `確かめ（y で積分）：$x=\\dfrac{y}{${m}}$ と $x=\\sqrt{\\dfrac{y}{${a}}}$ の間を回すと、$\\pi\\displaystyle\\int_0^{${ftex(fmul(fi(m), xe))}}\\left(\\dfrac{y}{${a}}-\\dfrac{y^2}{${m * m}}\\right)dy$ となり、同じ値になる。`,
      `よくあるまちがい：(2) で $\\pi\\int(${ln}-${par})^2dx$ と、差を2乗してしまう。2乗してから引く。`,
    ],
    v: { a, m },
  };
});

add("xa-blim", "seq", "Ⅲ", 4, "［大問］部分分数で和 → 極限 → 誤差が小さくなる n", (t, F) => {
  const p = t.ri(1, 3), c = t.ri(1, 12), Tt = t.pick([10, 20, 50, 100]);
  const A = fr(c, p);
  let H = fi(0);
  for (let j = 1; j <= p; j++) H = fadd(H, fr(1, j));
  const Lm = fmul(A, H);
  // Lm - S_n = A * Σ_{j=1..p} 1/(n+j) < 1/T となる最小の n（交差しないかけ算で比べる）
  const gap = (n) => { let num = 0, den = 1; for (let j = 1; j <= p; j++) den *= n + j; for (let j = 1; j <= p; j++) num += den / (n + j); return [A[0] * num, A[1] * den]; };
  let N = 1;
  while (Tt * gap(N)[0] >= gap(N)[1]) { N++; need(N <= 999); }
  need(small(A, Lm) && N >= 2);
  const term = `\\dfrac{${c}}{k(k+${p})}`;
  const tail = Array.from({ length: p }, (_, j) => `\\dfrac{1}{n+${j + 1}}`).join("+");
  return {
    q: `$S_n=\\displaystyle\\sum_{k=1}^{n}${term}$ とする。<br>(1) $${term}=A\\left(\\dfrac1k-\\dfrac1{k+${p}}\\right)$ をみたす定数 $A$ を求めよ。<br>(2) $\\displaystyle\\lim_{n\\to\\infty}S_n$ を求めよ。<br>(3) $\\displaystyle\\lim_{n\\to\\infty}S_n-S_n<\\dfrac{1}{${Tt}}$ となる最小の自然数 $n$ を求めよ。`,
    form: `(1) $A=${F.f(A)}$<br>(2) $${F.f(Lm)}$<br>(3) $n=${F.n(N)}$`,
    steps: [
      `(1) $\\dfrac1k-\\dfrac1{k+${p}}=\\dfrac{${p}}{k(k+${p})}$ なので $A=${ftex(A)}$`,
      `和をとると、まん中の項が消えて $S_n=${ftex(A)}\\left(${Array.from({ length: p }, (_, j) => (j ? `\\dfrac1{${j + 1}}` : "1")).join("+")}-${p > 1 ? `\\left(${tail}\\right)` : tail}\\right)$`,
      `(2) $n\\to\\infty$ で $\\dfrac1{n+j}\\to0$ より $\\lim S_n=${ftex(A)}\\cdot${ftex(H)}=${ftex(Lm)}$`,
      `(3) $\\lim S_n-S_n=${ftex(A)}\\left(${tail}\\right)$ は $n$ について減少。$n=${N - 1}$ では $\\dfrac1{${Tt}}$ 以上、$n=${N}$ で初めて $\\dfrac1{${Tt}}$ より小さい`,
    ],
    point: "$\\dfrac{1}{k(k+p)}=\\dfrac1p\\left(\\dfrac1k-\\dfrac1{k+p}\\right)$ と分けると、和は「はじめの $p$ 個」と「終わりの $p$ 個」だけが残る（望遠鏡和）。",
    detail: [
      `方針：分数の積の形は部分分数に分けると、となりどうしが打ち消し合う。残る項を書き出せば和も極限もわかる。`,
      `(1)：$\\dfrac1k-\\dfrac1{k+${p}}=\\dfrac{(k+${p})-k}{k(k+${p})}=\\dfrac{${p}}{k(k+${p})}$。よって $A=\\dfrac{${c}}{${p}}=${ftex(A)}$。`,
      `和：$\\dfrac1k$ の部分は $k=1\\sim n$、$\\dfrac1{k+${p}}$ の部分は $k+${p}=${p + 1}\\sim n+${p}$。重なる部分 ${p + 1}〜$n$ が消える。`,
      `残るのは $1${p > 1 ? "+\\cdots+\\dfrac1{" + p + "}" : ""}$ と $-\\left(${tail}\\right)$。よって $S_n=${ftex(A)}\\left(${ftex(H)}-${p > 1 ? `\\left(${tail}\\right)` : tail}\\right)$。`,
      `(2)：$n\\to\\infty$ で引く部分は0に近づくので、極限は $${ftex(A)}\\cdot${ftex(H)}=${ftex(Lm)}$。`,
      `(3)：差は $${ftex(A)}\\left(${tail}\\right)$ で、$n$ が大きいほど小さい。$n=${N - 1}$ と $n=${N}$ を代入して比べると、初めて $\\dfrac1{${Tt}}$ より小さくなるのは $n=${N}$。`,
      `見当のつけ方：差はおよそ $${ftex(A)}\\cdot\\dfrac{${p}}{n}$ なので、$n$ はだいたい $${ftex(fmul(fmul(A, fi(p)), fi(Tt)))}$ の近く。そこから前後を調べるとはやい。`,
      `よくあるまちがい：残る項を1つ数え落とす。$p=${p}$ なら、はじめと終わりにそれぞれ $${p}$ 個残る。`,
    ],
    v: { p, c, Tt },
  };
});

add("xa-bcplx", "cplx", "C", 4, "［大問］複素数平面の回転で正方形の頂点 → 面積", (t, F) => {
  const a1 = t.ri(-3, 3), a2 = t.ri(-3, 3), b1 = t.ri(-3, 3), b2 = t.ri(-3, 3);
  const d1 = b1 - a1, d2 = b2 - a2;
  need(d1 !== 0 && d2 !== 0);
  const g1 = b1 - d2, g2 = b2 + d1, h1 = a1 - d2, h2 = a2 + d1, S = d1 * d1 + d2 * d2;
  need(Math.max(Math.abs(g1), Math.abs(g2), Math.abs(h1), Math.abs(h2)) <= 9 && g1 && g2 && h1 && h2);
  return {
    q: `複素数平面上に、$\\alpha=${ctex(a1, a2)}$、$\\beta=${ctex(b1, b2)}$ を表す点 $${M("A")},\\ ${M("B")}$ がある。線分 $${M("AB")}$ を1辺とし、$${M("A")}\\to${M("B")}\\to${M("C")}\\to${M("D")}$ が反時計回りになる正方形 $${M("ABCD")}$ をつくる。<br>(1) 点 $${M("C")}$ を表す複素数 $\\gamma$ を求めよ。<br>(2) 点 $${M("D")}$ を表す複素数 $\\delta$ を求めよ。<br>(3) 正方形 $${M("ABCD")}$ の面積を求めよ。`,
    form: `(1) $\\gamma=${F.n(g1)}+\\left(${F.n(g2)}\\right)i$<br>(2) $\\delta=${F.n(h1)}+\\left(${F.n(h2)}\\right)i$<br>(3) $${F.n(S)}$`,
    steps: [
      `$\\beta-\\alpha=${ctex(d1, d2)}$`,
      `$\\overrightarrow{${M("BC")}}$ は $\\overrightarrow{${M("AB")}}$ を $90^\\circ$ 回転したもの：$\\gamma-\\beta=i(\\beta-\\alpha)=${ctex(-d2, d1)}$`,
      `(1) $\\gamma=${ctex(b1, b2)}+(${ctex(-d2, d1)})=${ctex(g1, g2)}$`,
      `(2) $\\delta-\\alpha=i(\\beta-\\alpha)$ より $\\delta=${ctex(h1, h2)}$`,
      `(3) 面積 $=|\\beta-\\alpha|^2=${d1 * d1}+${d2 * d2}=${S}$`,
    ],
    point: "複素数平面では、$i$ をかけると原点のまわりに $90^\\circ$ 回転。辺を表す差 $\\beta-\\alpha$ に $i$ をかければ、となりの辺が出る。",
    detail: [
      `方針：正方形のとなりの辺は「同じ長さで $90^\\circ$ 回転」。複素数では $i$ をかけるだけで表せる。`,
      `辺 AB を表す複素数は $\\beta-\\alpha=${ctex(d1, d2)}$。`,
      `反時計回りなので、B から C へ向かう辺は AB を $+90^\\circ$ 回したもの：$\\gamma-\\beta=i(\\beta-\\alpha)$。`,
      `$i(${ctex(d1, d2)})=${ctex(d1, d2) === "0" ? "0" : ctex(-d2, d1)}$（$i\\cdot i=-1$ に注意）。よって $\\gamma=${ctex(g1, g2)}$。`,
      `(2)：A から D へ向かう辺も同じく $i(\\beta-\\alpha)$。$\\delta=\\alpha+i(\\beta-\\alpha)=${ctex(h1, h2)}$。`,
      `確かめ：$\\gamma-\\delta=${ctex(g1 - h1, g2 - h2)}=\\beta-\\alpha$ となり、DC と AB は平行で長さも同じ。`,
      `(3)：1辺の長さは $|\\beta-\\alpha|=\\sqrt{${S}}$ なので、面積は $${S}$。`,
      `よくあるまちがい：時計回りの向き（$-i$ をかける）で作ってしまう。問題の「反時計回り」を確かめてから $i$ か $-i$ かを決める。`,
    ],
    v: { a1, a2, b1, b2 },
  };
});

/* =====================================================================
   2. 共通テスト本番形式（会話文・⓪〜③の選択・図表の読み取り・日常の題材）
   ===================================================================== */

// 合計0になる整数の並び（偏差）
const devs = (t, n, R) => {
  const d = Array.from({ length: n - 1 }, () => t.ri(-R, R));
  const last = -d.reduce((a, b) => a + b, 0);
  need(Math.abs(last) <= R);
  return t.shuffle([...d, last]);
};

add("xa-cdata", "prob", "Ⅰ", 3, "［共通テスト］表から分散・共分散と相関係数の目安", (t, F) => {
  const dx = devs(t, 5, 6), dy = devs(t, 5, 6);
  need(dx.some((x) => x) && dy.some((y) => y));
  const mx = t.ri(45, 75), my = t.ri(45, 75);
  const X = dx.map((d) => mx + d), Y = dy.map((d) => my + d);
  const sxx = dx.reduce((s, d) => s + d * d, 0), syy = dy.reduce((s, d) => s + d * d, 0), sxy = dx.reduce((s, d, i) => s + d * dy[i], 0);
  const r = sxy / Math.sqrt(sxx * syy);
  const R = [-0.9, -0.5, 0, 0.5, 0.9], dist = R.map((v) => Math.abs(v - r)), ord = [...dist].sort((a, b) => a - b);
  need(ord[1] - ord[0] >= 0.1);
  const ans = dist.indexOf(ord[0]);
  const vx = fr(sxx, 5), cv = fr(sxy, 5);
  const names = ["A", "B", "C", "D", "E"];
  return {
    talk: [["太郎", "5人の数学と英語の得点の関係を調べてみよう。"], ["花子", "平均値を引いた「偏差」を先に書き出すと、分散も共分散も計算しやすいよ。"], ["太郎", "相関係数は、共分散を2つの標準偏差の積で割ればいいんだね。"]],
    q: `下の表は、生徒 A〜E の数学の得点 $x$ と英語の得点 $y$ である。<br>数学の平均値 $\\bar{x}$、数学の分散 $s_x^2$、$x$ と $y$ の共分散 $s_{xy}$ を求めよ。また、相関係数に最も近い値を、次の ⓪〜④ のうちから一つ選べ。`,
    fig: tableSVG([["生徒", ...names], ["数学 x", ...X.map(String)], ["英語 y", ...Y.map(String)]], [70, 46, 46, 46, 46, 46], "5人の得点の表"),
    choices: R.map((v) => `$${v}$`),
    form: `$\\bar{x}=${F.n(mx)}$、$s_x^2=${F.f(vx)}$、$s_{xy}=${F.f(cv)}$、相関係数に最も近い値 ${F.ch(ans, 5)}`,
    steps: [
      `$\\bar{x}=\\dfrac{${X.join("+")}}{5}=${mx}$、$\\bar{y}=${my}$`,
      `偏差 $x-\\bar{x}$：$${dx.join(",\\ ")}$、$y-\\bar{y}$：$${dy.join(",\\ ")}$`,
      `$s_x^2=\\dfrac{${sxx}}{5}=${ftex(vx)}$、$s_y^2=\\dfrac{${syy}}{5}$`,
      `$s_{xy}=\\dfrac{${dx.map((d, i) => `${pa(d)}\\cdot${pa(dy[i])}`).join("+")}}{5}=${ftex(cv)}$`,
      `$r=\\dfrac{s_{xy}}{s_xs_y}=\\dfrac{${sxy}}{\\sqrt{${sxx}\\cdot${syy}}}\\fallingdotseq${r.toFixed(2)}$ なので ${CIRC[ans]}`,
    ],
    point: "分散・共分散は「偏差の積の平均」。相関係数は $5$ で割る前の合計どうしで $\\dfrac{\\sum(x-\\bar x)(y-\\bar y)}{\\sqrt{\\sum(x-\\bar x)^2\\sum(y-\\bar y)^2}}$ と計算すると楽。",
    detail: [
      `方針：まず平均値を出し、各生徒の偏差（得点 − 平均値）を表にする。分散も共分散も偏差から計算する。`,
      `平均値：$\\bar{x}=${mx}$、$\\bar{y}=${my}$。偏差の合計がどちらも0になっていることを確かめると、計算ミスに気づける。`,
      `分散：$s_x^2=\\dfrac{1}{5}\\sum(x-\\bar{x})^2=\\dfrac{${dx.map((d) => `${pa(d)}^2`).join("+")}}{5}=\\dfrac{${sxx}}{5}$。`,
      `共分散：偏差どうしをかけて平均する。$s_{xy}=\\dfrac{${sxy}}{5}=${ftex(cv)}$。正なら「一方が大きいと他方も大きい」傾向。`,
      `相関係数：$r=\\dfrac{${sxy}}{\\sqrt{${sxx}}\\sqrt{${syy}}}$。5で割る前の値どうしで計算してよい（分母・分子の5が約分される）。`,
      `$\\sqrt{${sxx * syy}}\\fallingdotseq${Math.sqrt(sxx * syy).toFixed(1)}$ より $r\\fallingdotseq${r.toFixed(2)}$。選択肢でいちばん近いのは $${R[ans]}$。`,
      `よくあるまちがい：分散を $4$（人数 − 1）で割る。この問題の分散は、教科書どおり人数 $5$ で割る。`,
    ],
    v: { X, Y, R },
  };
});

add("xa-cquart", "prob", "Ⅰ", 3, "［共通テスト］四分位数・外れ値と箱ひげ図を選ぶ", (t, F) => {
  const base = Array.from({ length: 10 }, () => t.ri(6, 32));
  const extra = t.pick([true, false]) ? t.ri(44, 70) : t.ri(6, 32);
  const v = [...base, extra].sort((a, b) => a - b);
  const Q1 = v[2], Q2 = v[5], Q3 = v[8], IQR = Q3 - Q1;
  need(IQR >= 4 && Q1 < Q2 && Q2 < Q3);
  const up = Q3 + 1.5 * IQR, lo = Q1 - 1.5 * IQR;
  need(v.every((x) => x !== up && x !== lo));
  const cnt = v.filter((x) => x > up || x < lo).length;
  const five = [v[0], Q1, Q2, Q3, v[10]];
  const d = t.pick([2, 3]);
  const wrongs = [[v[0], Q1, Q2, Q3 + d, v[10]], [v[0], Q1 - d, Q2, Q3, v[10]], [v[0], Q1, Q2 + d, Q3, v[10]]].filter((f) => f[0] <= f[1] && f[1] < f[2] && f[2] < f[3] && f[3] <= f[4]);
  need(wrongs.length === 3);
  const list = t.shuffle([five, ...wrongs]), ans = list.indexOf(five);
  const top = Math.ceil(v[10] / 10) * 10;
  const shown = t.shuffle(v);
  return {
    talk: [["花子", "クラスの11人に、ある日の通学時間をきいたよ。"], ["太郎", "まず小さい順に並べて、四分位数を出そう。ほかの値から大きくはなれた値がないかも調べたいね。"]],
    q: `11人の通学時間（分）は次のとおりである。<br>$${shown.join(",\\ ")}$<br>第1四分位数 $Q_1$、中央値 $Q_2$、第3四分位数 $Q_3$ を求めよ。また、「$Q_1-1.5\\times$（四分位範囲）以下、または $Q_3+1.5\\times$（四分位範囲）以上の値」を外れ値とするとき、外れ値の個数を求めよ。さらに、このデータの箱ひげ図を ⓪〜③ のうちから一つ選べ。`,
    choices: list.map((f, i) => boxSVG(f, 0, top, 10, { label: `箱ひげ図${CIRC[i]}` })),
    form: `$Q_1=${F.n(Q1)}$、$Q_2=${F.n(Q2)}$、$Q_3=${F.n(Q3)}$、外れ値 $${F.n(cnt)}$ 個、箱ひげ図 ${F.ch(ans, 4)}`,
    steps: [
      `小さい順：$${v.join(",\\ ")}$`,
      `11個なので中央値は6番目 $Q_2=${Q2}$。下半分（1〜5番目）の中央値 $Q_1=${Q1}$、上半分（7〜11番目）の中央値 $Q_3=${Q3}$`,
      `四分位範囲 $${Q3}-${Q1}=${IQR}$。外れ値の境目は $${Q1}-${1.5 * IQR}=${lo}$ と $${Q3}+${1.5 * IQR}=${up}$`,
      `境目の外にある値は $${cnt}$ 個`,
      `最小値 $${v[0]}$、$Q_1=${Q1}$、$Q_2=${Q2}$、$Q_3=${Q3}$、最大値 $${v[10]}$ の箱ひげ図は ${CIRC[ans]}`,
    ],
    point: "データが奇数個のときは、中央値をのぞいた下半分・上半分の中央値が $Q_1,\\ Q_3$。箱ひげ図は5つの数（最小・$Q_1$・中央値・$Q_3$・最大）で1つに決まる。",
    detail: [
      `方針：まず小さい順に並べかえる。11個のデータでは、6番目が中央値、3番目が $Q_1$、9番目が $Q_3$ になる。`,
      `並べかえ：$${v.join(",\\ ")}$。`,
      `中央値 $Q_2$ は6番目の $${Q2}$。下半分は1〜5番目なので、その中央値（3番目）が $Q_1=${Q1}$。上半分は7〜11番目で、その中央値（9番目）が $Q_3=${Q3}$。`,
      `四分位範囲は $Q_3-Q_1=${IQR}$。$1.5$ 倍は $${1.5 * IQR}$。`,
      `外れ値の境目：下は $${lo}$、上は $${up}$。この外にある値を数えると $${cnt}$ 個。`,
      `箱ひげ図：箱の左はし $Q_1$、まん中の線 $Q_2$、右はし $Q_3$、ひげのはしが最小値・最大値。5つすべてが合うのは ${CIRC[ans]}。`,
      `よくあるまちがい：並べかえる前の順番のまま中央値を取る。四分位数は必ず小さい順に並べてから。`,
    ],
    v: { v },
  };
});

add("xa-cprice", "func", "Ⅰ", 3, "［共通テスト］値上げ・値下げと利益の最大（2次関数）", (t, F) => {
  const d = t.pick([10, 20, 50]), k = t.ri(1, 5), ns = t.pick([-4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
  const A = d * t.ri(2, 12), cost = t.pick([40, 50, 60, 80, 100]);
  const B = k * (2 * ns + A / d), P0 = A + cost;
  const price = P0 + d * ns, cnt = B - k * ns;
  need(price <= 999 && cnt > 0 && cnt <= 999 && B <= 999 && price > cost);
  const ans = ns > 0 ? 0 : 1;
  return {
    talk: [["太郎", `文化祭の模擬店で、1個 ${P0} 円のクッキーが1日に ${B} 個売れているよ。材料費は1個 ${cost} 円。`], ["花子", `${d} 円値上げするごとに売れる数が ${k} 個減って、${d} 円値下げするごとに ${k} 個増えるみたい。`], ["太郎", `値段を $${d}n$ 円上げる（$n$ が負なら下げる）として、利益を $n$ の式で表してみよう。`]],
    q: `会話を読んで、1日の利益（売り上げ − 材料費）が最大になる値段を考える。値段は ${d} 円単位で変えるものとする。<br>利益を最大にするには、今の値段から ⓪〜② のどれにすればよいか。また、そのときの値段と売れる個数を求めよ。`,
    choices: ["値上げする", "値下げする", "今の値段のままにする"],
    form: `${F.ch(ans, 3)}。値段は $${F.n(price)}$ 円、売れる個数は $${F.n(cnt)}$ 個`,
    steps: [
      `値段 $${P0}+${d}n$ 円、売れる数 $${B}-${k}n$ 個、1個の利益 $${A}+${d}n$ 円`,
      `利益 $y=(${A}+${d}n)(${B}-${k}n)$`,
      `$y=0$ となる $n$ は $n=${ftex(fr(-A, d))},\\ ${ftex(fr(B, k))}$。放物線の軸はその中点 $n=${ns}$`,
      `$n=${ns}$ は整数なのでそのまま最大。${ns > 0 ? "値上げ" : "値下げ"}して値段 $${price}$ 円、売れる数 $${cnt}$ 個`,
    ],
    point: "利益＝（1個の利益）×（売れる個数）。2つの1次式の積は上に凸の放物線で、軸は「$y=0$ となる2つの $n$ の中点」とすぐわかる。",
    detail: [
      `方針：変える回数を $n$ として、値段・売れる個数・利益を $n$ の式で表す。利益は $n$ の2次関数になる。`,
      `値段は $${P0}+${d}n$ 円、1個あたりの利益は $(${P0}+${d}n)-${cost}=${A}+${d}n$ 円。`,
      `売れる個数は $${B}-${k}n$ 個。利益 $y=(${A}+${d}n)(${B}-${k}n)$。`,
      `$n^2$ の係数は $-${d * k}$ で負なので上に凸。2つの1次式が0になる $n=${ftex(fr(-A, d))}$ と $n=${ftex(fr(B, k))}$ の中点が軸で、$n=${ns}$。`,
      `${ns > 0 ? `$n>0$ なので値上げ。` : `$n<0$ なので値下げ。`}値段 $${P0}+${d}\\cdot${pa(ns)}=${price}$ 円、売れる個数 $${B}-${k}\\cdot${pa(ns)}=${cnt}$ 個。`,
      `確かめ：$n=${ns - 1}$ と $n=${ns + 1}$ の利益は、どちらも $n=${ns}$ のときより小さい（軸の左右で同じだけ下がる）。`,
      `よくあるまちがい：売り上げ（値段×個数）を最大にしてしまう。材料費を引いた利益で考える。`,
    ],
    v: { d, k, A, B, cost, P0 },
  };
});

// 3次関数 s(x^3/3 - (r1+r2)x^2/2 + r1 r2 x) のグラフ（極値の位置に点線）
const cubicSVG = (c, al, be, i) => {
  const f = c.mono ? (x) => c.s * (x ** 3 / 3 - ((al + be) / 2) * x * x + (((al + be) / 2) ** 2 + 0.6) * x)
    : (x) => c.s * (x ** 3 / 3 - ((c.r1 + c.r2) / 2) * x * x + c.r1 * c.r2 * x);
  return plotSVG(f, al - 1.4, be + 1.4, { w: 170, h: 120, marks: [al, be], label: `グラフ${CIRC[i]}` });
};

add("xa-cgraph", "diff", "Ⅱ", 4, "［共通テスト］導関数のグラフから増減と元の関数のグラフ", (t, F) => {
  const al = t.ri(-3, 1), be = t.ri(al + 1, 3), k = t.pick([1, -1]);
  const xmax = k > 0 ? al : be, xmin = k > 0 ? be : al;
  const diff = fr(-k * (be - al) ** 3, 6);
  const right = { s: k, r1: al, r2: be }, cands = [right, { s: -k, r1: al, r2: be }, { s: k, r1: al - 1, r2: be + 1 }, { s: k, mono: true }];
  const list = t.shuffle(cands), ans = list.indexOf(right);
  const fp = P([[k, "x^2"], [-k * (al + be), "x"], [k * al * be, ""]]);
  return {
    talk: [["花子", "下の図は、ある3次関数 $f(x)$ の導関数 $y=f'(x)$ のグラフだよ。"], ["太郎", "$f'(x)$ の符号が + なら $f(x)$ は増加、− なら減少だね。符号が変わるところで極値になる。"]],
    q: `$f'(x)=${fp}$ のグラフが下の図である。$f(x)$ が極大となる $x$、極小となる $x$ を求めよ。また、$y=f(x)$ のグラフの概形として最も適当なものを ⓪〜③ のうちから一つ選べ（点線は $x=${al},\\ ${be}$）。さらに、$f(${be})-f(${al})$ の値を求めよ。`,
    fig: plotSVG((x) => k * (x - al) * (x - be), al - 1.4, be + 1.4, { marks: [al, be], label: "導関数のグラフ", yl: "y" }),
    choices: list.map((c, i) => cubicSVG(c, al, be, i)),
    form: `極大となる $x=${F.n(xmax)}$、極小となる $x=${F.n(xmin)}$、グラフ ${F.ch(ans, 4)}、$f(${be})-f(${al})=${F.f(diff)}$`,
    steps: [
      `$f'(x)=${k > 0 ? "" : "-"}(x-${pa(al)})(x-${pa(be)})$。$x=${al},\\ ${be}$ で符号が変わる`,
      k > 0 ? `$x<${al}$ で $+$、$${al}<x<${be}$ で $-$、$x>${be}$ で $+$。極大は $x=${al}$、極小は $x=${be}$` : `$x<${al}$ で $-$、$${al}<x<${be}$ で $+$、$x>${be}$ で $-$。極小は $x=${al}$、極大は $x=${be}$`,
      `増加→減少→増加${k > 0 ? "" : "の逆（減少→増加→減少）"}で、点線の位置に極値があるグラフは ${CIRC[ans]}`,
      `$f(${be})-f(${al})=\\displaystyle\\int_{${al}}^{${be}}f'(x)\\,dx=${k > 0 ? "-" : ""}\\dfrac{(${be}-${pa(al)})^3}{6}=${ftex(diff)}$`,
    ],
    point: "$f'(x)$ のグラフでは「$x$ 軸より上か下か」だけを読む。上なら $f$ は増加、下なら減少。極値の差は $f'$ の定積分で求まる。",
    detail: [
      `方針：$y=f'(x)$ のグラフの高さそのものではなく、符号（$x$ 軸の上か下か）を読む。`,
      `符号の変化：$f'(x)$ は $x=${al},\\ ${be}$ で0になり、${k > 0 ? "下に凸なので2つの間で負、外側で正" : "上に凸なので2つの間で正、外側で負"}。`,
      `増減：${k > 0 ? `$x=${al}$ の前後で $+\\to-$ なので極大、$x=${be}$ の前後で $-\\to+$ なので極小` : `$x=${al}$ の前後で $-\\to+$ なので極小、$x=${be}$ の前後で $+\\to-$ なので極大`}。`,
      `グラフ選び：極値の位置が点線と合うか、増加と減少の順が合うかの2点で見る。極値がないグラフや、山と谷が逆のグラフは不適。`,
      `差の計算：$f(${be})-f(${al})=\\displaystyle\\int_{${al}}^{${be}}f'(x)dx$。$\\displaystyle\\int_{\\alpha}^{\\beta}(x-\\alpha)(x-\\beta)dx=-\\dfrac{(\\beta-\\alpha)^3}{6}$ を使う。`,
      `よって $${ftex(diff)}$。${k > 0 ? "極大から極小へ下がるので負" : "極小から極大へ上がるので正"}になり、グラフとも合う。`,
      `よくあるまちがい：$f'(x)$ のグラフの頂点を $f(x)$ の極値の位置と思ってしまう。極値は $f'(x)=0$ の点（$x$ 軸との交点）。`,
    ],
    v: { al, be, k, list },
  };
});

add("xa-ctable", "prob", "A", 3, "［共通テスト］クロス集計表の条件付き確率と独立", (t, F) => {
  let a, b, c, d;
  if (t.ri(0, 1)) { const x = t.ri(1, 4), y = t.ri(1, 4), u = t.ri(2, 6), v = t.ri(2, 6); need(x !== y || u !== v); a = x * u; b = x * v; c = y * u; d = y * v; }
  else { a = t.ri(3, 20); b = t.ri(3, 20); c = t.ri(3, 20); d = t.ri(3, 20); need(a * d !== b * c); }
  const N = a + b + c + d;
  need(N <= 99);
  const p1 = fr(a, a + b), p2 = fr(a, a + c), ans = a * d === b * c ? 0 : 1;
  return {
    talk: [["太郎", "部活動と朝ごはんの関係を、クラスでアンケートしてみたよ。"], ["花子", "「部活動に入っている人」の中での割合と、全体での割合を比べれば、関係があるかわかりそうだね。"]],
    q: `ある学年の ${N} 人に、部活動に入っているか、朝食を毎日食べるかをたずね、結果を下の表にまとめた。この中から1人を選ぶ。<br>(1) 選んだ人が部活動に入っていたとき、その人が朝食を毎日食べる条件付き確率を求めよ。<br>(2) 選んだ人が朝食を毎日食べるとき、その人が部活動に入っている条件付き確率を求めよ。<br>(3) 事象「部活動に入っている」と事象「朝食を毎日食べる」について正しいものを、⓪・① のうちから一つ選べ。`,
    fig: tableSVG([["", "毎日食べる", "食べない日あり", "計"], ["部活動あり", `${a}`, `${b}`, `${a + b}`], ["部活動なし", `${c}`, `${d}`, `${c + d}`], ["計", `${a + c}`, `${b + d}`, `${N}`]], [86, 86, 100, 46], "アンケートの集計表"),
    choices: ["2つの事象は独立である", "2つの事象は独立ではない"],
    form: `(1) $${F.f(p1)}$<br>(2) $${F.f(p2)}$<br>(3) ${F.ch(ans, 2)}`,
    steps: [
      `(1) 部活動ありの ${a + b} 人のうち毎日食べるのは ${a} 人：$\\dfrac{${a}}{${a + b}}=${ftex(p1)}$`,
      `(2) 毎日食べる ${a + c} 人のうち部活動ありは ${a} 人：$\\dfrac{${a}}{${a + c}}=${ftex(p2)}$`,
      `(3) 全体で毎日食べる確率は $\\dfrac{${a + c}}{${N}}=${ftex(fr(a + c, N))}$`,
      `(1) の値と ${ans === 0 ? "等しい" : "異なる"} ので、2つの事象は独立${ans === 0 ? "である" : "ではない"}：${CIRC[ans]}`,
    ],
    point: "$A$ と $B$ が独立 ⇔ $P_A(B)=P(B)$ ⇔ $P(A\\cap B)=P(A)P(B)$。表では「行の中の割合」と「全体の割合」が同じかを見ればよい。",
    detail: [
      `方針：条件付き確率は「条件の行（列）だけを全体と思う」。独立かどうかは、条件をつけても確率が変わらないかで判断する。`,
      `(1)：条件「部活動あり」の行だけを見る。$${a + b}$ 人中 $${a}$ 人なので $${ftex(p1)}$。`,
      `(2)：条件「毎日食べる」の列だけを見る。$${a + c}$ 人中 $${a}$ 人なので $${ftex(p2)}$。(1) とは分母がちがう。`,
      `(3)：全体での「毎日食べる」確率は $\\dfrac{${a + c}}{${N}}=${ftex(fr(a + c, N))}$。`,
      `(1) の $${ftex(p1)}$ と比べると${ans === 0 ? "等しい。部活動に入っているかどうかで割合が変わらないので独立" : "ちがう。部活動に入っているかどうかで割合が変わるので独立ではない"}。`,
      `別の確かめ：$P(A\\cap B)=\\dfrac{${a}}{${N}}$、$P(A)P(B)=\\dfrac{${a + b}}{${N}}\\cdot\\dfrac{${a + c}}{${N}}$。${ans === 0 ? "一致する" : "一致しない"}。`,
      `よくあるまちがい：(1) と (2) を同じものと考える。「A のときの B」と「B のときの A」は、一般に別の値になる。`,
    ],
    v: { a, b, c, d },
  };
});

add("xa-cvec", "vec", "C", 4, "［共通テスト］会話の誘導で平行四辺形の交点と面積比", (t, F) => {
  const m = t.ri(1, 5), n = t.ri(1, 5);
  need(gcd(m, n) === 1);
  const u = fr(m, m + n), s = fr(m + n, m + 2 * n), ar = fr(m + n, 2 * (m + 2 * n));
  const right = [m + n, n], cands = [right, [n, m + n], [m, n], [m + n, m]];
  need(new Set(cands.map((x) => x.join(":"))).size === 4);
  const list = t.shuffle(cands), ans = list.indexOf(right);
  return {
    talk: [["太郎", `平行四辺形 OADB で、辺 AD を $${m}:${n}$ に内分する点を P としたよ。直線 BP と対角線 OD の交点 R の位置を調べたい。`], ["花子", `R は OD 上にあるから、$${OV("OR")}=s(\\vec{a}+\\vec{b})$ と書けるね。`], ["太郎", `R は BP 上にもあるから、$${OV("OR")}=(1-k)\\vec{b}+k${OV("OP")}$ とも書ける。係数を比べればよさそう。`]],
    q: `平行四辺形 $${M("OADB")}$ において $${OV("OA")}=\\vec{a}$、$${OV("OB")}=\\vec{b}$ とする。会話を参考にして、$s$ の値を求めよ。また、$${M("OR")}:${M("RD")}$ として正しいものを ⓪〜③ のうちから一つ選べ。さらに、$\\triangle${M("OBR")}$ の面積は平行四辺形 $${M("OADB")}$ の面積の何倍か求めよ。`,
    choices: list.map(([x, y]) => `$${x}:${y}$`),
    form: `$s=${F.f(s)}$、$${M("OR")}:${M("RD")}$ は ${F.ch(ans, 4)}、$\\triangle${M("OBR")}$ は $${F.f(ar)}$ 倍`,
    steps: [
      `$${OV("OP")}=\\vec{a}+${ftex(u)}\\vec{b}$（AD は OB と平行で同じ長さ）`,
      `$${OV("OR")}=(1-k)\\vec{b}+k\\left(\\vec{a}+${ftex(u)}\\vec{b}\\right)=k\\vec{a}+\\left(1-k+${ftex(u)}k\\right)\\vec{b}$`,
      `$s(\\vec{a}+\\vec{b})$ と係数を比べて $s=k$、$s=1-k+${ftex(u)}k$。よって $s=${ftex(s)}$`,
      `$${M("OR")}:${M("RD")}=s:(1-s)=${right[0]}:${right[1]}$ なので ${CIRC[ans]}`,
      `$\\triangle${M("OBD")}$ は平行四辺形の $\\dfrac12$。$\\triangle${M("OBR")}=s\\cdot\\triangle${M("OBD")}$ より $${ftex(ar)}$ 倍`,
    ],
    point: "交点は「2つの直線それぞれの上の点として表し、係数比較」。$\\vec a,\\ \\vec b$ が1次独立であることを使う。",
    detail: [
      `方針：花子さんと太郎さんの2つの表し方を等しいとおき、$\\vec{a}$ と $\\vec{b}$ の係数を比べる。`,
      `P の位置：AD は OB と平行で同じ向き・同じ長さなので $${OV("AD")}=\\vec{b}$。AP:PD $=${m}:${n}$ より $${OV("OP")}=\\vec{a}+${ftex(u)}\\vec{b}$。`,
      `太郎さんの式を整理：$${OV("OR")}=k\\vec{a}+\\left(1-k+${ftex(u)}k\\right)\\vec{b}$。`,
      `係数比較：$\\vec{a}$ の係数から $s=k$、$\\vec{b}$ の係数から $s=1-${ftex(fsub(fi(1), u))}k$。代入して $s=${ftex(s)}$。`,
      `比：$${OV("OR")}=${ftex(s)}${OV("OD")}$ なので $${M("OR")}:${M("RD")}=${ftex(s)}:${ftex(fsub(fi(1), s))}=${right[0]}:${right[1]}$。`,
      `面積：$\\triangle${M("OBD")}$ は平行四辺形の半分。R は OD 上で $${M("OR")}=${ftex(s)}${M("OD")}$ なので、B を頂点とする高さが共通で $\\triangle${M("OBR")}=${ftex(s)}\\triangle${M("OBD")}$。よって $${ftex(ar)}$ 倍。`,
      `よくあるまちがい：$${OV("OP")}$ を $\\vec{a}$ と $\\vec{b}$ の内分の公式（係数の和が1）で書いてしまう。P は AB 上ではなく AD 上の点。`,
    ],
    v: { m, n, list },
  };
});

add("xa-cseq", "seq", "B", 3, "［共通テスト］図形の個数の規則を階差数列で読む", (t, F) => {
  const A = t.ri(1, 2), B = t.ri(1, 3), Cc = t.ri(0, 3), K = t.ri(100, 500);
  const a = (n) => A * n * n + B * n + Cc;
  let N = 1;
  while (a(N) < K) N++;
  need(a(N) !== K && N <= 99);
  const terms = [1, 2, 3, 4, 5].map(a);
  return {
    talk: [["太郎", "碁石をある規則で並べていくと、1番目から5番目までの個数は表のようになったよ。"], ["花子", "となりどうしの差（階差）をとると、きれいな数列になっていない？"], ["太郎", "階差がわかれば、$n$ 番目の個数 $a_n$ が式で書けるね。"]],
    q: `$n$ 番目の図形に使う碁石の個数を $a_n$ とする（表）。<br>(1) 階差 $b_n=a_{n+1}-a_n$ を $n$ の式で表せ。<br>(2) $a_n$ を $n$ の式で表せ。<br>(3) 碁石が初めて ${K} 個以上になるのは何番目の図形か。`,
    fig: tableSVG([["n", "1", "2", "3", "4", "5"], ["a_n", ...terms.map(String)]], [56, 44, 44, 44, 44, 44], "碁石の個数の表"),
    form: `(1) $b_n=${F.n(2 * A)}n+${F.n(A + B)}$<br>(2) $a_n=${F.n(A)}n^2+${F.n(B)}n+${F.n(Cc)}$<br>(3) $${F.n(N)}$ 番目`,
    steps: [
      `階差：$${terms.slice(1).map((x, i) => x - terms[i]).join(",\\ ")}$ は公差 $${2 * A}$ の等差数列。$b_n=${2 * A}n+${A + B}$`,
      `$n\\ge2$ で $a_n=a_1+\\displaystyle\\sum_{k=1}^{n-1}(${2 * A}k+${A + B})=${terms[0]}+${A}(n-1)n+${A + B}(n-1)$`,
      `整理して $a_n=${P([[A, "n^2"], [B, "n"], [Cc, ""]])}$（$n=1$ でも成り立つ）`,
      `$a_{${N - 1}}=${a(N - 1)}<${K}$、$a_{${N}}=${a(N)}\\ge${K}$ より $${N}$ 番目`,
    ],
    point: "階差数列 $b_n$ がわかれば $a_n=a_1+\\sum_{k=1}^{n-1}b_k$（$n\\ge2$）。最後に $n=1$ でも成り立つか確かめる。",
    detail: [
      `方針：表から階差をとり、階差が等差数列になることを見つける。そこから和の公式で $a_n$ を出す。`,
      `(1)：$a_2-a_1=${terms[1] - terms[0]}$、$a_3-a_2=${terms[2] - terms[1]}$、… と $${2 * A}$ ずつ増える。初項 $${terms[1] - terms[0]}$、公差 $${2 * A}$ で $b_n=${2 * A}n+${A + B}$。`,
      `(2)：$n\\ge2$ のとき $a_n=a_1+\\displaystyle\\sum_{k=1}^{n-1}b_k$。$\\sum_{k=1}^{n-1}k=\\dfrac{(n-1)n}{2}$ を使う。`,
      `計算：$${terms[0]}+${2 * A}\\cdot\\dfrac{(n-1)n}{2}+${A + B}(n-1)=${P([[A, "n^2"], [B, "n"], [Cc, ""]])}$。`,
      `$n=1$ を代入すると $${terms[0]}$ となり、$a_1$ と一致するので、すべての $n$ で成り立つ。`,
      `(3)：$a_n$ は増加するので、$a_n\\ge${K}$ となる最小の $n$ を調べる。$a_{${N - 1}}=${a(N - 1)}$、$a_{${N}}=${a(N)}$ なので $${N}$ 番目。`,
      `よくあるまちがい：$\\sum$ の上の数を $n$ にしてしまう。$a_n$ までの階差は $b_1$ から $b_{n-1}$ の $n-1$ 個。`,
    ],
    v: { A, B, Cc, K },
  };
});

add("xa-cwheel", "trig", "Ⅱ", 3, "［共通テスト］観覧車の高さを三角関数で表す", (t, F) => {
  const R = 2 * t.ri(5, 15), H = R + t.ri(2, 20), Tp = t.pick([12, 18, 24, 30, 36]);
  const th = `\\dfrac{2\\pi t}{${Tp}}`;
  const fs = [`${H}-${R}\\cos${th}`, `${H}+${R}\\cos${th}`, `${H}-${R}\\sin${th}`, `${H}+${R}\\sin${th}`];
  const list = t.shuffle([0, 1, 2, 3]), ans = list.indexOf(0);
  const cx = 110, cy = 72, rr = 56;
  let b = G.line(10, cy + rr + 18, 210, cy + rr + 18) + G.circ(cx, cy, rr) + G.circ(cx, cy, 2.5, `fill="currentColor"`);
  b += G.line(cx, cy, cx - 30, cy + rr + 18) + G.line(cx, cy, cx + 30, cy + rr + 18) + G.line(cx, cy, cx, cy + rr, DASH);
  b += G.rect(cx - 7, cy + rr - 6, 14, 12, `fill="${BLUE}" fill-opacity="0.5" stroke="${BLUE}"`) + G.text(cx + 12, cy + rr + 4, "スタート", "start", 'font-size="10"');
  b += G.text(cx + 6, cy + rr / 2, `${R}m`, "start", 'font-size="11"') + G.line(cx + rr + 18, cy, cx + rr + 18, cy + rr + 18, DASH) + G.text(cx + rr + 22, cy + rr / 2 + 10, `${H}m`, "start", 'font-size="11"');
  return {
    talk: [["花子", `この観覧車は、中心の高さが ${H} m、半径が ${R} m で、${Tp} 分で1周するんだって。`], ["太郎", "いちばん低い位置から乗るから、$t$ 分後のゴンドラの高さ $h$ は三角関数で表せそうだね。"]],
    q: `ゴンドラは一定の速さで回り、$t=0$ のとき最も低い位置にある。<br>ゴンドラの最も高い位置の高さを求めよ。$t$ 分後の高さ $h$（m）を表す式として正しいものを ⓪〜③ のうちから一つ選べ。また、乗ってから初めて高さが $${H - R / 2}$ m になるのは何分後か。さらに、1周する間に高さが $${H + R / 2}$ m 以上である時間は何分か。`,
    fig: G.svg(220, 150, b, "観覧車の図"),
    choices: list.map((j) => `$h=${fs[j]}$`),
    form: `最も高い位置 $${F.n(H + R)}$ m、式 ${F.ch(ans, 4)}、$${F.n(Tp / 6)}$ 分後、$${F.n(Tp / 3)}$ 分間`,
    steps: [
      `最も高い位置は $${H}+${R}=${H + R}$ m`,
      `$t$ 分で回る角は $${th}$。最も低い位置から始まるので $h=${H}-${R}\\cos${th}$（$t=0$ で $${H - R}$）：${CIRC[ans]}`,
      `$h=${H - R / 2}$ ⇔ $\\cos${th}=\\dfrac12$。初めては $${th}=\\dfrac{\\pi}{3}$ で $t=${Tp / 6}$`,
      `$h\\ge${H + R / 2}$ ⇔ $\\cos${th}\\le-\\dfrac12$ ⇔ $\\dfrac{2\\pi}{3}\\le${th}\\le\\dfrac{4\\pi}{3}$。時間は $\\dfrac13$ 周分で $${Tp / 3}$ 分`,
    ],
    point: "回転の問題は「中心の高さ ± 半径 × cos（または sin）」。$t=0$ でどこにいるかを代入して、式の符号と cos・sin を決める。",
    detail: [
      `方針：中心から見たゴンドラの角度は時間に比例する。1周 $${Tp}$ 分なので、$t$ 分で $\\dfrac{2\\pi}{${Tp}}t$ だけ回る。`,
      `最も高い位置：中心より半径だけ上で $${H + R}$ m。`,
      `式の選び方：$t=0$ を代入して $h=${H - R}$（最も低い位置）になるものを選ぶ。$${H}-${R}\\cos0=${H - R}$ となるのは $h=${H}-${R}\\cos${th}$ だけ。`,
      `sin の式は $t=0$ で $h=${H}$（中心と同じ高さ）になるので不適。$+\\cos$ は最も高い位置から始まる式。`,
      `高さ $${H - R / 2}$ m：$\\cos${th}=\\dfrac12$。$0<${th}$ で最初の解は $\\dfrac{\\pi}{3}$ なので $t=\\dfrac{${Tp}}{6}=${Tp / 6}$。`,
      `高さ $${H + R / 2}$ m 以上：$\\cos${th}\\le-\\dfrac12$。1周（$0$〜$2\\pi$）のうち $\\dfrac{2\\pi}{3}$〜$\\dfrac{4\\pi}{3}$ の $\\dfrac{2\\pi}{3}$ 分、つまり $\\dfrac13$ 周で $${Tp / 3}$ 分。`,
      `よくあるまちがい：高さ $${H + R / 2}$ m の時刻を1つだけ求めて終わる。「以上である時間」は、上がるときと下がるときの2つの時刻の差。`,
    ],
    v: { H, R, Tp, list },
  };
});

// log10 2 = 0.3010、log10 3 = 0.4771 で表せる割合（2^a 3^b 10^e）
const RATIOS = [
  { t: "0.8", a: 3, b: 0, e: -1 }, { t: "0.9", a: 0, b: 2, e: -1 }, { t: "0.6", a: 1, b: 1, e: -1 }, { t: "0.72", a: 3, b: 2, e: -2 },
  { t: "0.96", a: 5, b: 1, e: -2 }, { t: "0.75", a: -2, b: 1, e: 0 }, { t: "0.54", a: 1, b: 3, e: -2 }, { t: "0.64", a: 6, b: 0, e: -2 },
];
add("xa-clog", "func", "Ⅱ", 4, "［共通テスト］くり返し減る量を常用対数で見積もる", (t, F) => {
  const R = t.pick(RATIOS), k = t.ri(1, 3);
  const Li = R.a * 3010 + R.b * 4771 + R.e * 10000; // log10 r の 10000 倍（近似値）
  need(Li < 0);
  const x1 = (k * 10000) / -Li, x2 = 3010 / -Li;
  const n1 = Math.floor(x1) + 1, n2 = Math.floor(x2) + 1;
  // 近似の値で境目に近すぎないように（本当の値でも同じ答えになるか）
  const tl = Math.log10(Number(R.t));
  need(Math.floor(k / -tl) + 1 === n1 && Math.floor(Math.log10(2) / -tl) + 1 === n2);
  need(x1 - Math.floor(x1) > 0.03 && Math.ceil(x1) - x1 > 0.03 && x2 - Math.floor(x2) > 0.03 && Math.ceil(x2) - x2 > 0.03);
  need(n1 <= 999 && n2 >= 2);
  const pct = Math.round(Number(R.t) * 100), goal = k === 1 ? "10" : k === 2 ? "1" : "0.1";
  const L2 = R.a ? `${R.a === 1 ? "" : R.a === -1 ? "-" : R.a}\\log_{10}2` : "", L3 = R.b ? `${R.b === 1 ? "" : R.b}\\log_{10}3` : "";
  const expr = [L2, L3].filter(Boolean).join("+").replace("+-", "-") + (R.e ? sg(R.e) : "");
  return {
    talk: [["花子", `水そうのフィルターは、水を1回通すごとに汚れの量が ${pct}% になるんだって。`], ["太郎", `$n$ 回通すと、汚れは最初の $${R.t}^n$ 倍だね。$${R.t}^n$ がいつ小さくなるかは、両辺の常用対数をとればわかりそう。`]],
    q: `$\\log_{10}2=0.3010$、$\\log_{10}3=0.4771$ とする。<br>(1) $\\log_{10}${R.t}$ の値を小数第4位まで求めよ。<br>(2) 汚れの量が初めて最初の ${goal}% より少なくなるのは、何回通したときか。<br>(3) 汚れの量が初めて最初の半分より少なくなるのは、何回通したときか。`,
    form: `(1) $\\log_{10}${R.t}=${F.dec(Li, 4)}$<br>(2) $${F.n(n1)}$ 回<br>(3) $${F.n(n2)}$ 回`,
    steps: [
      `(1) $\\log_{10}${R.t}=${expr}=${(Li / 10000).toFixed(4)}$`,
      `(2) $${R.t}^n<10^{${-k}}$ の両辺の常用対数：$n\\times(${(Li / 10000).toFixed(4)})<${-k}$`,
      `負の数で割ると向きが変わる：$n>\\dfrac{${k}}{${(-Li / 10000).toFixed(4)}}=${x1.toFixed(2)}\\cdots$ より $n=${n1}$`,
      `(3) $${R.t}^n<\\dfrac12$：$n\\times(${(Li / 10000).toFixed(4)})<-0.3010$ より $n>${x2.toFixed(2)}\\cdots$、$n=${n2}$`,
    ],
    point: "「$r^n<c$」は両辺の常用対数をとって $n\\log_{10}r<\\log_{10}c$。$0<r<1$ なら $\\log_{10}r<0$ なので、割るときに不等号の向きが変わる。",
    detail: [
      `方針：$n$ 回後の量は最初の $${R.t}^n$ 倍。「〜より少ない」を不等式にし、常用対数で $n$ をとり出す。`,
      `(1)：$${R.t}$ を $2$ と $3$ と $10$ の累乗で表すと、$\\log_{10}${R.t}=${expr}$。数値を入れて $${(Li / 10000).toFixed(4)}$。`,
      `(2)：最初の ${goal}% は $10^{${-k}}$ 倍。$${R.t}^n<10^{${-k}}$ の対数をとると $${(Li / 10000).toFixed(4)}\\,n<${-k}$。`,
      `$${(Li / 10000).toFixed(4)}$ は負なので、両辺をこれで割ると $n>${x1.toFixed(3)}\\cdots$。これをみたす最小の整数は $${n1}$。`,
      `(3)：$\\log_{10}\\dfrac12=-0.3010$。$${(Li / 10000).toFixed(4)}\\,n<-0.3010$ より $n>${x2.toFixed(3)}\\cdots$、最小の整数は $${n2}$。`,
      `確かめ：$n=${n2 - 1}$ では $${R.t}^{${n2 - 1}}\\fallingdotseq${(Number(R.t) ** (n2 - 1)).toFixed(3)}$ でまだ半分以上、$n=${n2}$ で $${(Number(R.t) ** n2).toFixed(3)}$ と半分より小さい。`,
      `よくあるまちがい：負の数で割るのに不等号の向きを変えず、$n<\\cdots$ としてしまう。`,
    ],
    v: { r: Number(R.t), k },
  };
});

add("xa-cmotion", "integ", "Ⅱ", 5, "［共通テスト］速度のグラフから位置と道のり", (t, F) => {
  const k = t.pick([1, 2, 3, 6]), p = t.ri(1, 4), q = t.ri(p + 1, 3 * p);
  const xp = fr(-k * p ** 3, 6), back = fr(3 * p, 2), xq = fr(k * q * q * (2 * q - 3 * p), 6);
  const dist = fsub(xq, fmul(fi(2), xp));
  need(small(xp, xq, dist));
  const sgq = Math.sign(2 * q - 3 * p), ans = sgq > 0 ? 0 : sgq < 0 ? 1 : 2;
  const vt = P([[k, "t^2"], [-k * p, "t"]]);
  return {
    talk: [["太郎", `数直線上を動く点 Q の速度が $v(t)=${vt}$ で、グラフは下の図のようになるよ。`], ["花子", "速度が負の間は負の向きに進むから、位置は速度の定積分で、道のりは $|v(t)|$ の定積分だね。"]],
    q: `点 Q は時刻 $t=0$ に原点を出発し、時刻 $t$ における速度が $v(t)=${vt}$ $(0\\le t\\le${q})$ である。<br>(1) 時刻 $t=${p}$ における Q の位置を求めよ。<br>(2) Q が出発後に再び原点を通る時刻を求めよ。<br>(3) $t=0$ から $t=${q}$ までに Q が動いた道のりを求めよ。また、$t=${q}$ での Q の位置について正しいものを ⓪〜② のうちから一つ選べ。`,
    fig: plotSVG((x) => k * x * (x - p), 0, q, { marks: [p, q], label: "速度のグラフ", xl: "t", yl: "v" }),
    choices: ["原点より正の側にある", "原点より負の側にある", "原点にある"],
    form: `(1) $${F.f(xp)}$<br>(2) $t=${F.f(back)}$<br>(3) 道のり $${F.f(dist)}$、位置 ${F.ch(ans, 3)}`,
    steps: [
      `位置 $x(t)=\\displaystyle\\int_0^t v(s)\\,ds=${k === 1 ? "" : k}\\left(\\dfrac{t^3}{3}-\\dfrac{${p}t^2}{2}\\right)$`,
      `(1) $x(${p})=${ftex(xp)}$`,
      `(2) $x(t)=0$ ⇔ $t^2(2t-${3 * p})=0$。$t>0$ で $t=${ftex(back)}$`,
      `(3) $0\\le t\\le${p}$ で $v\\le0$、$${p}\\le t\\le${q}$ で $v\\ge0$。道のり $=-x(${p})+\\{x(${q})-x(${p})\\}=${ftex(dist)}$`,
      `$x(${q})=${ftex(xq)}$ なので ${CIRC[ans]}`,
    ],
    point: "位置は $\\int v\\,dt$（向きつき）、道のりは $\\int|v|\\,dt$（向きなし）。$v$ の符号が変わる時刻で区切って計算する。",
    detail: [
      `方針：速度を積分すると位置の変化、速さ $|v|$ を積分すると道のり。グラフで $v<0$ の部分（$t$ 軸より下）に注意する。`,
      `位置：$x(t)=\\displaystyle\\int_0^t(${vt.replace(/t/g, "s")})\\,ds=${k === 1 ? "" : k}\\left(\\dfrac{t^3}{3}-\\dfrac{${p}}{2}t^2\\right)$。`,
      `(1)：$x(${p})=${ftex(xp)}$。はじめは $v<0$ なので負の向きに進んでいる。`,
      `(2)：$x(t)=\\dfrac{${k}}{6}t^2(2t-${3 * p})=0$。$t>0$ の解は $t=${ftex(back)}$。$t=${p}$ で向きを変えて戻ってくる。`,
      `(3)：$0\\le t\\le${p}$ の道のりは $|x(${p})|=${ftex(fmul(fi(-1), xp))}$。$${p}\\le t\\le${q}$ は正の向きに $x(${q})-x(${p})=${ftex(fsub(xq, xp))}$ 進む。`,
      `合計の道のり $${ftex(dist)}$。位置は $x(${q})=${ftex(xq)}$ で、${ans === 0 ? "正" : ans === 1 ? "負" : "0"}${ans === 2 ? "（原点）" : "の側"}。`,
      `よくあるまちがい：道のりを $\\displaystyle\\int_0^{${q}}v(t)\\,dt=x(${q})$ としてしまう。これは位置の変化で、戻った分が差し引かれている。`,
    ],
    v: { k, p, q },
  };
});

/* =====================================================================
   3. 記述の流れ（証明・答案の手順を正しい順に並べかえる）
   gen(t) → { q, steps:[正しい順の文], point, detail, v }。shuffle は makeProblem7 が seed で決める
   ===================================================================== */
const ORD = (what) => `次のカードは、${what}を書いた答案を、いくつかの文に分けたものである。正しい答案になるように、最初の文から順に選んで並べかえよ。`;
const ordAdd = (id, u, c, lv, title, gen) => add(id, u, c, lv, title, gen, "order");
const nk = (j) => (j === 0 ? "n" : `(n${j > 0 ? "+" : "-"}${Math.abs(j)})`);

ordAdd("xa-pinduct", "seq", "B", 4, "［記述の流れ］数学的帰納法", (t) => {
  const kind = t.pick(["div", "sum", "frac"]);
  if (kind === "div") {
    const a = t.ri(3, 9), d = a - 1;
    return {
      q: `${ORD(`「すべての自然数 $n$ について $${a}^n-1$ は $${d}$ の倍数である」…（＊）を数学的帰納法で証明する答案`)}`,
      steps: [
        `[I] $n=1$ のとき、$${a}^1-1=${d}$ なので（＊）は成り立つ。`,
        `[II] $n=k$ のとき（＊）が成り立つと仮定し、$${a}^k-1=${d}m$（$m$ は整数）とおく。`,
        `$n=k+1$ のとき、$${a}^{k+1}-1=${a}\\cdot${a}^k-1=${a}(${d}m+1)-1$ と変形する。`,
        `これを整理すると $${a * d}m+${d}=${d}(${a}m+1)$ で、$${a}m+1$ は整数である。`,
        `よって、$n=k+1$ のときも（＊）は成り立つ。`,
        `[I]・[II] より、すべての自然数 $n$ について（＊）は成り立つ。`,
      ],
      point: "帰納法は「$n=1$ で確かめる → $n=k$ を仮定 → 仮定を使って $n=k+1$ を示す → まとめ」の4段。$n=k+1$ の式の中に、仮定の形（$" + `${a}^k` + "$）を作り出すのがコツ。",
      detail: [
        `全体の型：[I] 出発点（$n=1$）、[II] 「$n=k$ で正しければ $n=k+1$ でも正しい」、最後にまとめ、の順に書く。`,
        `[I] は具体的な数を代入するだけ。$${a}-1=${d}$ は $${d}$ の倍数。`,
        `[II] のはじめに仮定を書く。「$${d}$ の倍数」は、整数 $m$ を使って $${d}m$ と式にしておくと、あとで代入できる。`,
        `$n=k+1$ の式 $${a}^{k+1}-1$ を、仮定に出てくる $${a}^k$ を使って書き直す。$${a}^{k+1}=${a}\\cdot${a}^k$、$${a}^k=${d}m+1$。`,
        `整理して $${d}\\times(\\text{整数})$ の形にできれば、$${d}$ の倍数と言える。`,
        `「よって $n=k+1$ のときも成り立つ」で [II] が完成し、最後に [I]・[II] をまとめる。`,
        `よくあるまちがい：示したい $n=k+1$ の式を、はじめから正しいものとして使ってしまう。使ってよいのは $n=k$ の仮定だけ。`,
      ],
      v: { kind, a },
    };
  }
  if (kind === "sum") {
    return {
      q: ORD("「すべての自然数 $n$ について $\\displaystyle\\sum_{i=1}^{n}i(i+1)=\\dfrac{n(n+1)(n+2)}{3}$」…（＊）を数学的帰納法で証明する答案"),
      steps: [
        `[I] $n=1$ のとき、左辺 $=1\\cdot2=2$、右辺 $=\\dfrac{1\\cdot2\\cdot3}{3}=2$ なので（＊）は成り立つ。`,
        `[II] $n=k$ のとき（＊）が成り立つ、すなわち $\\displaystyle\\sum_{i=1}^{k}i(i+1)=\\dfrac{k(k+1)(k+2)}{3}$ と仮定する。`,
        `$n=k+1$ のとき、左辺 $=\\dfrac{k(k+1)(k+2)}{3}+(k+1)(k+2)$ となる。`,
        `これを $(k+1)(k+2)$ でくくると $\\dfrac{(k+1)(k+2)(k+3)}{3}$ となり、（＊）の右辺で $n=k+1$ とした式と一致する。`,
        `よって、$n=k+1$ のときも（＊）は成り立つ。`,
        `[I]・[II] より、すべての自然数 $n$ について（＊）は成り立つ。`,
      ],
      point: "和の等式の帰納法では、$n=k+1$ の左辺を「$n=k$ までの和（仮定で置きかえる）＋最後の1項」に分ける。",
      detail: [
        `全体の型：[I] $n=1$ の確認 → [II] 仮定 → $n=k+1$ の計算 → まとめ。`,
        `[I]：左辺と右辺を別々に計算し、等しいことを示す。`,
        `[II] の仮定は「$k$ 番目までの和」の式。これを書いておかないと、次の計算で使えない。`,
        `$n=k+1$ の左辺は、$k$ 番目までの和に $(k+1)(k+2)$ を足したもの。前の部分を仮定で置きかえる。`,
        `$(k+1)(k+2)$ でくくると $(k+1)(k+2)\\left(\\dfrac{k}{3}+1\\right)=\\dfrac{(k+1)(k+2)(k+3)}{3}$。`,
        `これが右辺の $n$ に $k+1$ を入れた式と同じなので、$n=k+1$ でも成り立つ。`,
        `よくあるまちがい：右辺を展開してしまい、目標の形 $\\dfrac{(k+1)(k+2)(k+3)}{3}$ と比べにくくなる。因数のまま進める。`,
      ],
      v: { kind },
    };
  }
  return {
    q: ORD("「すべての自然数 $n$ について $\\displaystyle\\sum_{i=1}^{n}\\dfrac{1}{i(i+1)}=\\dfrac{n}{n+1}$」…（＊）を数学的帰納法で証明する答案"),
    steps: [
      `[I] $n=1$ のとき、左辺 $=\\dfrac{1}{1\\cdot2}=\\dfrac12$、右辺 $=\\dfrac{1}{2}$ なので（＊）は成り立つ。`,
      `[II] $n=k$ のとき（＊）が成り立つ、すなわち $\\displaystyle\\sum_{i=1}^{k}\\dfrac{1}{i(i+1)}=\\dfrac{k}{k+1}$ と仮定する。`,
      `$n=k+1$ のとき、左辺 $=\\dfrac{k}{k+1}+\\dfrac{1}{(k+1)(k+2)}$ となる。`,
      `通分すると $\\dfrac{k(k+2)+1}{(k+1)(k+2)}=\\dfrac{(k+1)^2}{(k+1)(k+2)}=\\dfrac{k+1}{k+2}$ となる。`,
      `これは（＊）の右辺で $n=k+1$ とした式なので、$n=k+1$ のときも（＊）は成り立つ。`,
      `[I]・[II] より、すべての自然数 $n$ について（＊）は成り立つ。`,
    ],
    point: "$n=k+1$ の左辺は「仮定の式 ＋ 増えた1項」。通分したら分子が因数分解できる形になることが多い。",
    detail: [
      `全体の型：[I] → [II] の仮定 → $n=k+1$ の計算 → 結論 → まとめ。`,
      `[I]：$n=1$ のとき両辺とも $\\dfrac12$。`,
      `[II]：$k$ 項目までの和を $\\dfrac{k}{k+1}$ と仮定する。`,
      `$n=k+1$ では、増える項は $i=k+1$ の $\\dfrac{1}{(k+1)(k+2)}$。`,
      `通分すると分子は $k^2+2k+1=(k+1)^2$ となり、約分できる。`,
      `目標の $\\dfrac{k+1}{k+2}$ に一致したので、$n=k+1$ でも成り立つ。`,
      `よくあるまちがい：[I] を書かずに [II] だけで終える。出発点がないと、帰納法は完成しない。`,
    ],
    v: { kind },
  };
});

ordAdd("xa-pirrat", "num", "Ⅰ", 4, "［記述の流れ］背理法（√p が無理数）", (t) => {
  const p = t.pick([2, 3, 5, 7]);
  return {
    q: ORD(`「$\\sqrt{${p}}$ は無理数である」ことを背理法で証明する答案（有理数 $=\\dfrac{\\text{整数}}{\\text{自然数}}$、$${p}$ は素数であることを使う）`),
    steps: [
      `$\\sqrt{${p}}$ が無理数でない、すなわち有理数であると仮定する。`,
      `このとき、互いに素な自然数 $m,\\ n$ を用いて $\\sqrt{${p}}=\\dfrac{m}{n}$ と表せる。`,
      `両辺を2乗して分母をはらうと $m^2=${p}n^2$ となる。`,
      `$m^2$ は $${p}$ の倍数であり、$${p}$ は素数なので $m$ も $${p}$ の倍数である。そこで $m=${p}l$（$l$ は自然数）とおく。`,
      `これを代入すると $${p * p}l^2=${p}n^2$、すなわち $n^2=${p}l^2$ となり、$n$ も $${p}$ の倍数である。`,
      `$m,\\ n$ がともに $${p}$ の倍数となり、$m$ と $n$ が互いに素であることに矛盾する。`,
      `したがって、$\\sqrt{${p}}$ は無理数である。`,
    ],
    point: "背理法は「結論の否定を仮定 → 式にする → 矛盾を見つける → 結論」。$\\sqrt{p}=\\dfrac mn$ では「互いに素」を最初に決めておくのが、矛盾を作るための準備。",
    detail: [
      `全体の型：(1) 否定の仮定、(2) 仮定を式にする、(3)(4)(5) 式から性質を引き出す、(6) 矛盾、(7) 結論。`,
      `最初の文は必ず「〜と仮定する」。無理数であることの否定は「有理数である」。`,
      `有理数なので分数で書ける。「互いに素（これ以上約分できない）」と決めておくことが、最後の矛盾につながる。`,
      `2乗して $m^2=${p}n^2$。右辺が $${p}$ の倍数なので左辺も $${p}$ の倍数。`,
      `素数 $${p}$ について「$m^2$ が $${p}$ の倍数なら $m$ も $${p}$ の倍数」が成り立つ（素数でなければ成り立たない場合がある）。`,
      `$m=${p}l$ を代入すると、今度は $n$ も $${p}$ の倍数だとわかる。`,
      `$m$ と $n$ が共通の約数 $${p}$ をもつので、「互いに素」に矛盾。よって仮定がまちがいで、$\\sqrt{${p}}$ は無理数。`,
      `よくあるまちがい：「互いに素」と書かずに $\\dfrac mn$ とおく。それでは $m,\\ n$ が ${p} の倍数でも矛盾にならない。`,
    ],
    v: { p },
  };
});

ordAdd("xa-plogirr", "func", "Ⅱ", 5, "［記述の流れ］背理法（対数が無理数）", (t) => {
  const [a, b] = t.pick([[2, 3], [2, 5], [3, 2], [2, 7], [3, 5], [5, 2], [3, 7], [5, 3]]);
  return {
    q: ORD(`「$\\log_{${a}}${b}$ は無理数である」ことを背理法で証明する答案`),
    steps: [
      `$\\log_{${a}}${b}$ が有理数であると仮定する。`,
      `$${b}>1$ より $\\log_{${a}}${b}>0$ なので、自然数 $m,\\ n$ を用いて $\\log_{${a}}${b}=\\dfrac{m}{n}$ と表せる。`,
      `対数の定義から $${a}^{\\frac{m}{n}}=${b}$ である。`,
      `両辺を $n$ 乗すると $${a}^{m}=${b}^{n}$ となる。`,
      `$m\\ge1$ より左辺は $${a}$ の倍数であるが、右辺 $${b}^n$ の素因数は $${b}$ だけなので、$${a}$ の倍数ではない。`,
      `これは矛盾である。したがって、$\\log_{${a}}${b}$ は無理数である。`,
    ],
    point: "対数の背理法は「分数とおく → 指数の式に直す → $n$ 乗して整数どうしの等式 → 素因数が合わない」。正の数なので $m,\\ n$ を自然数にできることも書く。",
    detail: [
      `全体の型：否定の仮定 → 分数で表す → 指数に直す → 整数の等式 → 矛盾 → 結論。`,
      `最初に「有理数であると仮定」。`,
      `$\\log_{${a}}${b}>0$ を確認しておくと、分子 $m$ も分母 $n$ も自然数にできる（$m\\ge1$ を後で使う）。`,
      `$\\log_{${a}}${b}=\\dfrac mn$ は、定義から $${a}^{\\frac mn}=${b}$ という意味。`,
      `分数の指数は扱いにくいので、両辺を $n$ 乗して $${a}^m=${b}^n$ と整数どうしの式にする。`,
      `素因数分解の一意性：左辺は素因数 $${a}$ だけ、右辺は素因数 $${b}$ だけをもつので、等しくなれない。`,
      `よくあるまちがい：$m=0$ の場合を考え忘れる。$\\log_{${a}}${b}>0$ だから $m\\ge1$ で、左辺は必ず $${a}$ の倍数になる。`,
    ],
    v: { a, b },
  };
});

ordAdd("xa-pamgm", "num", "Ⅱ", 4, "［記述の流れ］相加平均と相乗平均の関係の証明", (t) => {
  if (t.ri(0, 1)) {
    return {
      q: ORD("「$a\\ge0,\\ b\\ge0$ のとき $a+b\\ge2\\sqrt{ab}$ が成り立ち、等号は $a=b$ のときに限る」ことの証明"),
      steps: [
        `（左辺）$-$（右辺）$=a+b-2\\sqrt{ab}$ が $0$ 以上であることを示す。`,
        `$a\\ge0,\\ b\\ge0$ なので $a=(\\sqrt{a})^2$、$b=(\\sqrt{b})^2$、$\\sqrt{ab}=\\sqrt{a}\\sqrt{b}$ と書ける。`,
        `よって $a+b-2\\sqrt{ab}=(\\sqrt{a})^2-2\\sqrt{a}\\sqrt{b}+(\\sqrt{b})^2$ である。`,
        `これは $(\\sqrt{a}-\\sqrt{b})^2$ に等しく、実数の2乗なので $0$ 以上である。`,
        `したがって $a+b\\ge2\\sqrt{ab}$ が成り立つ。`,
        `等号は $\\sqrt{a}-\\sqrt{b}=0$、すなわち $a=b$ のときに成り立つ。`,
      ],
      point: "不等式 $A\\ge B$ の証明は「$A-B\\ge0$」を示す。$\\sqrt{\\ }$ がある式は、$a=(\\sqrt a)^2$ と書きかえると平方の形が見える。",
      detail: [
        `全体の型：差をとる → 書きかえ → 平方の形にする → $0$ 以上 → 結論 → 等号の条件。`,
        `最初に「何を示すか」（差が $0$ 以上）を書いておくと、答案の流れが読み手に伝わる。`,
        `$a,\\ b\\ge0$ なので $\\sqrt a,\\ \\sqrt b$ は実数。これで $a=(\\sqrt a)^2$ と書ける。`,
        `$x^2-2xy+y^2=(x-y)^2$ の形（$x=\\sqrt a,\\ y=\\sqrt b$）。`,
        `実数の2乗は $0$ 以上なので、差は $0$ 以上。`,
        `等号の条件は、2乗の中身が $0$ のとき。`,
        `よくあるまちがい：両辺を2乗して比べる方法をとり、両辺が $0$ 以上であることを書き忘れる。`,
      ],
      v: { k: 0 },
    };
  }
  const k = t.ri(2, 9);
  return {
    q: ORD(`「$x>0$ のとき $x+\\dfrac{${k * k}}{x}\\ge${2 * k}$ が成り立つ」ことを、差をとって証明する答案`),
    steps: [
      `（左辺）$-$（右辺）を考えると $x+\\dfrac{${k * k}}{x}-${2 * k}$ である。`,
      `通分すると $\\dfrac{x^2-${2 * k}x+${k * k}}{x}$ となる。`,
      `分子を因数分解すると $\\dfrac{(x-${k})^2}{x}$ となる。`,
      `$x>0$ かつ $(x-${k})^2\\ge0$ なので、これは $0$ 以上である。`,
      `したがって $x+\\dfrac{${k * k}}{x}\\ge${2 * k}$ が成り立つ。`,
      `等号は $x-${k}=0$、すなわち $x=${k}$ のときに成り立つ。`,
    ],
    point: `相加平均と相乗平均の関係を使っても $x+\\dfrac{${k * k}}{x}\\ge2\\sqrt{${k * k}}=${2 * k}$ と1行で示せる。差をとる方法は、等号の条件もいっしょに見える。`,
    detail: [
      `全体の型：差をとる → 通分 → 因数分解 → 符号を判断 → 結論 → 等号。`,
      `差 $x+\\dfrac{${k * k}}{x}-${2 * k}$ の符号を調べればよい。`,
      `分母 $x$ で通分すると、分子は $x$ の2次式になる。`,
      `分子 $x^2-${2 * k}x+${k * k}$ は $(x-${k})^2$ と平方の形。`,
      `分母 $x>0$、分子 $\\ge0$ なので、分数全体は $0$ 以上。ここで $x>0$ の条件を使う。`,
      `等号の条件：分子が $0$、つまり $x=${k}$（これは $x>0$ をみたす）。`,
      `よくあるまちがい：通分で分母を払ったまま「$x^2-${2 * k}x+${k * k}\\ge0$ だから」と書き、$x>0$ を使ったことを書き忘れる。`,
    ],
    v: { k },
  };
});

ordAdd("xa-pineq", "num", "Ⅱ", 4, "［記述の流れ］不等式の証明（平方の和）", (t) => {
  const kind = t.pick(["abc", "cs", "abs"]);
  if (kind === "abc") return {
    q: ORD("「実数 $a,\\ b,\\ c$ について $a^2+b^2+c^2\\ge ab+bc+ca$」の証明"),
    steps: [
      `（左辺）$-$（右辺）を2倍した $2(a^2+b^2+c^2-ab-bc-ca)$ を考える。`,
      `これは $(a^2-2ab+b^2)+(b^2-2bc+c^2)+(c^2-2ca+a^2)$ と組み分けできる。`,
      `よって $(a-b)^2+(b-c)^2+(c-a)^2$ に等しい。`,
      `実数の2乗は $0$ 以上なので、この和は $0$ 以上である。`,
      `したがって $a^2+b^2+c^2\\ge ab+bc+ca$ が成り立つ。`,
      `等号は $a-b=b-c=c-a=0$、すなわち $a=b=c$ のときに成り立つ。`,
    ],
    point: "3文字の対称な式は、差を2倍すると $(a-b)^2+(b-c)^2+(c-a)^2$ のように平方の和にまとまる。",
    detail: [
      `全体の型：差（の2倍）→ 組み分け → 平方の和 → $0$ 以上 → 結論 → 等号。`,
      `2倍するのは、$a^2,\\ b^2,\\ c^2$ を2回ずつ使って3つの平方を作るため。`,
      `$a^2-2ab+b^2=(a-b)^2$ を3組作る。`,
      `平方の和は $0$ 以上。2倍しても符号は変わらないので、もとの差も $0$ 以上。`,
      `等号は3つの平方がすべて $0$ のとき。`,
      `よくあるまちがい：2倍したことを最後に戻し忘れて、「$2(\\cdots)\\ge0$」で終える。2倍しても $0$ 以上かどうかは変わらないことを一言書く。`,
    ],
    v: { kind },
  };
  if (kind === "cs") return {
    q: ORD("「実数 $a,\\ b,\\ x,\\ y$ について $(a^2+b^2)(x^2+y^2)\\ge(ax+by)^2$」の証明"),
    steps: [
      `（左辺）$-$（右辺）$=(a^2+b^2)(x^2+y^2)-(ax+by)^2$ を計算する。`,
      `展開すると $a^2x^2+a^2y^2+b^2x^2+b^2y^2-(a^2x^2+2abxy+b^2y^2)$ となる。`,
      `打ち消し合う項を消すと $a^2y^2-2abxy+b^2x^2$ が残る。`,
      `これは $(ay-bx)^2$ に等しく、$0$ 以上である。`,
      `したがって $(a^2+b^2)(x^2+y^2)\\ge(ax+by)^2$ が成り立つ。`,
      `等号は $ay=bx$ のときに成り立つ。`,
    ],
    point: "コーシー・シュワルツの不等式。差を展開すると、残る3項がちょうど1つの平方になる。",
    detail: [
      `全体の型：差 → 展開 → 消去 → 平方 → 結論 → 等号。`,
      `左辺の展開は4項、右辺の展開は3項。`,
      `$a^2x^2$ と $b^2y^2$ が打ち消し合い、$a^2y^2-2abxy+b^2x^2$ が残る。`,
      `$(ay)^2-2(ay)(bx)+(bx)^2=(ay-bx)^2$。`,
      `等号の条件 $ay=bx$ は、ベクトル $(a,b)$ と $(x,y)$ が平行であることを表す。`,
      `よくあるまちがい：$(ax+by)^2$ を $a^2x^2+b^2y^2$ と展開し、$2abxy$ を落とす。`,
    ],
    v: { kind },
  };
  return {
    q: ORD("「実数 $a,\\ b$ について $|a|+|b|\\ge|a+b|$」の証明"),
    steps: [
      `両辺とも $0$ 以上なので、両辺の2乗の差が $0$ 以上であることを示せばよい。`,
      `$(|a|+|b|)^2-|a+b|^2=(a^2+2|a||b|+b^2)-(a^2+2ab+b^2)$ である。`,
      `これを整理すると $2(|ab|-ab)$ となる。`,
      `$|ab|\\ge ab$ なので、これは $0$ 以上である。`,
      `よって $(|a|+|b|)^2\\ge|a+b|^2$ であり、両辺が $0$ 以上なので $|a|+|b|\\ge|a+b|$ が成り立つ。`,
      `等号は $|ab|=ab$、すなわち $ab\\ge0$ のときに成り立つ。`,
    ],
    point: "絶対値の不等式は「両辺が $0$ 以上 → 2乗して比べる」。$|a|^2=a^2$、$|a||b|=|ab|$ を使う。",
    detail: [
      `全体の型：方針（2乗で比べる）→ 2乗の差 → 整理 → 符号 → 結論 → 等号。`,
      `$A\\ge0,\\ B\\ge0$ のとき「$A\\ge B$ ⇔ $A^2\\ge B^2$」。この前提を最初に書く。`,
      `$|a|^2=a^2$、$|a+b|^2=(a+b)^2$ を使って展開する。`,
      `$2|a||b|-2ab=2(|ab|-ab)$。`,
      `どんな実数 $x$ でも $|x|\\ge x$ なので、$|ab|-ab\\ge0$。`,
      `2乗の大小から、もとの大小にもどすところで「両辺が $0$ 以上」を使う。`,
      `よくあるまちがい：両辺が $0$ 以上であることを書かずに2乗する。負の数どうしでは2乗すると大小が逆になることがある。`,
    ],
    v: { kind },
  };
});

ordAdd("xa-pint", "intg", "A", 4, "［記述の流れ］対偶で整数の性質を示す", (t) => {
  const m = t.pick([3, 5, 7]);
  const rs = Array.from({ length: m - 1 }, (_, i) => i + 1);
  const sq = rs.map((r) => (r * r) % m);
  return {
    q: ORD(`「整数 $n$ について、$n^2$ が $${m}$ の倍数ならば、$n$ は $${m}$ の倍数である」ことを、対偶を使って証明する答案`),
    steps: [
      `対偶「$n$ が $${m}$ の倍数でないならば、$n^2$ は $${m}$ の倍数でない」を示す。`,
      `$n$ が $${m}$ の倍数でないとき、整数 $k$ と $r=${rs.join(",\\ ")}$ のいずれかを用いて $n=${m}k+r$ と表せる。`,
      `このとき $n^2=${m * m}k^2+${2 * m}kr+r^2=${m}(${m}k^2+2kr)+r^2$ である。`,
      `$r^2=${rs.map((r) => r * r).join(",\\ ")}$ を $${m}$ で割った余りは、それぞれ $${sq.join(",\\ ")}$ で、どれも $0$ でない。`,
      `よって $n^2$ を $${m}$ で割った余りは $0$ でなく、$n^2$ は $${m}$ の倍数でない。`,
      `対偶が真であるから、もとの命題も真である。`,
    ],
    point: "「〜ならば〜の倍数」を直接示しにくいときは対偶。「倍数でない」は「余りが $1\\sim m-1$」と式にできるので扱いやすい。",
    detail: [
      `全体の型：対偶を宣言 → 仮定を式にする（余りで分類）→ 2乗を計算 → 余りを調べる → 結論 → もとの命題へ。`,
      `「$n^2$ が倍数 ⇒ $n$ が倍数」は、$n^2$ から $n$ を調べることになり直接は難しい。対偶なら $n$ から $n^2$ を調べればよい。`,
      `$${m}$ の倍数でない整数は、$${m}$ で割った余り $r$ が $${rs.join(",")}$ のどれか。`,
      `$n^2$ を展開すると、$${m}\\times(\\text{整数})+r^2$ の形。余りは $r^2$ の余りで決まる。`,
      `$r^2$ の余りをすべて調べると $${sq.join(",\\ ")}$。$0$ がないので、$n^2$ は $${m}$ の倍数でない。`,
      `命題とその対偶は真偽が一致するので、もとの命題も真。`,
      `よくあるまちがい：「逆」（$n$ が $${m}$ の倍数なら $n^2$ も倍数）を示してしまう。逆を示しても、もとの命題の証明にはならない。`,
    ],
    v: { m },
  };
});

ordAdd("xa-psqueeze", "seq", "Ⅲ", 5, "［記述の流れ］はさみうちの原理で極限を求める", (t) => {
  if (t.ri(0, 1)) {
    const k = t.ri(2, 5), m = t.ri(2, 5);
    return {
      q: ORD(`$\\displaystyle\\lim_{x\\to\\infty}\\dfrac{[${k}x]+${m}}{x}$ を求める答案（$[\\ ]$ はガウス記号で、$[y]$ は $y$ をこえない最大の整数）`),
      steps: [
        `ガウス記号の定義より $${k}x-1<[${k}x]\\le${k}x$ が成り立つ。`,
        `各辺に $${m}$ を加えると $${k}x+${m - 1}<[${k}x]+${m}\\le${k}x+${m}$ となる。`,
        `$x>0$ のとき各辺を $x$ で割ると $${k}+\\dfrac{${m - 1}}{x}<\\dfrac{[${k}x]+${m}}{x}\\le${k}+\\dfrac{${m}}{x}$ となる。`,
        `$x\\to\\infty$ のとき $${k}+\\dfrac{${m - 1}}{x}\\to${k}$、$${k}+\\dfrac{${m}}{x}\\to${k}$ である。`,
        `はさみうちの原理により $\\displaystyle\\lim_{x\\to\\infty}\\dfrac{[${k}x]+${m}}{x}=${k}$ である。`,
      ],
      point: "ガウス記号は $y-1<[y]\\le y$ ではさむのが定番。はさんだ両側が同じ値に近づくことを確かめてから、はさみうちを使う。",
      detail: [
        `全体の型：不等式を作る → 目的の式の形に変形 → 両側の極限 → はさみうち。`,
        `$[y]$ は $y$ 以下で、$y$ との差は1未満なので $y-1<[y]\\le y$。ここでは $y=${k}x$。`,
        `目的の式 $\\dfrac{[${k}x]+${m}}{x}$ に合わせて、まず $${m}$ を足す。`,
        `次に $x$ で割る。$x\\to\\infty$ を考えるので $x>0$ としてよく、不等号の向きは変わらない。`,
        `両側の式はどちらも $${k}$ に近づく。`,
        `両側が同じ値に近づくので、はさまれた式も $${k}$ に近づく。`,
        `よくあるまちがい：「$[${k}x]$ はだいたい $${k}x$」として直接 $${k}$ と答える。答えは合っても、不等式ではさむ記述がないと証明にならない。`,
      ],
      v: { k, m },
    };
  }
  const c = t.ri(2, 6), a = t.ri(2, 5);
  return {
    q: ORD(`$\\displaystyle\\lim_{n\\to\\infty}\\dfrac{${c}n+\\sin ${a}n}{n}$ を求める答案`),
    steps: [
      `すべての自然数 $n$ について $-1\\le\\sin${a}n\\le1$ が成り立つ。`,
      `各辺に $${c}n$ を加えると $${c}n-1\\le${c}n+\\sin${a}n\\le${c}n+1$ となる。`,
      `各辺を $n\\,(>0)$ で割ると $${c}-\\dfrac1n\\le\\dfrac{${c}n+\\sin${a}n}{n}\\le${c}+\\dfrac1n$ となる。`,
      `$n\\to\\infty$ のとき $${c}-\\dfrac1n\\to${c}$、$${c}+\\dfrac1n\\to${c}$ である。`,
      `はさみうちの原理により $\\displaystyle\\lim_{n\\to\\infty}\\dfrac{${c}n+\\sin${a}n}{n}=${c}$ である。`,
    ],
    point: "$\\sin$ や $\\cos$ は値が $-1$ 以上 $1$ 以下に限られるので、はさみうちの材料になる。極限が「振動する部分」をふくむときの定番。",
    detail: [
      `全体の型：$\\sin$ の範囲 → 足す → 割る → 両側の極限 → はさみうち。`,
      `$\\sin${a}n$ 自体は $n\\to\\infty$ で振動して極限をもたないので、そのままでは計算できない。`,
      `$-1\\le\\sin${a}n\\le1$ から出発して、目的の式の形に変形していく。`,
      `$n>0$ で割るので不等号の向きはそのまま。`,
      `$\\dfrac1n\\to0$ より両側とも $${c}$ に近づく。`,
      `結論：はさまれた式の極限も $${c}$。`,
      `よくあるまちがい：「$\\sin${a}n\\to0$」と考える。$\\sin${a}n$ は0に近づかず、$\\dfrac{\\sin${a}n}{n}$ が0に近づく。`,
    ],
    v: { c, a },
  };
});

ordAdd("xa-pexist", "diff", "Ⅲ", 4, "［記述の流れ］中間値の定理で解の存在と個数", (t) => {
  const p = t.ri(1, 5), a = t.ri(0, 3);
  const lo = a ** 3 + p * a, hi = (a + 1) ** 3 + p * (a + 1);
  need(hi - lo >= 2);
  const q = t.ri(lo + 1, hi - 1);
  const fa = lo - q, fb = hi - q;
  return {
    q: ORD(`「方程式 $x^3+${p === 1 ? "" : p}x-${q}=0$ は、ただ1つの実数解をもち、その解は $${a}<x<${a + 1}$ の範囲にある」ことの証明`),
    steps: [
      `$f(x)=x^3+${p === 1 ? "" : p}x-${q}$ とおくと、$f(x)$ はすべての実数で連続な関数である。`,
      `$f(${a})=${fa}<0$、$f(${a + 1})=${fb}>0$ である。`,
      `中間値の定理により、$${a}<x<${a + 1}$ の範囲に $f(x)=0$ をみたす $x$ が少なくとも1つ存在する。`,
      `次に、実数解がただ1つであることを示す。$f'(x)=3x^2+${p}>0$ である。`,
      `よって $f(x)$ はつねに増加するので、$f(x)=0$ をみたす $x$ は2つ以上存在しない。`,
      `以上より、方程式はただ1つの実数解をもち、その解は $${a}<x<${a + 1}$ の範囲にある。`,
    ],
    point: "「少なくとも1つある」は中間値の定理（連続・両はしで符号がちがう）、「ただ1つ」は単調性（増加または減少）で示す。2つを分けて書く。",
    detail: [
      `全体の型：関数をおく（連続）→ 両はしの値 → 中間値の定理で存在 → 微分 → 単調なので1つだけ → まとめ。`,
      `中間値の定理を使うには「連続」であることを先に書く必要がある。多項式の関数はつねに連続。`,
      `両はしの値：$f(${a})=${fa}$、$f(${a + 1})=${fb}$。符号がちがうことが大事。`,
      `連続な関数が負から正に変わるので、その間で必ず $0$ を通る。これで「存在」が示せる。`,
      `「ただ1つ」は別の議論。$f'(x)=3x^2+${p}$ は $x^2\\ge0$ よりつねに正。`,
      `つねに増加する関数は、同じ値（$0$）を2回とることがない。`,
      `よくあるまちがい：中間値の定理だけで「ただ1つ」まで言ってしまう。中間値の定理は個数については何も言わない。`,
    ],
    v: { p, q, a },
  };
});

ordAdd("xa-pdivis", "intg", "A", 4, "［記述の流れ］連続する整数の積で倍数を示す", (t) => {
  const k = t.ri(-2, 3);
  const poly = P([[1, "n^3"], [3 * k + 3, "n^2"], [3 * k * k + 6 * k + 2, "n"], [k ** 3 + 3 * k * k + 2 * k, ""]]);
  const fac = `${nk(k)}${nk(k + 1)}${nk(k + 2)}`;
  return {
    q: ORD(`「すべての整数 $n$ について、$${poly}$ は $6$ の倍数である」ことの証明`),
    steps: [
      `与えられた式を因数分解すると $${fac}$ となる。`,
      `これは連続する3つの整数の積である。`,
      `連続する3つの整数の中には、2の倍数が少なくとも1つ、3の倍数がちょうど1つふくまれる。`,
      `よって、この積は2の倍数であり、3の倍数でもある。`,
      `2と3は互いに素なので、この積は6の倍数である。`,
      `したがって、すべての整数 $n$ について $${poly}$ は $6$ の倍数である。`,
    ],
    point: "連続する $k$ 個の整数の積は $k!$ の倍数。まず因数分解して「連続する整数の積」の形を見つける。",
    detail: [
      `全体の型：因数分解 → 連続する整数の積と見る → 2の倍数・3の倍数をふくむ → 両方の倍数 → 6の倍数 → 結論。`,
      `因数分解：$${poly}$ は $${fac}$。展開して確かめるとよい。`,
      `$${nk(k)},\\ ${nk(k + 1)},\\ ${nk(k + 2)}$ は1ずつ増える3つの整数。`,
      `3つ続く整数には、偶数が1つか2つ、3の倍数がちょうど1つある。`,
      `積は、その偶数をふくむので2の倍数、3の倍数をふくむので3の倍数。`,
      `2の倍数かつ3の倍数で、2と3が互いに素なので6の倍数（最小公倍数が6）。`,
      `よくあるまちがい：「2の倍数かつ3の倍数だから6の倍数」で互いに素であることを書かない。たとえば「2の倍数かつ4の倍数」でも8の倍数とは限らない。`,
    ],
    v: { k },
  };
});

ordAdd("xa-pcontra", "num", "Ⅰ", 4, "［記述の流れ］背理法（少なくとも1つは〜）", (t) => {
  const k = t.ri(1, 9);
  if (t.ri(0, 1)) {
    return {
      q: ORD(`「実数 $x,\\ y$ について、$x+y>${2 * k}$ ならば、$x>${k}$ または $y>${k}$ である」ことを背理法で証明する答案`),
      steps: [
        `$x+y>${2 * k}$ であり、かつ結論「$x>${k}$ または $y>${k}$」が成り立たないと仮定する。`,
        `ド・モルガンの法則より、このとき $x\\le${k}$ かつ $y\\le${k}$ である。`,
        `2つの不等式を辺々加えると $x+y\\le${2 * k}$ となる。`,
        `これは $x+y>${2 * k}$ に矛盾する。`,
        `したがって、$x+y>${2 * k}$ ならば $x>${k}$ または $y>${k}$ である。`,
      ],
      point: "「または」の否定は「かつ」（ド・モルガン）。否定すると不等式が2つそろい、足し算で矛盾が出せる。",
      detail: [
        `全体の型：否定の仮定 → ド・モルガン → 計算 → 矛盾 → 結論。`,
        `背理法では「仮定はそのまま、結論だけを否定」して出発する。`,
        `「$x>${k}$ または $y>${k}$」の否定は「$x\\le${k}$ かつ $y\\le${k}$」。等号がつくことに注意。`,
        `同じ向きの不等式は辺々足してよい。`,
        `$x+y\\le${2 * k}$ と $x+y>${2 * k}$ は同時に成り立たないので矛盾。`,
        `よくあるまちがい：否定を「$x<${k}$ かつ $y<${k}$」と等号なしにしてしまう。$>$ の否定は $\\le$。`,
      ],
      v: { k },
    };
  }
  return {
    q: ORD(`「実数 $x,\\ y,\\ z$ について、$x+y+z>${3 * k}$ ならば、$x,\\ y,\\ z$ のうち少なくとも1つは $${k}$ より大きい」ことを背理法で証明する答案`),
    steps: [
      `$x+y+z>${3 * k}$ であり、かつ $x,\\ y,\\ z$ のどれも $${k}$ より大きくないと仮定する。`,
      `このとき $x\\le${k}$、$y\\le${k}$、$z\\le${k}$ がすべて成り立つ。`,
      `3つの不等式を辺々加えると $x+y+z\\le${3 * k}$ となる。`,
      `これは $x+y+z>${3 * k}$ に矛盾する。`,
      `したがって、$x,\\ y,\\ z$ のうち少なくとも1つは $${k}$ より大きい。`,
    ],
    point: "「少なくとも1つは〜」の否定は「すべて〜でない」。否定すると条件がそろうので、背理法と相性がよい。",
    detail: [
      `全体の型：否定の仮定 → 不等式に書く → 足す → 矛盾 → 結論。`,
      `「少なくとも1つは $${k}$ より大きい」の否定は「すべて $${k}$ 以下」。`,
      `3つの不等式 $x\\le${k}$、$y\\le${k}$、$z\\le${k}$ が使える。`,
      `辺々足すと $x+y+z\\le${3 * k}$。`,
      `仮定 $x+y+z>${3 * k}$ と矛盾するので、否定した仮定がまちがい。`,
      `よくあるまちがい：「1つだけ $${k}$ より大きい」と仮定してしまう。否定は「どれも大きくない」。`,
    ],
    v: { k },
  };
});

ordAdd("xa-pinfprime", "intg", "A", 5, "［記述の流れ］素数が無限にあることの証明", (t) => {
  if (t.ri(0, 1)) return {
    q: ORD("「素数は無限に存在する」ことを背理法で証明する答案"),
    steps: [
      `素数が有限個しかないと仮定し、それらをすべて $p_1,\\ p_2,\\ \\dots,\\ p_r$ とする。`,
      `$N=p_1p_2\\cdots p_r+1$ とおく。`,
      `$N$ は2以上の整数なので、ある素数 $q$ で割り切れる。`,
      `素数はすべて $p_1,\\ \\dots,\\ p_r$ のどれかなので、$q$ もそのどれかであり、$q$ は $p_1p_2\\cdots p_r$ を割り切る。`,
      `すると $N-p_1p_2\\cdots p_r=1$ も $q$ で割り切れることになる。`,
      `1を割り切る素数は存在しないので矛盾である。したがって、素数は無限に存在する。`,
    ],
    point: "「全部の積 + 1」は、どの素数で割っても1余る。この数が素因数をもつことと合わせて矛盾を作る。",
    detail: [
      `全体の型：有限と仮定して全部並べる → 新しい数 $N$ を作る → $N$ の素因数 → それはリストの中 → 1を割り切る → 矛盾。`,
      `「全部」を並べられるのは、有限個と仮定したから。`,
      `$N=p_1\\cdots p_r+1$ は、どの $p_i$ で割っても1余るように作った数。`,
      `2以上の整数は、少なくとも1つ素因数をもつ（素因数分解できる）。`,
      `その素因数 $q$ はリストのどれかなので、積 $p_1\\cdots p_r$ も割り切る。`,
      `2つの数 $N$ と $p_1\\cdots p_r$ を割り切れば、その差 1 も割り切る。1を割り切る素数はないので矛盾。`,
      `よくあるまちがい：「$N$ は素数である」と言い切る。$N$ 自体は素数とは限らない（例：$2\\cdot3\\cdot5\\cdot7\\cdot11\\cdot13+1=30031=59\\cdot509$）。言えるのは「リストにない素因数をもつ」こと。`,
    ],
    v: { kind: "euclid" },
  };
  return {
    q: ORD("「4で割って3余る素数は無限に存在する」ことを背理法で証明する答案"),
    steps: [
      `4で割って3余る素数が有限個しかないと仮定し、それらをすべて $p_1,\\ p_2,\\ \\dots,\\ p_r$ とする。`,
      `$N=4p_1p_2\\cdots p_r-1$ とおくと、$N$ は4で割って3余る奇数である。`,
      `奇数の素数は4で割って1余るか3余るかのどちらかであり、4で割って1余る数どうしの積は4で割って1余る。`,
      `よって、$N$ の素因数がすべて4で割って1余ることはなく、$N$ は4で割って3余る素因数 $q$ をもつ。`,
      `仮定より $q$ は $p_1,\\ \\dots,\\ p_r$ のどれかなので、$q$ は $4p_1p_2\\cdots p_r$ を割り切る。`,
      `すると $4p_1p_2\\cdots p_r-N=1$ も $q$ で割り切れて矛盾する。したがって、4で割って3余る素数は無限に存在する。`,
    ],
    point: "ユークリッドの証明の応用。「4で割って3余る」性質が積で保たれないこと（1余る数の積は1余る）を使って、リストにない素因数を見つける。",
    detail: [
      `全体の型：有限と仮定 → $N$ を作る → 素因数の余りを考える → 3余る素因数がある → それはリストの中 → 矛盾。`,
      `$N=4p_1\\cdots p_r-1$ は、$4\\times(\\text{整数})-1$ なので4で割ると3余る。奇数なので素因数2はもたない。`,
      `奇数の素数を4で割った余りは1か3。`,
      `$(4a+1)(4b+1)=4(4ab+a+b)+1$ なので、1余る数を何個かけても1余る。`,
      `$N$ は3余るので、素因数がすべて1余ることはありえない。3余る素因数 $q$ が必ずある。`,
      `$q$ はリストの中にあるので $4p_1\\cdots p_r$ を割り切り、差の1も割り切ることになって矛盾。`,
      `よくあるまちがい：$N=4p_1\\cdots p_r+3$ とおく。これだと $p_i=3$ のとき $N$ が3で割り切れ、矛盾が作れない。`,
    ],
    v: { kind: "4k3" },
  };
});

ordAdd("xa-ptangent", "diff", "Ⅱ", 4, "［記述の流れ］微分で不等式を証明する", (t) => {
  if (t.ri(0, 2) === 0) return {
    q: ORD("「すべての実数 $x$ について $e^x\\ge1+x$ が成り立つ」ことを、微分を使って証明する答案"),
    steps: [
      `$g(x)=e^x-1-x$ とおき、$g(x)\\ge0$ を示す。`,
      `$g'(x)=e^x-1$ である。`,
      `$x<0$ のとき $g'(x)<0$、$x>0$ のとき $g'(x)>0$ である。`,
      `よって $g(x)$ は $x=0$ で最小となり、最小値は $g(0)=1-1-0=0$ である。`,
      `したがって、すべての実数 $x$ について $g(x)\\ge0$、すなわち $e^x\\ge1+x$ が成り立つ。等号は $x=0$ のとき。`,
    ],
    point: "「$A\\ge B$」は「$f=A-B$ の最小値が $0$ 以上」と言いかえる。最小値は増減表で求める。",
    detail: [
      `全体の型：差の関数をおく → 微分 → 符号 → 最小値 → 結論。`,
      `$g(x)=e^x-(1+x)$ の最小値が $0$ 以上なら、不等式が成り立つ。`,
      `$e^x$ を微分すると $e^x$。`,
      `$e^x$ は増加関数で $e^0=1$ なので、$x<0$ で $e^x<1$、$x>0$ で $e^x>1$。`,
      `減少から増加に変わる $x=0$ で最小。`,
      `最小値 $0$ なので $g(x)\\ge0$。`,
      `よくあるまちがい：$g'(x)$ の符号を調べずに「$g(0)=0$ だから」で終える。1点の値だけでは最小値とはいえない。`,
    ],
    v: { kind: "exp" },
  };
  const a = t.ri(1, 4);
  return {
    q: ORD(`「$x\\ge0$ のとき $x^3+${2 * a ** 3}\\ge${3 * a * a}x$ が成り立つ」ことを、微分を使って証明する答案`),
    steps: [
      `$f(x)=x^3-${3 * a * a}x+${2 * a ** 3}$ とおき、$x\\ge0$ で $f(x)\\ge0$ を示す。`,
      `$f'(x)=3x^2-${3 * a * a}=3(x+${a})(x-${a})$ である。`,
      `$x\\ge0$ の範囲では、$0\\le x<${a}$ で $f'(x)<0$、$x>${a}$ で $f'(x)>0$ である。`,
      `よって、$x\\ge0$ における $f(x)$ の最小値は $f(${a})=${a ** 3}-${3 * a ** 3}+${2 * a ** 3}=0$ である。`,
      `したがって、$x\\ge0$ のとき $f(x)\\ge0$、すなわち $x^3+${2 * a ** 3}\\ge${3 * a * a}x$ が成り立つ。等号は $x=${a}$ のとき。`,
    ],
    point: "不等式の証明を「関数の最小値」の問題にする。範囲（$x\\ge0$）の中だけで増減を見る。",
    detail: [
      `全体の型：差の関数をおく → 微分して因数分解 → 範囲内の符号 → 最小値 → 結論。`,
      `移項して $f(x)=x^3-${3 * a * a}x+${2 * a ** 3}\\ge0$ を示せばよい。`,
      `$f'(x)=3(x^2-${a * a})=3(x+${a})(x-${a})$。`,
      `$x\\ge0$ では $x+${a}>0$ なので、$f'(x)$ の符号は $x-${a}$ の符号と同じ。`,
      `$x=${a}$ で減少から増加に変わるので、そこで最小。$f(${a})=0$。`,
      `最小値が $0$ なので、範囲全体で $f(x)\\ge0$。`,
      `別の見方：$f(x)=(x-${a})^2(x+${2 * a})$ と因数分解でき、$x\\ge0$ でこれは $0$ 以上。`,
      `よくあるまちがい：$x<0$ の部分まで増減を調べて、範囲の外の極大・極小を使ってしまう。`,
    ],
    v: { kind: "cubic", a },
  };
});

/* ---------- 外から使う ---------- */
export const MATH7_TYPES = T;
const BIG = T.filter((x) => x.id.startsWith("xa-b")).map((x) => x.id);
const CT = T.filter((x) => x.id.startsWith("xa-c")).map((x) => x.id);
const PROOF = T.filter((x) => x.id.startsWith("xa-p")).map((x) => x.id);

// 既存の単元に追加する型（units.js・add_math.js・add_premium.js の単元 id）
export const MATH7_UNIT_TYPES = {
  "m-quadmax": ["xa-bquadmax", "xa-cprice"],
  "m-setlogic": ["xa-pirrat", "xa-pcontra"],
  "m-proof": ["xa-pamgm", "xa-pineq"],
  "m-data": ["xa-cdata", "xa-cquart"],
  "m-prob": ["xa-bprob", "xa-ctable"],
  "m-int": ["xa-bint", "xa-pint", "xa-pdivis", "xa-pinfprime"],
  "m2-coord": ["xa-bcircle"],
  "m2-trig": ["xa-btrig", "xa-cwheel"],
  "m2-explog": ["xa-bexplog", "xa-clog", "xa-plogirr"],
  "m2-diff": ["xa-bcalc", "xa-cgraph", "xa-ptangent"],
  "m2-integ": ["xa-cmotion"],
  "m2-seq": ["xa-bseq", "xa-cseq", "xa-pinduct"],
  "m2-vec": ["xa-bvec", "xa-cvec"],
  "m3-lim": ["xa-blim", "xa-psqueeze"],
  "m3-diff": ["xa-pexist"],
  "m3-integ": ["xa-bvol"],
  "m3-cplx": ["xa-bcplx"],
  "pm-case": ["xa-bquadmax"],
  "pm-quad": ["xa-bexplog", "xa-cprice"],
  "pm-seq": ["xa-bseq", "xa-pinduct"],
  "pm-vec": ["xa-bvec", "xa-cvec"],
  "pm-calc": ["xa-bcalc", "xa-cmotion"],
  "pm-prob": ["xa-bprob", "xa-ctable"],
  "pm-int": ["xa-bint", "xa-pinfprime"],
  "pm-trig": ["xa-btrig"],
  "pm-limint": ["xa-blim"],
  "pm-ineq": ["xa-pamgm", "xa-pineq"],
  "pm-stat": ["xa-cdata"],
};

// 新しいプレミアム単元（add_premium.js の単元と同じ形）
export const MATH7_PREMIUM_UNITS = [
  { id: "pm-big", title: "大問演習（(1)(2)(3) と続く記述型）", one: "前の小問の結果を、次の小問の道具として使う",
    points: ["(1) は (2)(3) のための準備のことが多い。求めた式や値を、次で必ず使えないか考える", "文字定数がある問題は、軸や区間の位置で場合分けし、最後に場合ごとの答えを合わせる", "交点・一般解・接線など「1つの設定」を最初に式にしておくと、後の小問が計算だけになる", "最後の小問は「最小値＞0」「正の解の個数」など、条件の言いかえがかぎになる"],
    ex: "最小値 $m(a)$ を出す → $m(a)$ の最大値 → 「すべての $x$ で $f(x)>0$」⇔「$m(a)>0$」",
    trap: "場合分けの一部だけで答えを出して、残りの場合を忘れる", memo: "前の答えは次の道具",
    checks: [
      { q: "「$0\\le x\\le2$ のすべての $x$ で $f(x)>0$」と同じ条件は。", c: ["$0\\le x\\le2$ での $f(x)$ の最小値が正", "$f(0)>0$", "$f(2)>0$", "$f(x)$ の最大値が正"], why: "すべての値が正 ⇔ いちばん小さい値が正。" },
      { q: "$a_{n+1}=3a_n-4$ を $a_{n+1}-\\alpha=3(a_n-\\alpha)$ と変形するときの $\\alpha$ は。", c: ["$2$", "$-2$", "$4$", "$-4$"], why: "$\\alpha=3\\alpha-4$ を解いて $\\alpha=2$。" },
    ],
    types: BIG },
  { id: "pm-ct", title: "共通テスト本番形式（会話文・図表・日常の題材）", one: "会話の中に、使う式や方針のヒントがある",
    points: ["会話文は「だれが・どの式で」考えているかを読み、その式をそのまま使う", "⓪〜③ を選ぶ問題は、まず自分で答えを出してから選択肢と照らし合わせる", "グラフ・表は、軸の意味・単位・点線の位置を最初に確かめる", "日常の題材は「何を $x$（または $n$, $t$）とおくか」を決めれば、教科書の問題と同じになる"],
    ex: "観覧車：$t=0$ で一番下 → $h=(\\text{中心の高さ})-(\\text{半径})\\cos\\dfrac{2\\pi t}{T}$",
    trap: "$f'(x)$ のグラフを $f(x)$ のグラフと読みちがえる。どのグラフかを最初に確かめる", memo: "会話はヒント、図は軸から",
    checks: [
      { q: "$y=f'(x)$ のグラフで、$f(x)$ が極大になる点はどこか。", c: ["$f'(x)$ の符号が＋から−に変わる点", "$f'(x)$ のグラフの頂点", "$f'(x)$ の符号が−から＋に変わる点", "$f'(x)$ が最大の点"], why: "増加から減少に変わるところが極大。" },
      { q: "$0<r<1$ のとき、$r^n<0.01$ から $n$ の範囲を出すときに注意することは。", c: ["$\\log_{10}r<0$ で割るので不等号の向きが変わる", "$\\log_{10}r>0$ なので向きはそのまま", "$n$ は負になる", "対数はとれない"], why: "負の数で割ると不等号が逆向き。" },
      { q: "2つの事象 $A,\\ B$ が独立であることと同じものは。", c: ["$P(A\\cap B)=P(A)P(B)$", "$P(A\\cap B)=0$", "$P(A)=P(B)$", "$P(A\\cup B)=1$"], why: "独立 ⇔ 積の法則が成り立つ。" },
    ],
    types: CT },
  { id: "pm-proof", title: "記述の流れ（証明の組み立て）", one: "「仮定 → 変形 → 結論」の順に、1文ずつ理由をつなぐ",
    points: ["数学的帰納法は [I] $n=1$ → [II] $n=k$ を仮定 → $n=k+1$ を示す → まとめ", "背理法は、結論の否定を仮定 → 式にする → 矛盾 → 結論。「または」の否定は「かつ」", "不等式は（左辺）−（右辺）を平方の和や積の形にするか、差の関数の最小値を調べる", "存在は中間値の定理、ただ1つは単調性、極限ははさみうちと、示すことごとに道具を選ぶ"],
    ex: "$\\sqrt2$ が無理数：$\\sqrt2=\\dfrac mn$（互いに素）→ $m^2=2n^2$ → $m,\\ n$ がともに偶数 → 矛盾",
    trap: "示したい結論を途中で使ってしまう（帰納法で $n=k+1$ の式を先に正しいとするなど）", memo: "仮定から結論へ、一方通行",
    checks: [
      { q: "「$x>1$ または $y>1$」の否定は。", c: ["$x\\le1$ かつ $y\\le1$", "$x<1$ かつ $y<1$", "$x\\le1$ または $y\\le1$", "$x<1$ または $y<1$"], why: "ド・モルガン：または → かつ、$>$ → $\\le$。" },
      { q: "中間値の定理で「$a<x<b$ に $f(x)=0$ の解がある」と言うのに必要な条件は。", c: ["$f$ が連続で、$f(a)$ と $f(b)$ の符号がちがう", "$f$ が増加関数", "$f(a)=f(b)$", "$f'(x)>0$"], why: "連続であることと、両はしで符号が変わること。" },
    ],
    types: PROOF },
];

const hashStr = (str) => { let x = 5381; for (const ch of str) x = (Math.imul(x, 33) + ch.codePointAt(0)) | 0; return "h" + (x >>> 0).toString(36) + str.length; };
const cache = new Map();
export function makeProblem7(id, seed) {
  const key = `${id}:${seed}`;
  if (cache.has(key)) return cache.get(key);
  const tpl = T.find((x) => x.id === id);
  if (!tpl) return null;
  for (let k = 0; k < 600; k++) {
    const r = rng((seed + k * 7919) >>> 0);
    const t = {
      rand: r, ri: (a, b) => a + Math.floor(r() * (b - a + 1)), pick: (arr) => arr[Math.floor(r() * arr.length)],
      shuffle: (arr) => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
    };
    try {
      let p;
      if (tpl.kind === "order") {
        const { v, ...out } = tpl.gen(t);
        const idx = out.steps.map((_, i) => i);
        let sh = t.shuffle(idx);
        for (let n = 0; n < 20 && sh.every((x, i) => x === i); n++) sh = t.shuffle(idx); // そのままの順にはしない
        need(!sh.every((x, i) => x === i));
        p = { id, seed, lv: tpl.lv, title: tpl.title, kind: "order", ...out, shuffle: sh, sig: hashStr(out.q + out.steps.join("|")) };
        if (globalThis.__MATH7_TEST__) globalThis.__MATH7_TEST__.set(key, v);
      } else {
        const F = new Form();
        const { v, ...out } = tpl.gen(t, F);
        need(F.k <= 12); // 枠が多すぎる問題は作り直す
        p = { id, seed, lv: tpl.lv, title: tpl.title, kind: "mark", ...out, labels: Object.keys(F.ans), key: F.ans, opts: F.opts, sig: hashStr(out.q + out.form) };
        if (globalThis.__MATH7_TEST__) globalThis.__MATH7_TEST__.set(key, v); // テスト用（ふだんは何もしない）
      }
      cache.set(key, p);
      return p;
    } catch (e) { if (!(e instanceof Retry)) throw e; }
  }
  throw new Error("問題を作れませんでした: " + id);
}
