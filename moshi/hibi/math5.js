// 日々トレ（juken_app/app/lib）からコピー。直すときは元を直して tools/hibi/sync.mjs を動かす
// 数学の追加パターン（少ない分野をふやす：ベクトル・複素数平面・数学Ⅲの極限・微分（Ⅲ）・関数（Ⅲ）・指数対数・三角比の図形）。
// 形は math3.js と同じ（答えはア・イ…の枠に数字や「−」をマーク）。問題文・解説はこのアプリ用に自作。
// 型：{ id, u(まとめた単元), c(もとの科目), lv(1〜5), title, gen(t, F) → { q, form, steps, point, detail? } }
import { rng } from "./mc.js";

const LBL = [..."アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモ"];
class Retry extends Error {}
const need = (c) => { if (!c) throw new Retry(); };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
// 分数 [分子, 分母]（約分ずみ・分母は正）
const fr = (n, d) => { need(d !== 0); const g = gcd(n, d) || 1; const s = d < 0 ? -1 : 1; return [(s * n) / g, (s * d) / g]; };
const fi = (n) => [n, 1];
const fadd = ([a, b], [c, d]) => fr(a * d + b * c, b * d);
const fsub = (x, [c, d]) => fadd(x, [-c, d]);
const fmul = ([a, b], [c, d]) => fr(a * c, b * d);
const fdiv = ([a, b], [c, d]) => fr(a * d, b * c);
const fcmp = ([a, b], [c, d]) => a * d - c * b;
const ftex = ([n, d]) => (d === 1 ? `${n}` : `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${d}}`);
const fpa = (f) => (f[0] < 0 ? `\\left(${ftex(f)}\\right)` : ftex(f));
// 分数・負の数の2乗（かっこつき）
const fsq = (f) => (f[1] === 1 && f[0] >= 0 ? `${f[0]}^2` : `\\left(${ftex(f)}\\right)^2`);
const C = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };

class Form {
  constructor() { this.k = 0; this.ans = {}; this.opts = {}; }
  box(ch) { const l = LBL[this.k++]; this.ans[l] = ch; return `[${l}]`; }
  // 整数：1けたずつ枠、負なら先頭の枠が「−」
  n(v) { need(Number.isInteger(v)); return (v < 0 ? this.box("−") : "") + [...String(Math.abs(v))].map((c) => this.box(c)).join(""); }
  // 分数（整数なら整数の枠）。符号は先頭の枠
  f([num, den]) { if (den === 1) return this.n(num); return (num < 0 ? this.box("−") : "") + `\\dfrac{${this.n(Math.abs(num))}}{${this.n(den)}}`; }
}

// 式を書く道具
// 項の並び [[係数, 文字], ...] → 「2x^2-x+3」（係数0の項は書かない、係数±1は文字だけ）
const P = (list) => {
  let s = "";
  for (const [c, v] of list) {
    if (!c) continue;
    const a = Math.abs(c);
    s += (c < 0 ? "-" : s ? "+" : "") + (a === 1 && v ? "" : a) + v;
  }
  return s || "0";
};
// 係数が分数の項の並び [[分数, 文字], ...]
const FT = (list) => {
  let s = "";
  for (const [f, v] of list) {
    if (!f[0]) continue;
    const a = [Math.abs(f[0]), f[1]];
    s += (f[0] < 0 ? "-" : s ? "+" : "") + (a[0] === 1 && a[1] === 1 && v ? "" : ftex(a)) + v;
  }
  return s || "0";
};
const xm = (a, v = "x") => (a === 0 ? v : `${v}${a > 0 ? "-" : "+"}${Math.abs(a)}`);
const sg = (v) => (v ? (v > 0 ? "+" : "-") + Math.abs(v) : "");
// 符号つきの項：sv(-3, "x") → -3x、sv(1, "x") → +x、sv(0, "x") → なし（sg のあとに文字を続けると、0 のとき文字だけ残る）
const sv = (v, s) => (v ? (v > 0 ? "+" : "-") + (Math.abs(v) === 1 ? "" : Math.abs(v)) + s : "");
const pa = (v) => (v < 0 ? `(${v})` : `${v}`);
const pit = ([n, d]) => {
  const a = Math.abs(n), sgn = n < 0 ? "-" : "";
  if (n === 0) return "0";
  if (d === 1) return `${sgn}${a === 1 ? "" : a}\\pi`;
  return `${sgn}\\dfrac{${a === 1 ? "" : a}\\pi}{${d}}`;
};
const ctex = (a, b) => {
  const im = b === 1 ? "i" : b === -1 ? "-i" : `${b}i`;
  if (a === 0) return b === 0 ? "0" : im;
  return b === 0 ? `${a}` : `${a}${b > 0 ? "+" : "-"}${Math.abs(b) === 1 ? "" : Math.abs(b)}i`;
};
const pw = (base, k) => (k === 1 ? base : `${base}^{${k}}`);
// 文字の前の係数（1 は書かない、−1 は「−」だけ）
const cf = (k) => (k === 1 ? "" : k === -1 ? "-" : `${k}`);
// 式を「+」でつなぐ（先頭が − ならそのまま）
const jn = (s) => (s.startsWith("-") ? s : `+${s}`);
// (x-a) のかっこ（a=0 なら x）と、その2乗
const px = (a) => (a === 0 ? "x" : `(${xm(a)})`);
const sqx = (a) => (a === 0 ? "x^2" : `(${xm(a)})^2`);
// 分数の複素数 x+yi
const cft = (x, y) => {
  const ay = [Math.abs(y[0]), y[1]], im = `${ay[0] === 1 && ay[1] === 1 ? "" : ftex(ay)}i`;
  if (!y[0]) return ftex(x);
  return x[0] ? `${ftex(x)}${y[0] < 0 ? "-" : "+"}${im}` : `${y[0] < 0 ? "-" : ""}${im}`;
};

const T = [];
const add = (id, u, c, lv, title, gen) => T.push({ id, u, c, lv, title, gen });


// math5 で足した道具
const OV = (s) => `\\overrightarrow{\\mathrm{${s}}}`;
const VA = "\\vec{a}", VB = "\\vec{b}", VC = "\\vec{c}";
// 答えが枠に入る大きさか（分子・分母とも3けたまで）
const small = (...fs) => fs.every((f) => (Array.isArray(f) ? Math.abs(f[0]) <= 999 && f[1] <= 999 : Math.abs(f) <= 999));
// 係数の枠つきの和：最初はそのまま、2つ目から (…) に入れる
const lin = (F, cs, vs) => cs.map((c, i) => (i ? `+\\left(${F.f(c)}\\right)` : F.f(c)) + vs[i]).join("");
const pt3 = (X) => `(${X.join(",\\ ")})`;
const isSq = (n) => n >= 0 && Math.round(Math.sqrt(n)) ** 2 === n;
// √n を簡単にした形
const rt = (n) => {
  let k = 1, m = n;
  for (let d = 2; d * d <= m; d++) while (m % (d * d) === 0) { m /= d * d; k *= d; }
  return m === 1 ? `${k}` : `${k === 1 ? "" : k}\\sqrt{${m}}`;
};
const eT = (r) => (r === 0 ? "" : r === 1 ? "e" : `e^{${r}}`);
// t−(分数) を符号をそろえて書く
const tm = (f, v = "t") => (f[0] === 0 ? v : `${v}${f[0] < 0 ? "+" : "-"}${ftex([Math.abs(f[0]), f[1]])}`);
const fneg = (f) => [-f[0], f[1]];
const fabs = (f) => [Math.abs(f[0]), f[1]];
// z−α（α=0 なら z）
const zm = (a, b) => (a === 0 && b === 0 ? "z" : `z-(${ctex(a, b)})`);
// 複素数平面で使うきれいな数：r2=|z|^2、g=偏角（π/12 の何倍か）
const ZL = [
  { t: "1+i", r2: 2, g: 3 }, { t: "1-i", r2: 2, g: 21 }, { t: "-1+i", r2: 2, g: 9 }, { t: "-1-i", r2: 2, g: 15 },
  { t: "\\sqrt{3}+i", r2: 4, g: 2 }, { t: "-\\sqrt{3}+i", r2: 4, g: 10 }, { t: "\\sqrt{3}-i", r2: 4, g: 22 }, { t: "-\\sqrt{3}-i", r2: 4, g: 14 },
  { t: "1+\\sqrt{3}i", r2: 4, g: 4 }, { t: "-1+\\sqrt{3}i", r2: 4, g: 8 }, { t: "1-\\sqrt{3}i", r2: 4, g: 20 }, { t: "-1-\\sqrt{3}i", r2: 4, g: 16 },
  { t: "2i", r2: 4, g: 6 }, { t: "-2i", r2: 4, g: 18 }, { t: "-2", r2: 4, g: 12 },
];
const rT = (r2) => (r2 === 4 ? "2" : "\\sqrt{2}");
const argT = (g) => pit(fr(g, 12));
const polT = (z) => `${rT(z.r2)}\\left(\\cos${argT(z.g)}+i\\sin${argT(z.g)}\\right)`;

/* ================= ベクトル ================= */
add("x8-vecdiv", "vec", "C", 2, "内分点・外分点とベクトルの差", (t, F) => {
  const m1 = t.ri(1, 4), n1 = t.ri(1, 4), m2 = t.ri(1, 5), n2 = t.ri(1, 5);
  need(gcd(m1, n1) === 1 && gcd(m2, n2) === 1 && m2 !== n2);
  const p = fr(m1, m1 + n1), dx = fr(-n2, m2 - n2), dy = fr(m2, m2 - n2), cx = fsub(dx, p);
  return {
    q: `$\\triangle\\mathrm{OAB}$ において、辺 $\\mathrm{OA}$ を $${m1}:${n1}$ に内分する点を $\\mathrm{C}$、線分 $\\mathrm{AB}$ を $${m2}:${n2}$ に外分する点を $\\mathrm{D}$ とする。$${OV("OA")}=\\vec{a}$、$${OV("OB")}=\\vec{b}$ とするとき、$${OV("OD")}$ と $${OV("CD")}$ を $\\vec{a},\\ \\vec{b}$ で表せ。`,
    form: `$${OV("OD")}=${lin(F, [dx, dy], [VA, VB])}$、$${OV("CD")}=${lin(F, [cx, dy], [VA, VB])}$`,
    steps: [
      `$${OV("OC")}=${ftex(p)}\\vec{a}$`,
      `外分は「$${m2}:(-${n2})$ に内分」と考える：$${OV("OD")}=\\dfrac{-${n2}\\vec{a}+${m2}\\vec{b}}{${m2}-${n2}}=${FT([[dx, VA], [dy, VB]])}$`,
      `$${OV("CD")}=${OV("OD")}-${OV("OC")}=${FT([[dx, VA], [dy, VB]])}-${ftex(p)}\\vec{a}=${FT([[cx, VA], [dy, VB]])}$`,
    ],
    point: "外分は「$m:(-n)$ に内分」とみると、内分の公式 $\\dfrac{n\\vec a+m\\vec b}{m+n}$ がそのまま使える。終点から始点を引けば2点を結ぶベクトルになる。",
    v: { m1, n1, m2, n2 },
  };
});

add("x8-vecangle", "vec", "C", 3, "大きさの条件から内積となす角", (t, F) => {
  const p = t.ri(1, 5), q = t.ri(1, 5), deg = t.pick([60, 90, 120]), k = t.ri(1, 3), s = t.pick([1, -1]);
  const ab2 = deg === 60 ? p * q : deg === 120 ? -p * q : 0; // 2(a・b)
  const n = p * p + s * k * ab2 + k * k * q * q;
  need(n > 0);
  const ab = fr(ab2, 2), cs = deg === 60 ? "\\dfrac{1}{2}" : deg === 120 ? "-\\dfrac{1}{2}" : "0";
  const L = `|\\vec{a}${s > 0 ? "+" : "-"}${cf(k)}\\vec{b}|`;
  return {
    q: `$|\\vec{a}|=${p}$、$|\\vec{b}|=${q}$、$${L}=${rt(n)}$ のとき、内積 $\\vec{a}\\cdot\\vec{b}$ と、$\\vec{a}$ と $\\vec{b}$ のなす角 $\\theta$（$0^\\circ\\le\\theta\\le180^\\circ$）を求めよ。`,
    form: `$\\vec{a}\\cdot\\vec{b}=${F.f(ab)}$、$\\theta=${F.n(deg)}^\\circ$`,
    steps: [
      `両辺を2乗する：$${L}^2=|\\vec{a}|^2${s > 0 ? "+" : "-"}${2 * k}\\vec{a}\\cdot\\vec{b}+${cf(k * k)}|\\vec{b}|^2$`,
      `$${n}=${p * p}${s > 0 ? "+" : "-"}${2 * k}\\vec{a}\\cdot\\vec{b}+${k * k * q * q}$ より $\\vec{a}\\cdot\\vec{b}=${ftex(ab)}$`,
      `$\\cos\\theta=\\dfrac{\\vec{a}\\cdot\\vec{b}}{|\\vec{a}||\\vec{b}|}=${ftex(ab)}\\div${p * q}=${cs}$ より $\\theta=${deg}^\\circ$`,
    ],
    point: "大きさの条件は2乗して内積の式にする。$|\\vec a+k\\vec b|^2=|\\vec a|^2+2k\\,\\vec a\\cdot\\vec b+k^2|\\vec b|^2$。",
    v: { p, q, k, s, n },
  };
});

add("x8-vecfoot", "vec", "C", 3, "垂線の足の位置ベクトル", (t, F) => {
  const p = t.ri(2, 6), q = t.ri(2, 6), c = t.ri(-p * q + 1, p * q - 1);
  need(c < p * p && c < q * q);
  const den = p * p + q * q - 2 * c, s = fr(p * p - c, den), x = fsub(fi(1), s);
  const g = gcd(p * p - c, q * q - c), r1 = (p * p - c) / g, r2 = (q * q - c) / g;
  need(small(s, x, r1, r2));
  return {
    q: `$\\triangle\\mathrm{OAB}$ において $${OV("OA")}=\\vec{a}$、$${OV("OB")}=\\vec{b}$、$|\\vec{a}|=${p}$、$|\\vec{b}|=${q}$、$\\vec{a}\\cdot\\vec{b}=${c}$ とする。$\\mathrm{O}$ から直線 $\\mathrm{AB}$ に下ろした垂線を $\\mathrm{OH}$ とするとき、$${OV("OH")}$ を $\\vec{a},\\ \\vec{b}$ で表し、$\\mathrm{AH}:\\mathrm{HB}$ を求めよ。`,
    form: `$${OV("OH")}=${lin(F, [x, s], [VA, VB])}$、$\\mathrm{AH}:\\mathrm{HB}=${F.n(r1)}:${F.n(r2)}$`,
    steps: [
      `H は直線 AB 上なので $${OV("OH")}=(1-s)\\vec{a}+s\\vec{b}$ とおける`,
      `$${OV("OH")}\\perp${OV("AB")}$ より $\\{(1-s)\\vec{a}+s\\vec{b}\\}\\cdot(\\vec{b}-\\vec{a})=0$`,
      `展開：$(1-s)(\\vec{a}\\cdot\\vec{b}-|\\vec{a}|^2)+s(|\\vec{b}|^2-\\vec{a}\\cdot\\vec{b})=0$、$(1-s)\\cdot${pa(c - p * p)}+s\\cdot${pa(q * q - c)}=0$`,
      `$${den}s=${p * p - c}$ より $s=${ftex(s)}$。$${OV("OH")}=${FT([[x, VA], [s, VB]])}$`,
      `$\\mathrm{AH}:\\mathrm{HB}=s:(1-s)=${r1}:${r2}$`,
    ],
    point: "垂線の足は「直線上にある（1文字で表す）」と「垂直（内積 $0$）」の2つで決まる。$0<s<1$ なら H は線分 AB の上にある。",
    v: { p, q, c },
  };
});

add("x8-vecarea", "vec", "C", 3, "空間の3点がつくる三角形の面積", (t, F) => {
  const u = [t.ri(-3, 3), t.ri(-3, 3), t.ri(-3, 3)], w = [t.ri(-3, 3), t.ri(-3, 3), t.ri(-3, 3)];
  const cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const N = cr[0] ** 2 + cr[1] ** 2 + cr[2] ** 2;
  need(N > 0 && isSq(N));
  const A = [t.ri(-3, 3), t.ri(-3, 3), t.ri(-3, 3)], B = A.map((x, i) => x + u[i]), Cc = A.map((x, i) => x + w[i]);
  need([...B, ...Cc].every((x) => Math.abs(x) <= 6));
  const uu = u[0] ** 2 + u[1] ** 2 + u[2] ** 2, ww = w[0] ** 2 + w[1] ** 2 + w[2] ** 2, uw = u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
  const area = fr(Math.round(Math.sqrt(N)), 2);
  return {
    q: `座標空間の3点 $\\mathrm{A}${pt3(A)}$、$\\mathrm{B}${pt3(B)}$、$\\mathrm{C}${pt3(Cc)}$ について、内積 $${OV("AB")}\\cdot${OV("AC")}$ と $\\triangle\\mathrm{ABC}$ の面積を求めよ。`,
    form: `$${OV("AB")}\\cdot${OV("AC")}=${F.n(uw)}$、面積 $${F.f(area)}$`,
    steps: [
      `$${OV("AB")}=${pt3(u)}$、$${OV("AC")}=${pt3(w)}$`,
      `$|${OV("AB")}|^2=${uu}$、$|${OV("AC")}|^2=${ww}$、$${OV("AB")}\\cdot${OV("AC")}=${uw}$`,
      `面積 $=\\dfrac12\\sqrt{|${OV("AB")}|^2|${OV("AC")}|^2-(${OV("AB")}\\cdot${OV("AC")})^2}=\\dfrac12\\sqrt{${uu * ww}-${uw * uw}}=\\dfrac12\\sqrt{${N}}=${ftex(area)}$`,
    ],
    point: "面積の公式 $S=\\dfrac12\\sqrt{|\\vec u|^2|\\vec v|^2-(\\vec u\\cdot\\vec v)^2}$ は $\\dfrac12|\\vec u||\\vec v|\\sin\\theta$ を内積で書き直したもの。空間でもそのまま使える。",
    v: { A, B, Cc },
  };
});

add("x8-sphere", "vec", "C", 3, "直径の両端から決まる球面と切り口の円", (t, F) => {
  const A = [t.ri(-4, 4), t.ri(-4, 4), t.ri(-4, 4)], B = [t.ri(-4, 4), t.ri(-4, 4), t.ri(-4, 4)];
  need(A.every((x, i) => (x - B[i]) % 2 === 0) && A.some((x, i) => x !== B[i]));
  const M = A.map((x, i) => (x + B[i]) / 2), r2 = A.reduce((s, x, i) => s + (x - B[i]) ** 2, 0) / 4;
  const ax = t.ri(0, 2), h = t.ri(-4, 4), dd = M[ax] - h;
  need(dd !== 0 && dd * dd < r2);
  const cut = r2 - dd * dd, nm = "xyz"[ax];
  const eq = ["x", "y", "z"].map((v, i) => sqx(M[i]).replace(/x/g, v)).join("+");
  return {
    q: `座標空間の2点 $\\mathrm{A}${pt3(A)}$、$\\mathrm{B}${pt3(B)}$ を直径の両端とする球面を $S$ とする。$S$ の中心の座標と半径 $r$ の2乗を求めよ。また、$S$ を平面 $${nm}=${h}$ で切った切り口の円の半径を $\\rho$ とするとき、$\\rho^2$ を求めよ。`,
    form: `中心 $(${F.n(M[0])},\\ ${F.n(M[1])},\\ ${F.n(M[2])})$、$r^2=${F.n(r2)}$、$\\rho^2=${F.n(cut)}$`,
    steps: [
      `中心は AB の中点：$\\left(\\dfrac{${A[0]}+${pa(B[0])}}{2},\\ \\dfrac{${A[1]}+${pa(B[1])}}{2},\\ \\dfrac{${A[2]}+${pa(B[2])}}{2}\\right)=${pt3(M)}$`,
      `$r^2=\\left(\\dfrac{\\mathrm{AB}}{2}\\right)^2=\\dfrac{${4 * r2}}{4}=${r2}$。$S$：$${eq}=${r2}$`,
      `中心から平面 $${nm}=${h}$ までの距離は $|${M[ax]}-${pa(h)}|=${Math.abs(dd)}$`,
      `三平方の定理：$\\rho^2=r^2-${Math.abs(dd)}^2=${r2}-${dd * dd}=${cut}$`,
    ],
    point: "切り口の円は「球の中心から平面までの距離 $d$」と半径 $r$ で決まる：$\\rho^2=r^2-d^2$。中心は平面に下ろした垂線の足。",
    v: { A, B, ax, h },
  };
});

add("x8-veclineplane", "vec", "C", 4, "四面体で直線と平面の交点", (t, F) => {
  const RT = [[1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]];
  const [l1, l2] = t.pick(RT), [m1, m2] = t.pick(RT), [n1, n2] = t.pick(RT);
  const p = fr(l1, l1 + l2), q = fr(m1, m1 + m2), r = fr(n1, n1 + n2);
  const S = fadd(fadd(p, q), r), k = fdiv(fi(3), S);
  const x = fdiv(p, S), y = fdiv(q, S), z = fdiv(r, S);
  const g0 = S[0], g1 = 3 * S[1] - S[0], g = gcd(g0, g1), r1 = g0 / g, r2 = g1 / g;
  const th = (f) => fdiv(f, fi(3));
  need(small(x, y, z, r1, r2));
  return {
    q: `四面体 $\\mathrm{OABC}$ において、辺 $\\mathrm{OA}$、$\\mathrm{OB}$、$\\mathrm{OC}$ をそれぞれ $${l1}:${l2}$、$${m1}:${m2}$、$${n1}:${n2}$ に内分する点を $\\mathrm{L}$、$\\mathrm{M}$、$\\mathrm{N}$ とし、$\\triangle\\mathrm{LMN}$ の重心を $\\mathrm{G}$ とする。直線 $\\mathrm{OG}$ と平面 $\\mathrm{ABC}$ の交点を $\\mathrm{Q}$ とする。$${OV("OA")}=\\vec{a}$、$${OV("OB")}=\\vec{b}$、$${OV("OC")}=\\vec{c}$ とするとき、$${OV("OQ")}$ を $\\vec{a},\\ \\vec{b},\\ \\vec{c}$ で表し、$\\mathrm{OG}:\\mathrm{GQ}$ を求めよ。`,
    form: `$${OV("OQ")}=${lin(F, [x, y, z], [VA, VB, VC])}$、$\\mathrm{OG}:\\mathrm{GQ}=${F.n(r1)}:${F.n(r2)}$`,
    steps: [
      `$${OV("OG")}=\\dfrac13(${OV("OL")}+${OV("OM")}+${OV("ON")})=${FT([[th(p), VA], [th(q), VB], [th(r), VC]])}$`,
      `Q は直線 OG 上なので $${OV("OQ")}=k${OV("OG")}$ とおける`,
      `Q は平面 ABC 上なので、係数の和が $1$：$k\\left(${ftex(th(p))}+${ftex(th(q))}+${ftex(th(r))}\\right)=1$、$k=${ftex(k)}$`,
      `$${OV("OQ")}=${FT([[x, VA], [y, VB], [z, VC]])}$`,
      `$${OV("OQ")}=${ftex(k)}${OV("OG")}$ なので $\\mathrm{OG}:\\mathrm{GQ}=1:\\left(${ftex(k)}-1\\right)=${r1}:${r2}$`,
    ],
    point: "平面 ABC 上の点は $s\\vec a+t\\vec b+u\\vec c$（$s+t+u=1$）と書ける。直線上の点を $k$ 倍で表し、係数の和 $=1$ で $k$ を決める。",
    detail: [
      `方針：Q の条件は「直線 OG 上」と「平面 ABC 上」の2つ。前者から $${OV("OQ")}=k${OV("OG")}$、後者から「$\\vec a,\\ \\vec b,\\ \\vec c$ の係数の和が $1$」を使って $k$ を決める。`,
      `理由：平面 ABC 上の点は $${OV("OQ")}=${OV("OA")}+s${OV("AB")}+t${OV("AC")}=(1-s-t)\\vec a+s\\vec b+t\\vec c$ と書けるので、係数の和は必ず $1$。$\\vec a,\\ \\vec b,\\ \\vec c$ は同じ平面上にない（1次独立）ので、係数の表し方は1通り。`,
      `G：$${OV("OL")}=${ftex(p)}\\vec a$、$${OV("OM")}=${ftex(q)}\\vec b$、$${OV("ON")}=${ftex(r)}\\vec c$ より $${OV("OG")}=${FT([[th(p), VA], [th(q), VB], [th(r), VC]])}$。`,
      `係数の和：$k\\times${ftex(th(S))}=1$ より $k=${ftex(k)}$。`,
      `答え：$${OV("OQ")}=${ftex(k)}${OV("OG")}=${FT([[x, VA], [y, VB], [z, VC]])}$。`,
      `比：$\\mathrm{OQ}=${ftex(k)}\\,\\mathrm{OG}$ なので $\\mathrm{GQ}=\\left(${ftex(k)}-1\\right)\\mathrm{OG}$、$\\mathrm{OG}:\\mathrm{GQ}=${r1}:${r2}$。`,
      `確かめ：$${ftex(x)}+${ftex(y)}+${ftex(z)}=1$ で、Q が平面 ABC 上にあることが確かめられる。`,
      `よくあるまちがい：$${OV("OG")}$ の係数の和を $1$ にしてしまう（G は平面 LMN 上で、平面 ABC 上ではない）。また、$\\mathrm{OG}:\\mathrm{GQ}$ を $1:k$ と書いてしまう。`,
    ],
    v: { p, q, r },
  };
});

add("x8-volratio", "vec", "C", 4, "ベクトルの等式と四面体の体積比", (t, F) => {
  const al = t.ri(1, 5), be = t.ri(1, 5), ga = t.ri(1, 5), de = t.ri(1, 5), S = al + be + ga + de;
  const x = fr(be, S), y = fr(ga, S), z = fr(de, S), V1 = fr(al, S), g = gcd(al, be);
  const eqT = `${cf(al)}${OV("PO")}+${cf(be)}${OV("PA")}+${cf(ga)}${OV("PB")}+${cf(de)}${OV("PC")}=\\vec{0}`;
  const E = `\\dfrac{${cf(be)}\\vec a+${cf(ga)}\\vec b+${cf(de)}\\vec c}{${S - al}}`;
  return {
    q: `四面体 $\\mathrm{OABC}$ と点 $\\mathrm{P}$ が $${eqT}$ を満たす。$${OV("OA")}=\\vec{a}$、$${OV("OB")}=\\vec{b}$、$${OV("OC")}=\\vec{c}$ とするとき、$${OV("OP")}$ を $\\vec{a},\\ \\vec{b},\\ \\vec{c}$ で表せ。また、四面体 $\\mathrm{PABC}$ の体積は四面体 $\\mathrm{OABC}$ の体積の何倍か。さらに、四面体 $\\mathrm{PABC}$ と四面体 $\\mathrm{POBC}$ の体積の比を求めよ。`,
    form: `$${OV("OP")}=${lin(F, [x, y, z], [VA, VB, VC])}$、$${F.f(V1)}$ 倍、$${F.n(al / g)}:${F.n(be / g)}$`,
    steps: [
      `$${OV("OP")}=\\vec{p}$ として始点を O にそろえる：$${OV("PO")}=-\\vec{p}$、$${OV("PA")}=\\vec{a}-\\vec{p}$、$${OV("PB")}=\\vec{b}-\\vec{p}$、$${OV("PC")}=\\vec{c}-\\vec{p}$`,
      `代入すると $-${S}\\vec{p}+${cf(be)}\\vec{a}+${cf(ga)}\\vec{b}+${cf(de)}\\vec{c}=\\vec{0}$、$\\vec{p}=${FT([[x, VA], [y, VB], [z, VC]])}$`,
      `$\\vec{p}=\\dfrac{${S - al}}{${S}}\\cdot${E}$。この分数の点 E は係数の和が $1$ なので平面 ABC 上にあり、$\\mathrm{OP}:\\mathrm{PE}=${S - al}:${al}$`,
      `底面 ABC が共通なので、体積比は平面 ABC からの高さの比 $\\mathrm{PE}:\\mathrm{OE}=${al}:${S}$。よって $${ftex(V1)}$ 倍`,
      `同じように平面 OBC からの高さを比べると、四面体 POBC は OABC の $\\dfrac{${be}}{${S}}$ 倍。比は $${al}:${be}${g > 1 ? `=${al / g}:${be / g}` : ""}$`,
    ],
    point: "$\\alpha\\overrightarrow{\\mathrm{PO}}+\\beta\\overrightarrow{\\mathrm{PA}}+\\gamma\\overrightarrow{\\mathrm{PB}}+\\delta\\overrightarrow{\\mathrm{PC}}=\\vec 0$ なら、四面体 PABC・POBC・… の体積は $\\alpha:\\beta:\\gamma:\\delta$ に分かれる。",
    detail: [
      `方針：まず始点を O にそろえて $${OV("OP")}$ を求める。次に $${OV("OP")}$ を「平面 ABC 上の点 E」の何倍かで表し、高さの比を体積比に使う。`,
      `始点をそろえる：$${cf(al)}(-\\vec p)+${cf(be)}(\\vec a-\\vec p)+${cf(ga)}(\\vec b-\\vec p)+${cf(de)}(\\vec c-\\vec p)=\\vec 0$。$\\vec p$ の係数の合計は $-${S}$。`,
      `解く：$\\vec p=${FT([[x, VA], [y, VB], [z, VC]])}$。`,
      `理由（E をつくる）：$\\vec p=\\dfrac{${S - al}}{${S}}\\cdot${E}$ と変形すると、後ろの分数は係数の和が $1$ なので平面 ABC 上の点 E を表す。だから P は線分 OE を $${S - al}:${al}$ に内分する。`,
      `体積：四面体 PABC と OABC は底面 ABC が共通。高さは平面 ABC からの距離で、$\\mathrm{PE}:\\mathrm{OE}=${al}:${S}$。よって体積は $${ftex(V1)}$ 倍。`,
      `もう1つ：$\\vec a$ の係数 $\\dfrac{${be}}{${S}}$ は、同じ考え方で平面 OBC からの高さの比になる。四面体 POBC は OABC の $\\dfrac{${be}}{${S}}$ 倍なので、PABC：POBC $=${al}:${be}${g > 1 ? `=${al / g}:${be / g}` : ""}$。`,
      `確かめ：4つの四面体 PABC・POBC・POCA・POAB の体積の比は $${al}:${be}:${ga}:${de}$ で、合計 $${S}$ が OABC 全体になる。`,
      `よくあるまちがい：$${OV("PO")}$ を $\\vec p$ としてしまい、符号が逆になる。また、体積比を「$\\vec p$ の係数そのもの」と思い、$\\vec a$ の係数 $${ftex(x)}$ を PABC の比に使ってしまう。`,
    ],
    v: { al, be, ga, de },
  };
});

add("x8-veccircum", "vec", "C", 5, "三角形の外心・垂心の位置ベクトル", (t, F) => {
  const kind = t.pick(["circ", "orth"]), p = t.ri(2, 6), q = t.ri(2, 6), c = t.ri(-p * q + 1, p * q - 1);
  need(c !== 0);
  const det = p * p * q * q - c * c;
  let s, tt, R2;
  if (kind === "circ") { s = fr(q * q * (p * p - c), 2 * det); tt = fr(p * p * (q * q - c), 2 * det); R2 = fadd(fmul(s, fr(p * p, 2)), fmul(tt, fr(q * q, 2))); }
  else { s = fr(c * (q * q - c), det); tt = fr(c * (p * p - c), det); R2 = fmul(fi(c), fadd(s, tt)); }
  need(small(s, tt, R2));
  const X = kind === "circ" ? "P" : "H", nm = kind === "circ" ? "外心" : "垂心";
  const r1 = kind === "circ" ? fr(p * p, 2) : fi(c), r2 = kind === "circ" ? fr(q * q, 2) : fi(c);
  const sys = [`$${P([[p * p, "s"], [c, "t"]])}=${ftex(r1)}$`, `$${P([[c, "s"], [q * q, "t"]])}=${ftex(r2)}$`];
  const cond = kind === "circ"
    ? [`辺 OA の中点を M とすると $\\mathrm{MP}\\perp\\mathrm{OA}$：$\\left(${OV("OP")}-\\dfrac12\\vec a\\right)\\cdot\\vec a=0$ より $${OV("OP")}\\cdot\\vec a=\\dfrac12|\\vec a|^2=${ftex(r1)}$`,
      `同じく辺 OB について $${OV("OP")}\\cdot\\vec b=\\dfrac12|\\vec b|^2=${ftex(r2)}$`]
    : [`$\\mathrm{AH}\\perp\\mathrm{OB}$：$(${OV("OH")}-\\vec a)\\cdot\\vec b=0$ より $${OV("OH")}\\cdot\\vec b=\\vec a\\cdot\\vec b=${c}$`,
      `$\\mathrm{BH}\\perp\\mathrm{OA}$：$(${OV("OH")}-\\vec b)\\cdot\\vec a=0$ より $${OV("OH")}\\cdot\\vec a=${c}$`];
  return {
    q: `$\\triangle\\mathrm{OAB}$ において $${OV("OA")}=\\vec{a}$、$${OV("OB")}=\\vec{b}$、$|\\vec{a}|=${p}$、$|\\vec{b}|=${q}$、$\\vec{a}\\cdot\\vec{b}=${c}$ とする。$\\triangle\\mathrm{OAB}$ の${nm}を $\\mathrm{${X}}$ とし、$${OV("O" + X)}=s\\vec{a}+t\\vec{b}$ と表すとき、$s,\\ t$ と $|${OV("O" + X)}|^2$ を求めよ。`,
    form: `$s=${F.f(s)}$、$t=${F.f(tt)}$、$|${OV("O" + X)}|^2=${F.f(R2)}$`,
    steps: [
      ...cond,
      `$${OV("O" + X)}=s\\vec a+t\\vec b$ を代入：${sys[0]}、${sys[1]}`,
      `解くと $s=${ftex(s)}$、$t=${ftex(tt)}$`,
      `$|${OV("O" + X)}|^2=${OV("O" + X)}\\cdot(s\\vec a+t\\vec b)=s\\cdot${fpa(r1)}+t\\cdot${fpa(r2)}=${ftex(R2)}$`,
    ],
    point: kind === "circ" ? "外心は「各辺の中点で垂直」。$\\overrightarrow{\\mathrm{OP}}\\cdot\\vec a=\\dfrac12|\\vec a|^2$ の形にすると連立1次方程式になる。" : "垂心は「頂点から向かいの辺に垂直」。$\\overrightarrow{\\mathrm{AH}}\\cdot\\vec b=0$ と $\\overrightarrow{\\mathrm{BH}}\\cdot\\vec a=0$ の2本で決まる。",
    detail: [
      `方針：${nm}の性質を「内積 $=$ 決まった数」の2本の式にし、$${OV("O" + X)}=s\\vec a+t\\vec b$ を代入して $s,\\ t$ の連立1次方程式を解く。`,
      kind === "circ"
        ? `理由：外心は3頂点から等距離なので、各辺の垂直二等分線の交点。OA の中点 M について $\\overrightarrow{\\mathrm{MP}}\\perp\\vec a$、つまり $\\left(${OV("OP")}-\\dfrac12\\vec a\\right)\\cdot\\vec a=0$。`
        : `理由：垂心は3本の垂線の交点。2本で決まるので、A から OB への垂線（$\\overrightarrow{\\mathrm{AH}}\\perp\\vec b$）と B から OA への垂線（$\\overrightarrow{\\mathrm{BH}}\\perp\\vec a$）を使う。`,
      `式にする：$${OV("O" + X)}\\cdot\\vec a=${ftex(r1)}$、$${OV("O" + X)}\\cdot\\vec b=${ftex(r2)}$。ここで $|\\vec a|^2=${p * p}$、$|\\vec b|^2=${q * q}$、$\\vec a\\cdot\\vec b=${c}$。`,
      `連立：${sys[0]}、${sys[1]}。`,
      `解く：行列式にあたる値は $${p * p}\\cdot${q * q}-${pa(c)}^2=${det}$。$s=${ftex(s)}$、$t=${ftex(tt)}$。`,
      `大きさ：$|${OV("O" + X)}|^2=s(${OV("O" + X)}\\cdot\\vec a)+t(${OV("O" + X)}\\cdot\\vec b)=${ftex(s)}\\cdot${fpa(r1)}+${ftex(tt)}\\cdot${fpa(r2)}=${ftex(R2)}$。`,
      kind === "circ"
        ? `確かめ：外接円の半径 $R$ について $R^2=${ftex(R2)}$。$|${OV("AP")}|^2=|${OV("OP")}-\\vec a|^2=R^2-2\\cdot${ftex(r1)}+${p * p}=R^2$ となり、A からの距離も同じになる。`
        : `確かめ：3本目の垂線の条件$\\overrightarrow{\\mathrm{OH}}\\perp\\overrightarrow{\\mathrm{AB}}$ も、$${OV("OH")}\\cdot(\\vec b-\\vec a)=${c}-${pa(c)}=0$ で成り立つ。`,
      kind === "circ"
        ? `よくあるまちがい：$${OV("OP")}\\cdot\\vec a=|\\vec a|^2$ と $\\dfrac12$ を忘れる。重心 $\\dfrac{\\vec a+\\vec b}{3}$ と取りちがえる。`
        : `よくあるまちがい：$\\overrightarrow{\\mathrm{AH}}\\perp\\vec a$ と、垂直にする相手の辺をまちがえる。A からの垂線は向かいの辺 OB に垂直。`,
    ],
    v: { kind, p, q, c },
  };
});

/* ================= 複素数平面 ================= */
add("x8-cpolar", "cplx", "C", 2, "極形式で積・商の絶対値と偏角", (t, F) => {
  const z1 = t.pick(ZL), z2 = t.pick(ZL);
  need(z1 !== z2 && z1.r2 === z2.r2);
  const gp = (z1.g + z2.g) % 24, gq = (((z1.g - z2.g) % 24) + 24) % 24;
  need(gp !== 0 && gq !== 0);
  return {
    q: `$z=${z1.t}$、$w=${z2.t}$ とする。$|zw|$ の値と、$zw$ および $\\dfrac{z}{w}$ の偏角 $\\theta$（$0\\le\\theta<2\\pi$）を求めよ。`,
    form: `$|zw|=${F.n(z1.r2)}$、$\\arg zw=${F.f(fr(gp, 12))}\\pi$、$\\arg\\dfrac{z}{w}=${F.f(fr(gq, 12))}\\pi$`,
    steps: [
      `極形式：$z=${polT(z1)}$、$w=${polT(z2)}$`,
      `積の絶対値は絶対値の積：$|zw|=${rT(z1.r2)}\\times${rT(z2.r2)}=${z1.r2}$`,
      `積の偏角は偏角の和：$${argT(z1.g)}+${argT(z2.g)}=${argT(z1.g + z2.g)}$${z1.g + z2.g >= 24 ? `、$2\\pi$ を引いて $${argT(gp)}$` : ""}`,
      `商の偏角は偏角の差：$${argT(z1.g)}-${argT(z2.g)}=${argT(z1.g - z2.g)}$${z1.g - z2.g < 0 ? `、$2\\pi$ を足して $${argT(gq)}$` : ""}`,
    ],
    point: "掛け算は「絶対値は掛ける・偏角は足す」、割り算は「絶対値は割る・偏角は引く」。偏角は最後に $0\\le\\theta<2\\pi$ に直す。",
    v: { a: z1.t, b: z2.t },
  };
});

add("x8-csquare", "cplx", "C", 2, "回転で正方形の頂点を求める", (t, F) => {
  const a1 = t.ri(-3, 3), a2 = t.ri(-3, 3), d1 = t.ri(-3, 3), d2 = t.ri(-3, 3);
  need(d1 !== 0 || d2 !== 0);
  const ccw = t.pick([true, false]), rx = ccw ? -d2 : d2, ry = ccw ? d1 : -d1;
  const B = [a1 + d1, a2 + d2], Cc = [B[0] + rx, B[1] + ry], D = [a1 + rx, a2 + ry];
  const rot = ccw ? "i" : "-i";
  return {
    q: `複素数平面上に2点 $\\mathrm{A}(\\alpha)$、$\\mathrm{B}(\\beta)$ があり、$\\alpha=${ctex(a1, a2)}$、$\\beta=${ctex(B[0], B[1])}$ である。正方形 $\\mathrm{ABCD}$ の頂点が $\\mathrm{A}\\to\\mathrm{B}\\to\\mathrm{C}\\to\\mathrm{D}$ の順に${ccw ? "反時計回り" : "時計回り"}に並ぶとき、$\\mathrm{C}(\\gamma)$、$\\mathrm{D}(\\delta)$ を表す複素数を求めよ。`,
    form: `$\\gamma=${F.n(Cc[0])}+\\left(${F.n(Cc[1])}\\right)i$、$\\delta=${F.n(D[0])}+\\left(${F.n(D[1])}\\right)i$`,
    steps: [
      `$\\overrightarrow{\\mathrm{BC}}$ は $\\overrightarrow{\\mathrm{AB}}$ を${ccw ? "$+90^\\circ$" : "$-90^\\circ$"}回転したもの。$${ccw ? "+" : "-"}90^\\circ$ 回転は $${rot}$ を掛けること`,
      `$\\beta-\\alpha=${ctex(d1, d2)}$、$\\gamma-\\beta=${rot}(\\beta-\\alpha)=${ctex(rx, ry)}$`,
      `$\\gamma=\\beta+(${ctex(rx, ry)})=${ctex(Cc[0], Cc[1])}$`,
      `$\\overrightarrow{\\mathrm{AD}}=\\overrightarrow{\\mathrm{BC}}$ なので $\\delta=\\alpha+(\\gamma-\\beta)=${ctex(D[0], D[1])}$`,
    ],
    point: "点のまわりの回転は「引いて・掛けて・足す」。$\\gamma-\\beta=i(\\beta-\\alpha)$ のように、回転の中心を引いた形で式を立てる。",
    v: { a1, a2, d1, d2, ccw },
  };
});

add("x8-cpowim", "cplx", "C", 3, "商の累乗が実数・純虚数になる条件", (t, F) => {
  const u = t.pick(ZL), w = t.pick(ZL), kind = t.pick(["re", "im"]);
  need(u !== w);
  const d = (((u.g - w.g) % 24) + 24) % 24;
  let n = 0;
  for (let k = 1; k <= 24; k++) { const e = (k * d) % 12; if (kind === "re" ? e === 0 : e === 6) { n = k; break; } }
  need(n >= 2);
  const eq = u.r2 === w.r2;
  need(eq || n % 2 === 0);
  const ang = (n * d) % 24, sign = kind === "re" ? (ang === 0 ? 1 : -1) : ang === 6 ? 1 : -1;
  const mag = eq ? fi(1) : fr(u.r2 ** (n / 2), w.r2 ** (n / 2)), val = fmul(fi(sign), mag);
  need(small(val));
  const modT = eq ? "" : u.r2 > w.r2 ? "\\sqrt{2}" : "\\dfrac{1}{\\sqrt{2}}";
  const zp = `${modT}\\left(\\cos${argT(d)}+i\\sin${argT(d)}\\right)`;
  const what = kind === "re" ? "実数" : "純虚数";
  return {
    q: `$z=\\dfrac{${u.t}}{${w.t}}$ とする。$z^n$ が${what}となる最小の正の整数 $n$ と、そのときの $z^n$ の値を求めよ。`,
    form: kind === "re" ? `$n=${F.n(n)}$、$z^n=${F.f(val)}$` : `$n=${F.n(n)}$、$z^n=${F.f(val)}i$`,
    steps: [
      `$${u.t}=${polT(u)}$、$${w.t}=${polT(w)}$`,
      `割り算は絶対値を割り、偏角を引く：$z=${zp}$`,
      `ド・モアブルの定理：$z^n=${modT ? `\\left(${modT}\\right)^n` : ""}\\left(\\cos\\dfrac{${d}n\\pi}{12}+i\\sin\\dfrac{${d}n\\pi}{12}\\right)$`,
      kind === "re"
        ? `${what}になるのは $\\sin\\dfrac{${d}n\\pi}{12}=0$、つまり $\\dfrac{${d}n}{12}$ が整数のとき。最小は $n=${n}$`
        : `${what}になるのは $\\cos\\dfrac{${d}n\\pi}{12}=0$、つまり $\\dfrac{${d}n}{12}$ が「整数 $+\\dfrac12$」のとき。最小は $n=${n}$`,
      `$z^{${n}}=${modT ? `\\left(${modT}\\right)^{${n}}` : ""}\\left(\\cos${argT(n * d)}+i\\sin${argT(n * d)}\\right)=${kind === "re" ? ftex(val) : FT([[val, "i"]])}$`,
    ],
    point: "累乗は極形式にしてド・モアブル。実数 ⇔ 偏角が $\\pi$ の整数倍、純虚数 ⇔ 偏角が $\\dfrac{\\pi}{2}+k\\pi$。",
    v: { u: u.t, w: w.t, kind },
  };
});

add("x8-cline", "cplx", "C", 3, "3点が一直線上・垂直になる条件", (t, F) => {
  const NZ = [-3, -2, -1, 1, 2, 3];
  const a1 = t.ri(-3, 3), a2 = t.ri(-3, 3), d1 = t.pick(NZ), d2 = t.pick(NZ), c = t.ri(-4, 4), e = c - a2;
  need(e !== 0);
  const kc = fadd(fi(a1), fr(e * d1, d2)), kp = fsub(fi(a1), fr(e * d2, d1));
  need(small(kc, kp));
  const gT = c === 0 ? "k" : `k${c > 0 ? "+" : "-"}${Math.abs(c) === 1 ? "" : Math.abs(c)}i`;
  const ga = `(${xm(a1, "k")})${e > 0 ? "+" : "-"}${Math.abs(e) === 1 ? "" : Math.abs(e)}i`;
  const D = d1 * d1 + d2 * d2;
  const Re = P([[d1, "k"], [-d1 * a1 + e * d2, ""]]), Im = P([[-d2, "k"], [d2 * a1 + e * d1, ""]]);
  return {
    q: `複素数平面上に3点 $\\mathrm{A}(${ctex(a1, a2)})$、$\\mathrm{B}(${ctex(a1 + d1, a2 + d2)})$、$\\mathrm{C}(${gT})$ がある（$k$ は実数）。3点 A, B, C が一直線上にあるときの $k$ と、$\\mathrm{AB}\\perp\\mathrm{AC}$ となるときの $k$ を求めよ。`,
    form: `一直線上：$k=${F.f(kc)}$、垂直：$k=${F.f(kp)}$`,
    steps: [
      `$\\alpha,\\ \\beta,\\ \\gamma$ を A, B, C の複素数とし、$w=\\dfrac{\\gamma-\\alpha}{\\beta-\\alpha}$ を調べる`,
      `$\\gamma-\\alpha=${ga}$、$\\beta-\\alpha=${ctex(d1, d2)}$`,
      `分母の共役 $${ctex(d1, -d2)}$ を掛けて：$w=\\dfrac{(${Re})+(${Im})i}{${D}}$`,
      `一直線上 ⇔ $w$ が実数 ⇔ $${Im}=0$ より $k=${ftex(kc)}$`,
      `垂直 ⇔ $w$ が純虚数 ⇔ $${Re}=0$ より $k=${ftex(kp)}$`,
    ],
    point: "$\\dfrac{\\gamma-\\alpha}{\\beta-\\alpha}$ の偏角が $\\angle\\mathrm{BAC}$。実数なら一直線、純虚数なら垂直。",
    v: { a1, a2, d1, d2, c },
  };
});

add("x8-capollo", "cplx", "C", 4, "|z−α|=k|z−β| が表す円", (t, F) => {
  const DL = [[3, 4], [4, 3], [0, 5], [5, 0], [0, 3], [3, 0], [0, 4], [4, 0], [0, 2], [2, 0], [0, 6], [6, 0]];
  const [e1, e2] = t.pick(DL), d1 = e1 * t.pick([1, -1]), d2 = e2 * t.pick([1, -1]), L = Math.round(Math.hypot(e1, e2));
  const a1 = t.ri(-3, 3), a2 = t.ri(-3, 3), k = t.pick([2, 3]), K = k * k, b1 = a1 + d1, b2 = a2 + d2;
  need(Math.abs(b1) <= 6 && Math.abs(b2) <= 6);
  const cx = fr(K * b1 - a1, K - 1), cy = fr(K * b2 - a2, K - 1), R = fr(k * L, K - 1);
  const G = fr(K * (b1 * b1 + b2 * b2) - (a1 * a1 + a2 * a2), K - 1), R2 = fmul(R, R);
  need(small(cx, cy, R));
  const al = ctex(a1, a2), be = ctex(b1, b2);
  const sq = (v, a) => (a === 0 ? `${v}^2` : `(${xm(a, v)})^2`);
  const inn = [fr(a1 + k * b1, k + 1), fr(a2 + k * b2, k + 1)], out = [fr(k * b1 - a1, k - 1), fr(k * b2 - a2, k - 1)];
  return {
    q: `複素数平面上で、$|${zm(a1, a2)}|=${k}|${zm(b1, b2)}|$ を満たす点 $z$ 全体は円になる。その中心を表す複素数と半径を求めよ。`,
    form: `中心 $${F.f(cx)}+\\left(${F.f(cy)}\\right)i$、半径 $${F.f(R)}$`,
    steps: [
      `$z=x+yi$ とおき、両辺を2乗：$${sq("x", a1)}+${sq("y", a2)}=${K}\\{${sq("x", b1)}+${sq("y", b2)}\\}$`,
      `展開して $${K - 1}$ で割る：$x^2+y^2${jn(FT([[fmul(fi(-2), cx), "x"], [fmul(fi(-2), cy), "y"], [G, ""]]))}=0$`,
      `平方完成：$\\left(${tm(cx, "x")}\\right)^2+\\left(${tm(cy, "y")}\\right)^2=${ftex(R2)}$`,
      `中心 $${cft(cx, cy)}$、半径 $\\sqrt{${ftex(R2)}}=${ftex(R)}$`,
    ],
    point: "距離の比が一定（$1$ でない）の点の軌跡はアポロニウスの円。2点を $k:1$ に内分・外分する点が直径の両端になる。",
    detail: [
      `方針：絶対値は2乗すると $x,\\ y$ の式になる。$z=x+yi$ とおいて展開し、円の方程式の形に平方完成する。`,
      `理由：$|z-\\alpha|$ は点 $z$ と点 $\\alpha$ の距離。両辺とも $0$ 以上なので、2乗しても同じ条件になる。`,
      `式：$\\alpha=${al}$、$\\beta=${be}$。$${sq("x", a1)}+${sq("y", a2)}=${K}\\{${sq("x", b1)}+${sq("y", b2)}\\}$。`,
      `整理：$x^2,\\ y^2$ の係数は $${K}-1=${K - 1}$。$${K - 1}$ で割ると $x^2+y^2${jn(FT([[fmul(fi(-2), cx), "x"], [fmul(fi(-2), cy), "y"], [G, ""]]))}=0$。`,
      `平方完成：$\\left(${tm(cx, "x")}\\right)^2+\\left(${tm(cy, "y")}\\right)^2=${ftex(R2)}$。中心 $${cft(cx, cy)}$、半径 $${ftex(R)}$。`,
      `確かめ：線分を $${k}:1$ に内分する点 $${cft(...inn)}$ と外分する点 $${cft(...out)}$ はどちらも条件を満たし、円の直径の両端。中点は中心と一致し、2点の距離の半分 $${ftex(R)}$ が半径になる。`,
      `よくあるまちがい：2乗するときに右辺の $${k}$ を2乗し忘れる（$${K}$ 倍になる）。また、中心を $\\beta$ だと思いこむ（中心は $\\alpha,\\ \\beta$ を通る直線上だが、$\\beta$ そのものではない）。`,
    ],
    v: { a1, a2, b1, b2, k },
  };
});

add("x8-ceqtri", "cplx", "C", 4, "正三角形になる条件", (t, F) => {
  const a = t.ri(-4, 4), m = t.ri(1, 3), C0 = a * a + 3 * m * m, c1 = a - 3 * m, c2 = a + 3 * m, ar = 3 * m * m;
  const mi = `${m === 1 ? "" : m}\\sqrt{3}i`;
  return {
    q: `$z$ の2次方程式 $${P([[1, "z^2"], [-2 * a, "z"], [C0, ""]])}=0$ の2つの解を $\\alpha,\\ \\beta$ とする。3点 $\\mathrm{A}(\\alpha)$、$\\mathrm{B}(\\beta)$、$\\mathrm{C}(c)$（$c$ は実数）が正三角形の頂点となるような $c$ の値を2つ求めよ。また、その正三角形の面積を求めよ。`,
    form: `$c=${F.n(c1)},\\ ${F.n(c2)}$（小さい順）、面積 $${F.n(ar)}\\sqrt{3}$`,
    steps: [
      `解の公式：$z=${a === 0 ? "" : a}\\pm\\sqrt{${a * a}-${C0}}=${a === 0 ? "" : a}\\pm${mi}$`,
      `3点 $\\alpha,\\ \\beta,\\ \\gamma$ が正三角形 ⇔ $\\alpha^2+\\beta^2+\\gamma^2=\\alpha\\beta+\\beta\\gamma+\\gamma\\alpha$`,
      `$\\alpha+\\beta=${2 * a}$、$\\alpha\\beta=${C0}$ を使うと $(\\alpha+\\beta)^2-3\\alpha\\beta+c^2-(\\alpha+\\beta)c=0$`,
      `$${P([[1, "c^2"], [-2 * a, "c"], [a * a - 9 * m * m, ""]])}=0$、$(${xm(a, "c")})^2=${9 * m * m}$ より $c=${c1},\\ ${c2}$`,
      `1辺 $|\\alpha-\\beta|=${2 * m}\\sqrt{3}$、面積 $\\dfrac{\\sqrt3}{4}\\cdot(${2 * m}\\sqrt3)^2=${ar}\\sqrt3$`,
    ],
    point: "正三角形の条件は $\\dfrac{\\gamma-\\alpha}{\\beta-\\alpha}=\\cos\\left(\\pm\\dfrac{\\pi}{3}\\right)+i\\sin\\left(\\pm\\dfrac{\\pi}{3}\\right)$。対称な形 $\\alpha^2+\\beta^2+\\gamma^2=\\alpha\\beta+\\beta\\gamma+\\gamma\\alpha$ にすると、解と係数の関係が使える。",
    detail: [
      `方針：$\\alpha,\\ \\beta$ を直接使わず、正三角形の条件を対称式 $\\alpha^2+\\beta^2+\\gamma^2-\\alpha\\beta-\\beta\\gamma-\\gamma\\alpha=0$ にして、$\\alpha+\\beta$ と $\\alpha\\beta$ で表す。`,
      `理由：$\\omega=\\dfrac{\\gamma-\\alpha}{\\beta-\\alpha}$ が $\\cos\\dfrac{\\pi}{3}\\pm i\\sin\\dfrac{\\pi}{3}$ ⇔ $\\omega^2-\\omega+1=0$。これを $\\alpha,\\ \\beta,\\ \\gamma$ にもどすと上の対称な式になる（どの頂点から見ても同じ形）。`,
      `代入：$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta$ なので、式は $(\\alpha+\\beta)^2-3\\alpha\\beta+c^2-(\\alpha+\\beta)c=0$。`,
      `数値：$\\alpha+\\beta=${2 * a}$、$\\alpha\\beta=${C0}$ より $${4 * a * a}-${3 * C0}+c^2${sv(-2 * a, "c")}=0$、$(${xm(a, "c")})^2=${9 * m * m}$。`,
      `答え：$c-${pa(a)}=\\pm${3 * m}$ より $c=${c1},\\ ${c2}$。`,
      `面積：$\\alpha,\\ \\beta=${a === 0 ? "" : a}\\pm${mi}$ なので1辺は $${2 * m}\\sqrt3$。面積は $\\dfrac{\\sqrt3}{4}\\times${12 * m * m}=${ar}\\sqrt3$。`,
      `確かめ：C$(${c2})$ と A の距離は $\\sqrt{(${3 * m})^2+(${m === 1 ? "" : m}\\sqrt3)^2}=\\sqrt{${12 * m * m}}=${2 * m}\\sqrt3$ で、1辺と等しい。`,
      `よくあるまちがい：C を AB の中点 $${a}$ から $\\dfrac{\\sqrt3}{2}\\times$（1辺）$=${3 * m}$ だけ動かすことを忘れ、片方の値だけ答える（左右に2つある）。`,
    ],
    v: { a, m },
  };
});

add("x8-cellipse", "cplx", "C", 5, "z+k/z が描く楕円", (t, F) => {
  const RL = [[2, 1], [3, 1], [1, 2], [1, 3], [3, 2], [2, 3], [4, 1], [5, 2], [1, 4], [5, 3]];
  const [rn, rd] = t.pick(RL), k = t.pick([1, 4, 9]);
  need(rn * rn !== k * rd * rd);
  const r = fr(rn, rd), kr = fdiv(fi(k), r), A = fadd(r, kr), Bm = fsub(r, kr), B = fabs(Bm), c = 2 * Math.round(Math.sqrt(k));
  need(small(A, B));
  const A2 = fmul(A, A), B2 = fmul(B, B);
  return {
    q: `複素数 $z$ が $|z|=${ftex(r)}$ を満たしながら動くとき、$w=z+\\dfrac{${k}}{z}$ が描く図形は、$w=x+yi$ として楕円 $\\dfrac{x^2}{a^2}+\\dfrac{y^2}{b^2}=1$（$a>b>0$）である。$a,\\ b$ と、焦点 $(\\pm c,\\ 0)$ の $c$ を求めよ。`,
    form: `$a=${F.f(A)}$、$b=${F.f(B)}$、$c=${F.n(c)}$`,
    steps: [
      `$z=${ftex(r)}(\\cos\\theta+i\\sin\\theta)$ とおくと $\\dfrac{${k}}{z}=${ftex(kr)}(\\cos\\theta-i\\sin\\theta)$`,
      `$w=${FT([[A, "\\cos\\theta"], [Bm, "i\\sin\\theta"]])}$、つまり $x=${ftex(A)}\\cos\\theta$、$y=${ftex(Bm)}\\sin\\theta$`,
      `$\\cos^2\\theta+\\sin^2\\theta=1$ より $\\dfrac{x^2}{\\left(${ftex(A)}\\right)^2}+\\dfrac{y^2}{\\left(${ftex(B)}\\right)^2}=1$`,
      `$c^2=a^2-b^2=${ftex(A2)}-${ftex(B2)}=${4 * k}$、$c=${c}$`,
    ],
    point: "$|z|=r$ は $z=r(\\cos\\theta+i\\sin\\theta)$ とおく。$\\dfrac1z$ は偏角が逆向きになるので、実部どうし・虚部どうしをまとめると楕円の媒介変数表示になる。",
    detail: [
      `方針：$|z|$ が決まっているので、$z$ を極形式で $\\theta$ だけの式にする。$w$ の実部と虚部を $\\cos\\theta,\\ \\sin\\theta$ で表し、$\\cos^2\\theta+\\sin^2\\theta=1$ で $\\theta$ を消す。`,
      `理由：$z=r(\\cos\\theta+i\\sin\\theta)$ のとき $\\dfrac1z=\\dfrac1r(\\cos\\theta-i\\sin\\theta)$（ド・モアブルの定理で $-1$ 乗）。$\\theta$ が $0$ から $2\\pi$ まで動くと $z$ は円全体を動く。`,
      `計算：$w=\\left(${ftex(r)}+${ftex(kr)}\\right)\\cos\\theta+\\left(${ftex(r)}-${ftex(kr)}\\right)i\\sin\\theta=${FT([[A, "\\cos\\theta"], [Bm, "i\\sin\\theta"]])}$。`,
      `$\\theta$ を消す：$\\cos\\theta=\\dfrac{x}{${ftex(A)}}$、$\\sin\\theta=\\dfrac{y}{${ftex(Bm)}}$ を $\\cos^2\\theta+\\sin^2\\theta=1$ に入れて $\\dfrac{x^2}{${ftex(A2)}}+\\dfrac{y^2}{${ftex(B2)}}=1$。`,
      `答え：$a=${ftex(A)}$、$b=${ftex(B)}$（$b$ は正なので絶対値をとる）。`,
      `焦点：$c^2=a^2-b^2=\\left(r+\\dfrac{${k}}{r}\\right)^2-\\left(r-\\dfrac{${k}}{r}\\right)^2=4\\cdot${k}=${4 * k}$、$c=${c}$。`,
      `確かめ：焦点は $r$ によらず $(\\pm${c},\\ 0)$。$\\theta=0$ で $w=${ftex(A)}$（長軸のはし）、$\\theta=\\dfrac{\\pi}{2}$ で $w=${FT([[Bm, "i"]])}$（短軸のはし）になる。`,
      `よくあるまちがい：$\\dfrac{${k}}{z}$ を $${ftex(kr)}(\\cos\\theta+i\\sin\\theta)$ と偏角の向きをそのままにして、$w$ が円になると考えてしまう。$b=${ftex(Bm)}$ と負のまま答える。`,
    ],
    v: { r, k },
  };
});

/* ================= 数列・関数の極限（数学Ⅲ） ================= */
add("x8-limgsum", "seq", "Ⅲ", 2, "2つの無限等比級数の和", (t, F) => {
  const c = t.ri(3, 7), a = t.pick([-1, 1]) * t.ri(2, c - 1), b = t.pick([-1, 1]) * t.ri(2, c - 1), sg1 = t.pick([1, -1]);
  need(a !== b);
  const ra = fr(a, c), rb = fr(b, c), Sa = fr(a, c - a), Sb = fr(b, c - b), S = fadd(Sa, fmul(fi(sg1), Sb)), f1 = fr(a + sg1 * b, c);
  need(S[0] !== 0 && small(S, f1));
  const op = sg1 > 0 ? "+" : "-";
  return {
    q: `無限級数 $\\displaystyle\\sum_{n=1}^{\\infty}\\dfrac{${pa(a)}^n${op}${pa(b)}^n}{${c}^n}$ について、初項（$n=1$ の項）と和を求めよ。`,
    form: `初項 $${F.f(f1)}$、和 $${F.f(S)}$`,
    steps: [
      `初項は $\\dfrac{${a}${op}${pa(b)}}{${c}}=${ftex(f1)}$`,
      `2つに分ける：$\\displaystyle\\sum_{n=1}^{\\infty}\\left(${ftex(ra)}\\right)^n${op}\\sum_{n=1}^{\\infty}\\left(${ftex(rb)}\\right)^n$。公比の絶対値はどちらも $1$ より小さいので、どちらも収束する`,
      `$\\displaystyle\\sum_{n=1}^{\\infty}r^n=\\dfrac{r}{1-r}$ より、$\\dfrac{${ftex(ra)}}{1-${fpa(ra)}}=${ftex(Sa)}$、$\\dfrac{${ftex(rb)}}{1-${fpa(rb)}}=${ftex(Sb)}$`,
      `和は $${ftex(Sa)}${op}${fpa(Sb)}=${ftex(S)}$`,
    ],
    point: "和の形の無限級数は、それぞれが収束するときだけ分けて計算してよい。$n=1$ から始まるときの和は $\\dfrac{\\text{初項}}{1-\\text{公比}}=\\dfrac{r}{1-r}$。",
    v: { a, b, c, sg1 },
  };
});

add("x8-limrange", "seq", "Ⅲ", 3, "無限級数が収束する範囲と和", (t, F) => {
  const c = t.pick([-3, -2, 2, 3, 4]), d = t.pick([[1, 2], [-1, 2], [1, 3], [-1, 3], [2, 3], [-2, 3], [1, 4], [-1, 4], [3, 4], [-3, 4]]);
  const dd = fr(d[0], d[1]), x0 = fadd(fi(c), dd), S = fdiv(x0, fadd(fi(1), dd));
  need(!(S[0] === S[1]) && small(S, x0));
  const r = `(${c}-x)`;
  return {
    q: `無限級数 $x+x${r}+x${r}^2+\\cdots+x${r}^{n-1}+\\cdots$ が収束するような実数 $x$ の範囲を求めよ。また、和が $${ftex(S)}$ となる $x$ の値を求めよ。`,
    form: `$x=0$ または $${F.n(c - 1)}<x<${F.n(c + 1)}$、$x=${F.f(x0)}$`,
    steps: [
      `初項 $x$、公比 $${c}-x$ の無限等比級数`,
      `収束 ⇔ 初項が $0$、または $|\\text{公比}|<1$。$-1<${c}-x<1$ より $${c - 1}<x<${c + 1}$。よって $x=0$ または $${c - 1}<x<${c + 1}$`,
      `$x\\ne0$ のとき和は $\\dfrac{x}{1-${r}}=\\dfrac{x}{${xm(c - 1)}}$`,
      `$\\dfrac{x}{${xm(c - 1)}}=${ftex(S)}$ を解くと $x=${ftex(x0)}$。これは範囲の中にあるので適する`,
    ],
    point: "無限等比級数は「初項 $=0$」も収束（和 $0$）。公比に文字があるときは、$|r|<1$ の範囲と初項 $=0$ の場合を両方書く。",
    v: { c, x0, S },
  };
});

add("x8-limfloor", "seq", "Ⅲ", 4, "ガウス記号をふくむ和の極限（はさみうち）", (t, F) => {
  const q = t.ri(2, 6), p = t.ri(1, 3 * q);
  need(gcd(p, q) === 1);
  const A = fr(p, 2 * q), B = fr(p, 3 * q), cT = `\\dfrac{${p}}{${q}}`;
  const fl = `\\left[${cT}k\\right]`;
  return {
    q: `実数 $x$ を超えない最大の整数を $[x]$ で表す。次の極限値を求めよ。<br>$A=\\displaystyle\\lim_{n\\to\\infty}\\dfrac{1}{n^2}\\sum_{k=1}^{n}${fl}$、$B=\\displaystyle\\lim_{n\\to\\infty}\\dfrac{1}{n^3}\\sum_{k=1}^{n}k${fl}$`,
    form: `$A=${F.f(A)}$、$B=${F.f(B)}$`,
    steps: [
      `$[x]$ の定義より $x-1<[x]\\le x$。よって $${cT}k-1<${fl}\\le${cT}k$`,
      `$k=1$ から $n$ まで足す：$${cT}\\cdot\\dfrac{n(n+1)}{2}-n<\\displaystyle\\sum_{k=1}^{n}${fl}\\le${cT}\\cdot\\dfrac{n(n+1)}{2}$`,
      `$n^2$ で割ると、左右はどちらも $${ftex(A)}$ に近づく。はさみうちの原理で $A=${ftex(A)}$`,
      `$k$ を掛けて足す：$${cT}\\displaystyle\\sum k^2-\\sum k<\\sum k${fl}\\le${cT}\\sum k^2$`,
      `$\\displaystyle\\sum_{k=1}^{n}k^2=\\dfrac{n(n+1)(2n+1)}{6}$ なので、$n^3$ で割ると左右とも $${cT}\\cdot\\dfrac{2}{6}=${ftex(B)}$ に近づく。$B=${ftex(B)}$`,
    ],
    point: "ガウス記号は $x-1<[x]\\le x$ ではさむ。足したり $n^2$ で割ったりしても、両はしが同じ値に近づけばはさみうちが使える。",
    detail: [
      `方針：$[x]$ はそのままでは計算できないので、$x-1<[x]\\le x$ ではさんで、計算できる式（$\\sum k$ や $\\sum k^2$）にする。`,
      `理由：$[x]$ は $x$ 以下で最大の整数なので、$x$ との差は $0$ 以上 $1$ 未満。だから $x-1<[x]\\le x$ が必ず成り立つ。`,
      `A の式：$\\displaystyle\\sum_{k=1}^{n}\\left(${cT}k-1\\right)<\\sum${fl}\\le\\sum${cT}k$。左は $${cT}\\cdot\\dfrac{n(n+1)}{2}-n$、右は $${cT}\\cdot\\dfrac{n(n+1)}{2}$。`,
      `$n^2$ で割る：右は $\\dfrac{${p}}{${2 * q}}\\left(1+\\dfrac1n\\right)\\to${ftex(A)}$、左はそこから $\\dfrac1n\\to0$ を引いたものなので同じく $${ftex(A)}$。よって $A=${ftex(A)}$。`,
      `B の式：各項に $k\\,(>0)$ を掛けても不等号の向きは同じ。$${cT}\\sum k^2-\\sum k<\\sum k${fl}\\le${cT}\\sum k^2$。`,
      `$n^3$ で割る：$\\dfrac{1}{n^3}\\cdot\\dfrac{n(n+1)(2n+1)}{6}\\to\\dfrac{2}{6}=\\dfrac13$、$\\dfrac{1}{n^3}\\cdot\\dfrac{n(n+1)}{2}\\to0$。よって $B=${cT}\\cdot\\dfrac13=${ftex(B)}$。`,
      `確かめ：$[x]$ をはずして $${cT}k$ とした「だいたいの値」でも、$\\dfrac{1}{n^2}\\cdot${cT}\\cdot\\dfrac{n^2}{2}=${ftex(A)}$ となり同じ。ずれ（$1$ 未満）は $n$ 個分でも $n^2$ に比べて小さい。`,
      `よくあるまちがい：$\\left[${cT}k\\right]=${cT}k$ としてしまい、なぜ極限が同じになるかを説明しない（はさみうちで示す）。$B$ で $\\sum k^2$ の公式をまちがえ、$\\dfrac12$ を使ってしまう。`,
    ],
    v: { p, q },
  };
});

add("x8-limtrig", "seq", "Ⅲ", 4, "三角関数の極限（変形とおきかえ）", (t, F) => {
  const a = t.ri(1, 6), b = t.ri(1, 5), k = t.ri(2, 6), m = t.ri(1, 4);
  const Av = fr(a * a, 2 * b), Bv = fr((k % 2 ? 1 : -1) * k, m);
  const H = FT([[fr(a, 2), "x"]]);
  const bx = `${cf(b)}x`;
  return {
    q: `次の極限値を求めよ。<br>$A=\\displaystyle\\lim_{x\\to0}\\dfrac{1-\\cos ${cf(a)}x}{x\\tan ${bx}}$、$B=\\displaystyle\\lim_{x\\to\\pi}\\dfrac{\\sin ${k}x}{${cf(m)}(\\pi-x)}$`,
    form: `$A=${F.f(Av)}$、$B=${F.f(Bv)}$`,
    steps: [
      `半角の公式：$1-\\cos ${cf(a)}x=2\\sin^2${H}$`,
      `$\\dfrac{2\\sin^2${H}}{x\\tan ${bx}}=2\\left(\\dfrac{\\sin ${H}}{${H}}\\right)^2\\cdot${ftex(fr(a * a, 4))}\\cdot\\dfrac{${bx}}{\\tan ${bx}}${b === 1 ? "" : `\\cdot\\dfrac{1}{${b}}`}$`,
      `$\\dfrac{\\sin\\theta}{\\theta}\\to1$、$\\dfrac{\\theta}{\\tan\\theta}\\to1$ より $A=2\\cdot${ftex(fr(a * a, 4))}${b === 1 ? "" : `\\cdot\\dfrac{1}{${b}}`}=${ftex(Av)}$`,
      `B：$x-\\pi=t$ とおくと $t\\to0$。$\\sin ${k}x=\\sin(${k}t+${k}\\pi)=${k % 2 ? "-" : ""}\\sin ${k}t$、$\\pi-x=-t$`,
      `$B=\\displaystyle\\lim_{t\\to0}\\dfrac{${k % 2 ? "-" : ""}\\sin ${k}t}{-${cf(m)}t}=${k % 2 ? "" : "-"}\\dfrac{${k}}{${m}}\\lim_{t\\to0}\\dfrac{\\sin ${k}t}{${k}t}=${ftex(Bv)}$`,
    ],
    point: "$\\lim\\dfrac{\\sin\\theta}{\\theta}=1$ は「$\\theta\\to0$」のときだけ。$x\\to\\pi$ などは $t=x-\\pi$ とおいて $t\\to0$ の形にする。",
    detail: [
      `方針：どちらも「$\\dfrac{\\sin\\theta}{\\theta}$（$\\theta\\to0$）」の形を作る。A は $1-\\cos$ を $\\sin^2$ に、B は $x\\to\\pi$ を $t\\to0$ に直す。`,
      `理由（A）：$1-\\cos\\theta=2\\sin^2\\dfrac\\theta2$（半角の公式）。$1-\\cos$ のままでは $\\dfrac{\\sin\\theta}{\\theta}$ が使えない。`,
      `A の変形：分母・分子に足りない文字を補い、$2\\left(\\dfrac{\\sin ${H}}{${H}}\\right)^2\\cdot\\left(${H}\\right)^2\\cdot\\dfrac{1}{x\\tan ${bx}}$ とみる。$\\left(${H}\\right)^2=${ftex(fr(a * a, 4))}x^2$ なので、残りは $\\dfrac{x}{\\tan ${bx}}=\\dfrac{${bx}}{\\tan ${bx}}\\cdot\\dfrac{1}{${b}}$。`,
      `A の値：$2\\cdot1\\cdot${ftex(fr(a * a, 4))}\\cdot1\\cdot\\dfrac{1}{${b}}=${ftex(Av)}$。`,
      `理由（B）：$x\\to\\pi$ では $\\sin ${k}x\\to0$ だが、$\\dfrac{\\sin\\theta}{\\theta}$ の形ではない。$t=x-\\pi$ とおけば $t\\to0$ になり、加法定理で $\\sin(${k}t+${k}\\pi)=\\sin ${k}t\\cos${k}\\pi=${k % 2 ? "-" : ""}\\sin ${k}t$。`,
      `B の値：$\\dfrac{${k % 2 ? "-" : ""}\\sin ${k}t}{-${cf(m)}t}=${k % 2 ? "" : "-"}\\dfrac{${k}}{${m}}\\cdot\\dfrac{\\sin ${k}t}{${k}t}\\to${ftex(Bv)}$。`,
      `確かめ：$x$ が $\\pi$ に近い値、たとえば $x=\\pi+0.001$ では $\\sin ${k}x\\approx${k % 2 ? "-" : ""}${k}\\times0.001$、分母 $\\approx-${m}\\times0.001$ で、比はおよそ $${ftex(Bv)}$。`,
      `よくあるまちがい：B で $\\dfrac{\\sin ${k}x}{x}$ の形だと思い、$x\\to\\pi$ なのに $\\dfrac{\\sin\\theta}{\\theta}\\to1$ を使ってしまう。$\\cos${k}\\pi=${k % 2 ? "-1" : "1"}$ の符号を落とす。`,
    ],
    v: { a, b, k, m },
  };
});

add("x8-limsqrtrec", "seq", "Ⅲ", 5, "漸化式で決まる数列の極限（はさみうち）", (t, F) => {
  const p = t.ri(1, 4), m = t.ri(p + 1, p + 4), q = m * m - p * m;
  need(q <= 40);
  const a1 = t.ri(0, m + 3);
  need(a1 !== m);
  const r = fr(p, m), pT = cf(p);
  return {
    q: `$a_1=${a1}$、$a_{n+1}=\\sqrt{${pT}a_n+${q}}$（$n=1,2,3,\\dots$）で定まる数列 $\\{a_n\\}$ がある。<br>(1) $\\{a_n\\}$ が収束するとき、極限値 $\\alpha$ の候補を求めよ。<br>(2) $a_{n+1}-\\alpha$ を $a_n-\\alpha$ で表し、$a_{n+1}>0$ だけを使うと、$|a_{n+1}-\\alpha|\\le r|a_n-\\alpha|$ の形の不等式が得られる。この定数 $r$ を求めよ（これにより $a_n\\to\\alpha$ が示せる）。`,
    form: `$\\alpha=${F.n(m)}$、$r=${F.f(r)}$`,
    steps: [
      `極限が $\\alpha$ なら $\\alpha=\\sqrt{${pT}\\alpha+${q}}$。2乗して $${P([[1, "\\alpha^2"], [-p, "\\alpha"], [-q, ""]])}=0$`,
      `$(\\alpha-${m})(\\alpha+${m - p})=0$。$a_n\\ge0$ より $\\alpha=${m}$`,
      `$a_{n+1}-${m}=\\dfrac{a_{n+1}^2-${m * m}}{a_{n+1}+${m}}=\\dfrac{${pT}(a_n-${m})}{a_{n+1}+${m}}$`,
      `$a_{n+1}>0$ より $a_{n+1}+${m}>${m}$。よって $|a_{n+1}-${m}|\\le\\dfrac{${p}}{${m}}|a_n-${m}|$、$r=${ftex(r)}$`,
      `くり返して $|a_n-${m}|\\le\\left(${ftex(r)}\\right)^{n-1}|${a1}-${m}|\\to0$。はさみうちで $a_n\\to${m}$`,
    ],
    point: "漸化式の極限は「候補 $\\alpha$ を出す → $|a_{n+1}-\\alpha|\\le r|a_n-\\alpha|$（$0<r<1$）を示す → はさみうち」の3段階。",
    detail: [
      `方針：まず極限があると仮定して $\\alpha$ の候補を出す。次に、差 $a_n-\\alpha$ が一定の割合 $r\\,(<1)$ 以下で小さくなることを示し、はさみうちで本当に収束することを確かめる。`,
      `候補：$n\\to\\infty$ で $a_n,\\ a_{n+1}$ はどちらも $\\alpha$ に近づくので $\\alpha=\\sqrt{${pT}\\alpha+${q}}$。2乗して $(\\alpha-${m})(\\alpha+${m - p})=0$。根号は $0$ 以上なので $\\alpha=${m}$。`,
      `理由（なぜ候補だけではだめか）：「収束するなら $\\alpha=${m}$」がわかっただけで、収束すること自体はまだ示していない。だから差を評価する。`,
      `差の式：分子を有理化すると $a_{n+1}-${m}=\\dfrac{a_{n+1}^2-${m}^2}{a_{n+1}+${m}}$。$a_{n+1}^2=${pT}a_n+${q}$ なので分子は $${pT}a_n+${q}-${m * m}=${pT}(a_n-${m})$。`,
      `評価：$${q}>0$ なので $a_{n+1}=\\sqrt{${pT}a_n+${q}}>0$。分母は $${m}$ より大きいので $|a_{n+1}-${m}|\\le\\dfrac{${p}}{${m}}|a_n-${m}|$。$r=${ftex(r)}<1$。`,
      `はさみうち：くり返すと $0\\le|a_n-${m}|\\le\\left(${ftex(r)}\\right)^{n-1}|a_1-${m}|=\\left(${ftex(r)}\\right)^{n-1}\\cdot${Math.abs(a1 - m)}$。右辺は $0$ に近づくので $a_n\\to${m}$。`,
      `確かめ：$a_2=\\sqrt{${p * a1 + q}}\\approx${Math.sqrt(p * a1 + q).toFixed(3)}$ で、$|a_2-${m}|\\approx${Math.abs(Math.sqrt(p * a1 + q) - m).toFixed(3)}$。$${ftex(r)}\\times${Math.abs(a1 - m)}\\approx${((p / m) * Math.abs(a1 - m)).toFixed(3)}$ 以下になっている。`,
      `よくあるまちがい：$\\alpha$ を求めただけで「極限は $${m}$」と終える（収束の証明がない）。2乗した式の負の解 $\\alpha=${p - m}$ を残してしまう。`,
    ],
    v: { p, q, a1 },
  };
});

add("x8-lime2", "seq", "Ⅲ", 5, "e の定義を使う極限", (t, F) => {
  const a = t.ri(-3, 5), b = t.ri(-3, 5), c = t.ri(1, 4), p = t.pick([-4, -3, -2, -1, 1, 2, 3, 4, 5]), q = t.pick([-3, -2, -1, 1, 2, 3, 4, 5]);
  need(a !== b && p !== q);
  const E = c * (a - b), Bv = fr(p, q);
  const lg = `\\log(1${q > 0 ? "+" : "-"}${Math.abs(q) === 1 ? "" : Math.abs(q)}x)`;
  const ex = `e^{${cf(p)}x}`;
  const nb = `n${sg(b)}`;
  return {
    q: `次の極限値を求めよ（$\\log$ は自然対数）。<br>$A=\\displaystyle\\lim_{n\\to\\infty}\\left(\\dfrac{n${sg(a)}}{${nb}}\\right)^{${cf(c)}n}$、$B=\\displaystyle\\lim_{x\\to0}\\dfrac{${ex}-1}{${lg}}$`,
    form: `$A=e^{${F.n(E)}}$、$B=${F.f(Bv)}$`,
    steps: [
      `$\\dfrac{n${sg(a)}}{${nb}}=1+\\dfrac{${a - b}}{${nb}}$。$h=\\dfrac{${a - b}}{${nb}}$ とおくと、$n\\to\\infty$ で $h\\to0$`,
      `$(1+h)^{${cf(c)}n}=\\left\\{(1+h)^{\\frac1h}\\right\\}^{${cf(c)}nh}$、$${cf(c)}nh=\\dfrac{${cf(E)}n}{${nb}}\\to${E}$`,
      `$(1+h)^{\\frac1h}\\to e$ より $A=e^{${E}}$`,
      `B：$\\dfrac{${ex}-1}{${lg}}=\\dfrac{${ex}-1}{${cf(p)}x}\\cdot\\dfrac{${cf(q)}x}{${lg}}\\cdot\\dfrac{${p}}{${q}}$`,
      `$\\dfrac{e^u-1}{u}\\to1$、$\\dfrac{\\log(1+u)}{u}\\to1$（$u\\to0$）より $B=${ftex(Bv)}$`,
    ],
    point: "$\\displaystyle\\lim_{h\\to0}(1+h)^{\\frac1h}=e$ が出発点。そこから $\\dfrac{\\log(1+u)}{u}\\to1$、$\\dfrac{e^u-1}{u}\\to1$ が出る。指数は「$h$ の逆数」をつくって外に出す。",
    detail: [
      `方針：A は「$1+$小さい数」の形にして $(1+h)^{\\frac1h}\\to e$ を使う。B は分子・分母を $\\dfrac{e^u-1}{u}$ と $\\dfrac{\\log(1+u)}{u}$ の形にそろえる。`,
      `A の変形：$\\dfrac{n${sg(a)}}{${nb}}=1+\\dfrac{${a - b}}{${nb}}$。$h=\\dfrac{${a - b}}{${nb}}$ は $n\\to\\infty$ で $0$ に近づく。`,
      `理由：$(1+h)^{${cf(c)}n}$ の指数を「$\\dfrac1h$ の何倍か」に書きかえると、$(1+h)^{\\frac1h}$ のかたまりが作れる。$${cf(c)}n=\\dfrac1h\\cdot ${cf(c)}nh$。`,
      `指数の極限：$${cf(c)}nh=\\dfrac{${cf(E)}n}{${nb}}=\\dfrac{${E}}{1${b ? `${b > 0 ? "+" : "-"}\\frac{${Math.abs(b)}}{n}` : ""}}\\to${E}$。よって $A=e^{${E}}$。`,
      `B の理由：$\\dfrac{\\log(1+u)}{u}=\\log(1+u)^{\\frac1u}\\to\\log e=1$。また $e^u-1=v$ とおくと $u=\\log(1+v)$ なので $\\dfrac{e^u-1}{u}=\\dfrac{v}{\\log(1+v)}\\to1$。`,
      `B の値：$u=${cf(p)}x$、$u=${cf(q)}x$ としてそれぞれ $1$ に近づき、残る係数は $\\dfrac{${p}}{${q}}=${ftex(Bv)}$。`,
      `確かめ：$n$ が大きいとき $\\log A\\approx ${cf(c)}n\\log\\left(1+\\dfrac{${a - b}}{n}\\right)\\approx ${cf(c)}n\\cdot\\dfrac{${a - b}}{n}=${E}$ で、同じ答え。`,
      `よくあるまちがい：A で $\\dfrac{n${sg(a)}}{${nb}}\\to1$ だから「$1^\\infty=1$」とする（$1^\\infty$ は決まらない形）。B で分子・分母の係数を逆にして $\\dfrac{${q}}{${p}}$ と答える。`,
    ],
    v: { a, b, c, p, q },
  };
});

/* ================= 微分（数学Ⅲ） ================= */
add("x8-tannorm", "diff", "Ⅲ", 2, "無理関数の接線と法線", (t, F) => {
  const a = t.ri(1, 6), m = t.ri(1, 4), x0 = t.ri(-3, 5), b = m * m - a * x0;
  const k1 = fr(a, 2 * m), c1 = fsub(fi(m), fmul(k1, fi(x0))), k2 = fr(-2 * m, a), c2 = fsub(fi(m), fmul(k2, fi(x0)));
  need(small(k1, c1, k2, c2));
  const inside = P([[a, "x"], [b, ""]]);
  return {
    q: `曲線 $y=\\sqrt{${inside}}$ 上の点 $(${x0},\\ ${m})$ における接線と法線の方程式を求めよ。`,
    form: `接線 $y=${F.f(k1)}x+\\left(${F.f(c1)}\\right)$、法線 $y=${F.f(k2)}x+\\left(${F.f(c2)}\\right)$`,
    steps: [
      `合成関数の微分：$y'=\\dfrac{${a}}{2\\sqrt{${inside}}}$`,
      `$x=${x0}$ で $\\sqrt{${inside}}=${m}$ なので、傾きは $\\dfrac{${a}}{2\\cdot${m}}=${ftex(k1)}$`,
      `接線：$y-${m}=${ftex(k1)}${px(x0)}$ より $y=${FT([[k1, "x"], [c1, ""]])}$`,
      `法線の傾きは $-\\dfrac{1}{${ftex(k1)}}=${ftex(k2)}$。$y-${m}=${ftex(k2)}${px(x0)}$ より $y=${FT([[k2, "x"], [c2, ""]])}$`,
    ],
    point: "法線は接線に垂直な直線。傾きの積が $-1$ なので、法線の傾きは $-\\dfrac{1}{f'(a)}$。",
    v: { a, b, x0, m },
  };
});

add("x8-fracext", "diff", "Ⅲ", 3, "分数関数の極値", (t, F) => {
  const q = t.ri(-3, 3), d = t.ri(1, 4), p = d * d - q * q;
  const x1 = q - d, x2 = q + d, v1 = 2 * x1, v2 = 2 * x2;
  const num = P([[1, "x^2"], [p, ""]]);
  return {
    q: `関数 $f(x)=\\dfrac{${num}}{${xm(q)}}$ の極値を求めよ。`,
    form: `$x=${F.n(x1)}$ で極大値 $${F.n(v1)}$、$x=${F.n(x2)}$ で極小値 $${F.n(v2)}$`,
    steps: [
      `商の微分：$f'(x)=\\dfrac{2x\\cdot ${px(q)}-(${num})}{${sqx(q)}}=\\dfrac{${P([[1, "x^2"], [-2 * q, "x"], [-p, ""]])}}{${sqx(q)}}$`,
      `分子 $=${px(x1)}${px(x2)}$。分母は正なので、符号は分子で決まる`,
      `$x<${x1}$ で $f'>0$、$${x1}<x<${x2}$（$x\\ne${q}$）で $f'<0$、$x>${x2}$ で $f'>0$`,
      `極大値 $f(${x1})=\\dfrac{${x1 * x1 + p}}{${x1 - q}}=${v1}$、極小値 $f(${x2})=\\dfrac{${x2 * x2 + p}}{${x2 - q}}=${v2}$`,
    ],
    point: "分数関数は定義域（分母 $\\ne0$）に注意して増減表をかく。この形では極大値の方が極小値より小さくなるが、まちがいではない（グラフが2つに分かれている）。",
    v: { p, q },
  };
});

add("x8-inflect", "diff", "Ⅲ", 4, "変曲点から係数を決める", (t, F) => {
  const r1 = t.ri(-3, 2), r2 = t.ri(r1 + 1, 3);
  const a = -(r1 + r2) - 4, b = r1 * r2 - 2 * a - 2, K = r2 * r2 + (a + 2) * r2 + a + b;
  const fpp = P([[1, "x^2"], [-(r1 + r2), "x"], [r1 * r2, ""]]);
  return {
    q: `関数 $f(x)=(x^2+ax+b)e^x$ のグラフが、$x=${r1}$ と $x=${r2}$ の点で変曲点をもつ。定数 $a,\\ b$ の値と、$x=${r2}$ の変曲点における接線の傾きを求めよ。`,
    form: `$a=${F.n(a)}$、$b=${F.n(b)}$、傾き $${F.n(K)}${eT(r2)}$`,
    steps: [
      `積の微分：$f'(x)=\\{x^2+(a+2)x+(a+b)\\}e^x$`,
      `$f''(x)=\\{x^2+(a+4)x+(2a+b+2)\\}e^x$`,
      `$e^x>0$ なので、$f''$ の符号は2次式で決まる。変曲点が $x=${r1},\\ ${r2}$ なら 2次式 $=${px(r1)}${px(r2)}=${fpp}$`,
      `係数を比べる：$a+4=${-(r1 + r2)}$、$2a+b+2=${r1 * r2}$ より $a=${a}$、$b=${b}$`,
      `$f'(${r2})=(${r2 * r2}${sg((a + 2) * r2)}${sg(a + b)})${eT(r2) || "e^0"}=${K}${eT(r2)}$`,
    ],
    point: "変曲点は $f''(x)$ の符号が変わる点。$e^x$ がかかっている関数では、$e^x>0$ をはずして残りの多項式だけを見ればよい。",
    detail: [
      `方針：$f''(x)$ を求め、変曲点の $x$ 座標が $f''(x)=0$ の解になる（しかも符号が変わる）ことから、係数を比べて $a,\\ b$ を決める。`,
      `$f'$：$(x^2+ax+b)'e^x+(x^2+ax+b)e^x=\\{x^2+(a+2)x+(a+b)\\}e^x$。`,
      `$f''$：同じ計算をもう1回して $\\{x^2+(a+4)x+(2a+b+2)\\}e^x$。`,
      `理由：$e^x>0$ だから $f''$ の符号は $g(x)=x^2+(a+4)x+(2a+b+2)$ の符号と同じ。$x=${r1},\\ ${r2}$ で符号が変わるので、$g(x)=${px(r1)}${px(r2)}$（$x^2$ の係数は $1$）。`,
      `係数比較：$a+4=${-(r1 + r2)}$ から $a=${a}$。$2a+b+2=${r1 * r2}$ から $b=${r1 * r2}-${pa(2 * a)}-2=${b}$。`,
      `接線の傾き：$f'(${r2})=\\{${r2 * r2}+${pa(a + 2)}\\cdot${pa(r2)}+${pa(a + b)}\\}${eT(r2) || "e^0"}=${K}${eT(r2)}$。`,
      `確かめ：$a=${a},\\ b=${b}$ を $f''$ の式に入れると $\\{${fpp}\\}e^x$ となり、$x=${r1},\\ ${r2}$ の前後で符号が変わる。`,
      `よくあるまちがい：$f''(x)=0$ になる点をすべて変曲点としてしまう（重解なら符号が変わらない）。また、積の微分で $(x^2+ax+b)e^x$ の後ろの項を忘れ、$f'(x)=(2x+a)e^x$ とする。`,
    ],
    v: { r1, r2 },
  };
});

add("x8-rootcount", "diff", "Ⅲ", 5, "方程式の実数解の個数（指数関数）", (t, F) => {
  const p = t.ri(-5, 3);
  need(p !== -2);
  const E = -(p + 2), Thr = 4 * Math.exp(E), cnt = Thr > 1 ? 3 : 1;
  return {
    q: `$x$ の方程式 $${sqx(p)}=ke^x$（$k$ は実数の定数）について答えよ。<br>(1) 異なる3つの実数解をもつような $k$ の値の範囲を求めよ。<br>(2) $k=1$ のときの実数解の個数を求めよ。`,
    form: `(1) $0<k<${F.n(4)}e^{${F.n(E)}}$　(2) $${F.n(cnt)}$ 個`,
    steps: [
      `$e^x>0$ なので $k=${sqx(p)}e^{-x}$。$g(x)=${sqx(p)}e^{-x}$ のグラフと直線 $y=k$ の共有点の個数を数える`,
      `$g'(x)=\\{2${px(p)}-${sqx(p)}\\}e^{-x}=-${px(p)}${px(p + 2)}e^{-x}$`,
      `極小値 $g(${p})=0$、極大値 $g(${p + 2})=4e^{${E}}$`,
      `$x\\to-\\infty$ で $g(x)\\to\\infty$、$x\\to\\infty$ で $g(x)\\to0$（$g(x)\\ge0$）`,
      `3つの共有点 ⇔ $0<k<4e^{${E}}$`,
      `(2) $e\\approx2.72$ より $4e^{${E}}\\approx${Thr.toFixed(2)}${Thr > 1 ? ">" : "<"}1$。よって $k=1$ のとき ${cnt} 個`,
    ],
    point: "「$=k$」の形に分けて（定数分離）、左辺のグラフと横線 $y=k$ の交点を数える。グラフのはし（$x\\to\\pm\\infty$）の様子も必ず調べる。",
    detail: [
      `方針：$k$ を右辺だけに集めて $k=g(x)$ の形にする（定数分離）。$g(x)$ の増減とはしの様子からグラフをかき、横線 $y=k$ を上下に動かして共有点を数える。`,
      `理由：$e^x>0$ なので両辺を $e^x$ で割ってよく、解の個数は変わらない。$y=g(x)$ と $y=k$ の共有点の $x$ 座標が、もとの方程式の実数解。`,
      `微分：$g(x)=${sqx(p)}e^{-x}$ より $g'(x)=2${px(p)}e^{-x}-${sqx(p)}e^{-x}=-${px(p)}${px(p + 2)}e^{-x}$。`,
      `増減：$x<${p}$ で減少、$${p}<x<${p + 2}$ で増加、$x>${p + 2}$ で減少。極小値 $g(${p})=0$、極大値 $g(${p + 2})=2^2e^{-(${p + 2})}=4e^{${E}}$。`,
      `はし：$x\\to-\\infty$ では $${sqx(p)}\\to\\infty$、$e^{-x}\\to\\infty$ なので $g\\to\\infty$。$x\\to\\infty$ では指数の方が速く大きくなるので $g\\to0$（ただし $g>0$）。`,
      `数える：$k<0$ で $0$ 個、$k=0$ で $1$ 個、$0<k<4e^{${E}}$ で $3$ 個、$k=4e^{${E}}$ で $2$ 個、$k>4e^{${E}}$ で $1$ 個。`,
      `(2)：$4e^{${E}}\\approx${Thr.toFixed(2)}$ と $1$ を比べると $${Thr > 1 ? "4e^{" + E + "}>1" : "4e^{" + E + "}<1"}$。だから $k=1$ は${Thr > 1 ? "3個の範囲に入る" : "極大値より上で、共有点は左側の1個だけ"}。`,
      `よくあるまちがい：$x\\to\\infty$ で $g\\to0$ になることを調べず、「$k$ が小さいと右側でも交わらない」と数えちがえる。また、$k=0$ の重解 $x=${p}$ を2個と数える。`,
    ],
    v: { p },
  };
});

/* ================= 関数とグラフ（数学Ⅲ） ================= */
add("x8-mobinv", "func", "Ⅲ", 2, "分数関数の逆関数", (t, F) => {
  const NZ = [-4, -3, -2, -1, 1, 2, 3, 4];
  const a = t.pick(NZ), c = t.pick(NZ), b = t.ri(-6, 6);
  need(a * c - b !== 0 && b !== 0);
  const k0 = t.ri(-4, 5);
  need(k0 !== a);
  const val = fr(-c * k0 + b, k0 - a);
  need(small(val));
  return {
    q: `関数 $f(x)=\\dfrac{${P([[a, "x"], [b, ""]])}}{${xm(-c)}}$ の逆関数 $f^{-1}(x)$ を求めよ。また、$f^{-1}(${k0})$ の値を求めよ。`,
    form: `$f^{-1}(x)=\\dfrac{${F.n(-c)}x+\\left(${F.n(b)}\\right)}{x+\\left(${F.n(-a)}\\right)}$、$f^{-1}(${k0})=${F.f(val)}$`,
    steps: [
      `$y=\\dfrac{${P([[a, "x"], [b, ""]])}}{${xm(-c)}}$ とおき、$x$ について解く：$y(${xm(-c)})=${P([[a, "x"], [b, ""]])}$`,
      `$(${xm(a, "y")})x=${P([[-c, "y"], [b, ""]])}$ より $x=\\dfrac{${P([[-c, "y"], [b, ""]])}}{${xm(a, "y")}}$`,
      `$x$ と $y$ を入れかえて $f^{-1}(x)=\\dfrac{${P([[-c, "x"], [b, ""]])}}{${xm(a)}}$`,
      `$f^{-1}(${k0})=\\dfrac{${-c * k0 + b}}{${k0 - a}}=${ftex(val)}$`,
    ],
    point: "逆関数は「$y=f(x)$ を $x$ について解いて、$x$ と $y$ を入れかえる」。分数関数の逆関数も分数関数で、漸近線の $x$ と $y$ が入れかわる。",
    v: { a, b, c, k0 },
  };
});

add("x8-fracineq", "func", "Ⅲ", 3, "分数不等式（グラフの上下）", (t, F) => {
  const q = t.ri(-4, 2), m1 = t.ri(q + 1, q + 4), m2 = t.ri(m1 + 1, m1 + 4), r = m1 + m2 - q - 1, p = q * r - m1 * m2;
  need(q + p !== 0);
  return {
    q: `不等式 $\\dfrac{${xm(-p)}}{${xm(q)}}>${xm(r)}$ を解け。`,
    form: `$x<${F.n(q)}$、$${F.n(m1)}<x<${F.n(m2)}$`,
    steps: [
      `右辺を移して通分：$\\dfrac{${xm(-p)}-${px(r)}${px(q)}}{${xm(q)}}>0$`,
      `分子を整理：$-(${P([[1, "x^2"], [-(q + r + 1), "x"], [q * r - p, ""]])})=-${px(m1)}${px(m2)}$`,
      `よって $\\dfrac{${px(m1)}${px(m2)}}{${xm(q)}}<0$`,
      `$${q}<${m1}<${m2}$ に注意して符号を調べると、$x<${q}$ または $${m1}<x<${m2}$`,
    ],
    point: "分母に文字がある不等式は、両辺に分母を掛けない（分母の符号で向きが変わる）。移項して1つの分数にし、符号表で調べる。",
    v: { p, q, r },
  };
});

add("x8-sqrtline", "func", "Ⅲ", 4, "無理方程式の実数解の個数", (t, F) => {
  const a = t.pick([1, 2, 3, 4, 5, 6, 8]), h = t.ri(-4, 4), up = fadd(fi(h), fr(a, 4));
  const kq = t.pick([h - 1, h - 2, Math.floor(up[0] / up[1]) + 1]), cnt = kq < h ? 1 : 0;
  const inside = P([[a, "x"], [a * h, ""]]);
  return {
    q: `$x$ の方程式 $\\sqrt{${inside}}=x+k$ が異なる2つの実数解をもつような定数 $k$ の値の範囲を求めよ。また、$k=${kq}$ のときの実数解の個数を求めよ。`,
    form: `$${F.n(h)}\\le k<${F.f(up)}$、$k=${kq}$ のとき $${F.n(cnt)}$ 個`,
    steps: [
      `$y=\\sqrt{${inside}}$（点 $(${-h},\\ 0)$ から右上にのびる）と、傾き $1$ の直線 $y=x+k$ の共有点を数える`,
      `直線が端点 $(${-h},\\ 0)$ を通る：$0=${-h}+k$ より $k=${h}$。このとき共有点は2個`,
      `接する：2乗して $x^2+(2k-${a})x+k^2${sg(-a * h)}=0$ の判別式 $=0$。$(2k-${a})^2-4(k^2${sg(-a * h)})=${P([[-4 * a, "k"], [a * a + 4 * a * h, ""]])}=0$ より $k=${ftex(up)}$`,
      `直線を下から上へ動かすと、$${h}\\le k<${ftex(up)}$ で2個`,
      `$k=${kq}$ は${cnt ? `$k<${h}$ なので共有点は1個` : `$k>${ftex(up)}$ なので共有点はない（0個）`}`,
    ],
    point: "無理方程式は「グラフの共有点」で考える。直線を平行に動かし、端点を通るときと接するときが境目になる。",
    detail: [
      `方針：方程式の解を直接求めず、曲線 $y=\\sqrt{${inside}}$ と直線 $y=x+k$ の共有点の個数として考える。境目は「端点を通る」と「接する」の2つ。`,
      `理由：$\\sqrt{\\ }$ は $0$ 以上なので、2乗した2次方程式の解のうち $x+k\\ge0$ を満たすものだけが本当の解。グラフで見るとこの条件が自然に入る。`,
      `曲線：$y=\\sqrt{${a}(${xm(-h)})}$ は、点 $(${-h},\\ 0)$ を端とし、右へ行くほどゆるやかに増える（上に凸）。`,
      `端点：直線が $(${-h},\\ 0)$ を通るのは $k=${h}$。このとき端点ともう1点の2個で交わる。`,
      `接する：$(x+k)^2=${inside}$ を整理して $x^2+(2k-${a})x+k^2${sg(-a * h)}=0$。判別式 $D=${P([[-4 * a, "k"], [a * a + 4 * a * h, ""]])}=0$ より $k=${ftex(up)}$。`,
      `まとめ：直線を下から上へ動かすと、$k<${h}$ で1個、$${h}\\le k<${ftex(up)}$ で2個、$k=${ftex(up)}$ で1個（接する）、$k>${ftex(up)}$ で0個。`,
      `確かめ：$k=${h}$ のとき2次方程式は $x^2+(${2 * h - a})x+${h * h - a * h}=0$、解は $x=${-h}$ と $x=${a - h}$ で、どちらも $x+k\\ge0$ を満たす。`,
      `よくあるまちがい：2乗した2次方程式の判別式 $D>0$ だけで答え、$k<${h}$ までふくめてしまう（片方の解は $x+k<0$ で、もとの方程式を満たさない）。`,
    ],
    v: { a, h, kq },
  };
});

add("x8-mobinvol", "func", "Ⅲ", 5, "f(f(x))=x となる分数関数と合成", (t, F) => {
  const a = t.ri(-4, 4), b = t.ri(-8, 8);
  need(a * a + b !== 0);
  const p1 = t.ri(-3, 4), p2 = t.ri(-3, 4), tt = t.ri(-3, 5);
  need(p1 < p2 && p1 !== a && p2 !== a && tt !== a && tt !== p1 && tt !== p2);
  const f = (x) => fr(a * x + b, x - a);
  const q1 = f(p1), q2 = f(p2), ft = f(tt), s1 = fadd(fi(p1), q1), s2 = fadd(fi(p2), q2);
  need(q1[1] <= 9 && q2[1] <= 9 && small(q1, q2, ft) && s1[0] !== 0 && s2[0] !== 0 && fcmp(s1, s2) !== 0);
  const N = t.pick([2025, 2026, 2027]), valN = N % 2 ? ft : fi(tt);
  const e1 = fmul(fi(p1), q1), e2 = fmul(fi(p2), q2);
  return {
    q: `定数 $a,\\ b,\\ c$ について $f(x)=\\dfrac{ax+b}{x+c}$ とする。$f(x)$ は定数でも $x$ そのものでもなく、定義される範囲のすべての $x$ で $f(f(x))=x$ が成り立つ。さらに $f(${p1})=${ftex(q1)}$、$f(${p2})=${ftex(q2)}$ である。$a,\\ b,\\ c$ を求めよ。また、$f$ を ${N} 回合成した関数を $f^{(${N})}$ とするとき、$f^{(${N})}(${tt})$ を求めよ。`,
    form: `$a=${F.n(a)}$、$b=${F.n(b)}$、$c=${F.n(-a)}$、$f^{(${N})}(${tt})=${F.f(valN)}$`,
    steps: [
      `$f(f(x))=\\dfrac{a\\cdot\\frac{ax+b}{x+c}+b}{\\frac{ax+b}{x+c}+c}=\\dfrac{(a^2+b)x+b(a+c)}{(a+c)x+b+c^2}$`,
      `$=x$ がすべての $x$ で成り立つ ⇔ $(a+c)x^2+(c^2-a^2)x-b(a+c)=0$ が恒等式。よって $a+c=0$`,
      `$c=-a$ なので $f(x)=\\dfrac{ax+b}{x-a}$。$f(${p1})=${ftex(q1)}$ より $${FT([[s1, "a"]])}+b=${ftex(e1)}$`,
      `$f(${p2})=${ftex(q2)}$ より $${FT([[s2, "a"]])}+b=${ftex(e2)}$。連立して $a=${a}$、$b=${b}$、$c=${-a}$`,
      `$f(f(x))=x$ なので、2回ごとにもとにもどる。$f^{(${N})}(${tt})=${N % 2 ? `f(${tt})=${ftex(ft)}` : `${tt}`}$`,
    ],
    point: "$f(f(x))=x$ は「$f$ の逆関数が $f$ 自身」ということ。分数関数 $\\dfrac{ax+b}{x+c}$ ではこれが $a+c=0$ と同じになる。",
    detail: [
      `方針：$f(f(x))$ を計算して $x$ と比べ、恒等式の係数比較で $a$ と $c$ の関係を出す。そのあと、与えられた2つの値で $a,\\ b$ を決める。`,
      `合成：分子・分母に $x+c$ を掛けると $f(f(x))=\\dfrac{a(ax+b)+b(x+c)}{(ax+b)+c(x+c)}=\\dfrac{(a^2+b)x+b(a+c)}{(a+c)x+b+c^2}$。`,
      `理由：これが $x$ と等しいので、分母を払って $(a+c)x^2+(c^2-a^2)x-b(a+c)=0$。すべての $x$ で成り立つから係数はすべて $0$。$x^2$ の係数から $a+c=0$（このとき残りの係数も $0$ になる）。`,
      `2つの条件：$f(x)=\\dfrac{ax+b}{x-a}$。$f(${p1})=${ftex(q1)}$ を分母を払って整理すると $${FT([[s1, "a"]])}+b=${ftex(e1)}$。$f(${p2})=${ftex(q2)}$ からは $${FT([[s2, "a"]])}+b=${ftex(e2)}$。`,
      `連立：引き算して $b$ を消すと $a=${a}$。代入して $b=${b}$、$c=-a=${-a}$。`,
      `合成の回数：$f^{(2)}=f\\circ f$ は $x$ そのものなので、偶数回はもとにもどり、奇数回は $f$ 1回と同じ。${N} は${N % 2 ? "奇数" : "偶数"}なので $f^{(${N})}(${tt})=${N % 2 ? `f(${tt})=\\dfrac{${a * tt + b}}{${tt - a}}=${ftex(ft)}` : `${tt}`}$。`,
      `確かめ：$f(${ftex(q1)})$ を計算すると $${p1}$ にもどる（$f$ は自分自身の逆関数）。また $f(x)=x$ ではないことも、$f(${p1})\\ne${p1}$ からわかる。`,
      `よくあるまちがい：$f(f(x))=x$ から「$f(x)=x$」としてしまう。また、$a+c=0$ を使わずに $a,\\ b,\\ c$ の3つを2つの値だけで決めようとして式が足りなくなる。`,
    ],
    v: { a, b, p1, p2, tt, N },
  };
});

/* ================= 指数関数・対数関数 ================= */
add("x8-logineq", "func", "Ⅱ", 3, "真数条件のある対数不等式", (t, F) => {
  const B = t.pick([2, 3]), half = t.pick([false, true]), i = t.ri(0, B === 2 ? 2 : 1), j = t.ri(i + 1, B === 2 ? 4 : 2);
  const p = t.ri(-5, 5), q = p + B ** j - B ** i, m2 = q + B ** i, m1 = p + q - m2, k = i + j, Bk = B ** k;
  const base = half ? `\\frac{1}{${B}}` : `${B}`;
  const lhs = `\\log_{${base}}(${xm(p)})+\\log_{${base}}(${xm(q)})`;
  return {
    q: `不等式 $${lhs}${half ? `\\ge${-k}` : `\\le${k}`}$ を解け。`,
    form: `$${F.n(q)}<x\\le${F.n(m2)}$`,
    steps: [
      `真数は正：$x>${p}$ かつ $x>${q}$ より $x>${q}$`,
      `左辺をまとめる：$\\log_{${base}}${px(p)}${px(q)}$`,
      half
        ? `底 $\\dfrac{1}{${B}}$ は $1$ より小さいので、不等号の向きが変わる：$${px(p)}${px(q)}\\le\\left(\\dfrac{1}{${B}}\\right)^{${-k}}=${Bk}$`
        : `底 $${B}$ は $1$ より大きいので、向きはそのまま：$${px(p)}${px(q)}\\le${B}^{${k}}=${Bk}$`,
      `$${P([[1, "x^2"], [-(p + q), "x"], [p * q - Bk, ""]])}\\le0$、$${px(m1)}${px(m2)}\\le0$ より $${m1}\\le x\\le${m2}$`,
      `真数条件と合わせて $${q}<x\\le${m2}$`,
    ],
    point: "対数の不等式は ①真数条件 ②底が $1$ より大きいか小さいか（向き）を先に確かめる。最後に真数条件と共通部分をとる。",
    v: { B, half, p, q, k },
  };
});

add("x8-expmin", "func", "Ⅱ", 4, "a^x+a^{-x} のおきかえと最小値", (t, F) => {
  const kind = t.pick(["in", "in", "edge"]);
  const [B, m] = kind === "in" ? t.pick([[2, 1], [2, 2], [3, 1]]) : [t.pick([2, 3]), 0];
  const a = kind === "in" ? fmul(fi(2), fadd(fi(B ** m), fr(1, B ** m))) : fi(t.pick([-3, -2, -1, 1, 2, 3]));
  const b = t.ri(-5, 8), ha = fdiv(a, fi(2));
  const mn = kind === "in" ? fsub(fi(b - 2), fmul(ha, ha)) : fi(2 - 2 * a[0] + b);
  need(small(mn));
  const aT = a[0] > 0 ? `-${ftex(a)}` : `+${ftex(fabs(a))}`;
  const yT = `${B * B}^x+${B * B}^{-x}${aT}(${B}^x+${B}^{-x})${sg(b)}`;
  const quad = `t^2${jn(FT([[fneg(a), "t"], [fi(b - 2), ""]]))}`;
  return {
    q: `関数 $y=${yT}$ の最小値と、そのときの $x$ の値を求めよ。`,
    form: kind === "in" ? `最小値 $${F.f(mn)}$（$x=\\pm${F.n(m)}$）` : `最小値 $${F.f(mn)}$（$x=${F.n(0)}$）`,
    steps: [
      `$t=${B}^x+${B}^{-x}$ とおく。相加・相乗平均より $t\\ge2\\sqrt{${B}^x\\cdot${B}^{-x}}=2$（等号は $x=0$）`,
      `$${B * B}^x+${B * B}^{-x}=t^2-2$ なので $y=${quad}=\\left(${tm(ha)}\\right)^2${jn(ftex(fsub(fi(b - 2), fmul(ha, ha))))}$`,
      kind === "in"
        ? `軸 $t=${ftex(ha)}$ は $t\\ge2$ の範囲にあるので、$t=${ftex(ha)}$ で最小値 $${ftex(mn)}$`
        : `軸 $t=${ftex(ha)}$ は $2$ より左にあるので、$t\\ge2$ では増加。$t=2$ で最小値 $${4}${jn(FT([[fneg(fmul(fi(2), a)), ""]]))}${sg(b - 2)}=${ftex(mn)}$`,
      kind === "in"
        ? `$X=${B}^x$ とすると $X+\\dfrac1X=${ftex(ha)}=${B ** m}+\\dfrac{1}{${B ** m}}$ より $X=${B ** m},\\ \\dfrac{1}{${B ** m}}$、$x=\\pm${m}$`
        : `$t=2$ となるのは $x=0$ のとき`,
    ],
    point: "$a^x+a^{-x}=t$ とおくと $a^{2x}+a^{-2x}=t^2-2$。$t$ の範囲（$t\\ge2$）を忘れずに、2次関数の最小値を考える。",
    detail: [
      `方針：$${B}^x+${B}^{-x}=t$ とおくと、$${B * B}^x+${B * B}^{-x}$ も $t$ で表せて、$y$ は $t$ の2次関数になる。あとは $t$ の範囲で最小値を考える。`,
      `理由（おきかえ）：$(${B}^x+${B}^{-x})^2=${B * B}^x+2+${B * B}^{-x}$ なので $${B * B}^x+${B * B}^{-x}=t^2-2$。`,
      `理由（範囲）：$${B}^x>0$、$${B}^{-x}>0$ で積が $1$ なので、相加・相乗平均より $t\\ge2$。等号は $${B}^x=${B}^{-x}$、つまり $x=0$。$t$ は $2$ 以上のすべての値をとる。`,
      `2次関数：$y=${quad}=\\left(${tm(ha)}\\right)^2${jn(ftex(fsub(fi(b - 2), fmul(ha, ha))))}$。軸は $t=${ftex(ha)}$。`,
      kind === "in"
        ? `場合分け：軸 $${ftex(ha)}\\ge2$ なので、頂点で最小。最小値 $${ftex(mn)}$。`
        : `場合分け：軸 $${ftex(ha)}<2$ なので、$t\\ge2$ では右上がり。はしの $t=2$ で最小値 $${ftex(mn)}$。`,
      kind === "in"
        ? `$x$ にもどす：$X=${B}^x>0$ とおくと $X^2-${ftex(ha)}X+1=0$。解は $X=${B ** m}$ と $\\dfrac{1}{${B ** m}}$ なので $x=${m}$、$-${m}$。`
        : `$x$ にもどす：$t=2$ は相加・相乗平均の等号のときで、$x=0$。`,
      `確かめ：${kind === "in" ? `$x=${m}$ を入れると $t=${B ** m}+\\dfrac{1}{${B ** m}}=${ftex(ha)}$、$y=${fsq(ha)}-2${aT}\\cdot${ftex(ha)}${sg(b)}=${ftex(mn)}$。` : `$x=0$ を入れると $y=1+1${aT}\\cdot2${sg(b)}=${ftex(mn)}$。`}`,
      `よくあるまちがい：$t$ の範囲を考えず、${kind === "in" ? "頂点の値をそのまま使ってよいかを確かめない" : "頂点 $t=" + ftex(ha) + "$ の値を最小値としてしまう（$t\\ge2$ の外）"}。また、$${B * B}^x+${B * B}^{-x}=t^2$ と $-2$ を忘れる。`,
    ],
    v: { B, a, b },
  };
});

add("x8-digits2", "func", "Ⅱ", 5, "常用対数で桁数・最高位・小数の位", (t, F) => {
  const a = t.ri(5, 60), b = t.ri(0, 30);
  need(a + b >= 20);
  const L2 = 0.301, L3 = 0.4771, L7 = 0.8451;
  const LOG = [null, 0, L2, L3, 2 * L2, 1 - L2, L2 + L3, L7, 3 * L2, 2 * L3, 1];
  const Lap = a * L2 + b * L3, Ltr = a * Math.log10(2) + b * Math.log10(3);
  need(Math.floor(Ltr) === Math.floor(Lap));
  const D = Math.floor(Lap) + 1, f = Lap - Math.floor(Lap), g = 1 - f;
  need(LOG.slice(1).every((x) => Math.abs(f - x) > 0.005 && Math.abs(g - x) > 0.005));
  let lead = 1, li = 1;
  for (let d = 1; d <= 9; d++) { if (LOG[d] < f) lead = d; if (LOG[d] < g) li = d; }
  const Nt = b ? `2^{${a}}\\cdot3${b === 1 ? "" : `^{${b}}`}` : `2^{${a}}`;
  const lg = (d) => (d === 10 ? "1" : `\\log_{10}${d}`);
  const v4 = (x) => x.toFixed(4);
  return {
    q: `$\\log_{10}2=0.3010$、$\\log_{10}3=0.4771$、$\\log_{10}7=0.8451$ とする。$N=${Nt}$ について答えよ。<br>(1) $N$ は何桁の整数か。(2) $N$ の最高位の数字は何か。(3) $\\dfrac{1}{N}$ を小数で表したとき、小数第何位に初めて $0$ でない数字が現れるか。また、その数字は何か。`,
    form: `(1) $${F.n(D)}$ 桁　(2) $${F.n(lead)}$　(3) 小数第 $${F.n(D)}$ 位、数字 $${F.n(li)}$`,
    steps: [
      `$\\log_{10}N=${a}\\times0.3010${b ? `+${b}\\times0.4771` : ""}=${v4(Lap)}$`,
      `$${D - 1}\\le\\log_{10}N<${D}$ より $10^{${D - 1}}\\le N<10^{${D}}$。$N$ は ${D} 桁`,
      `小数部分 $${v4(f)}$ について $${lg(lead)}=${v4(LOG[lead])}<${v4(f)}<${lg(lead + 1)}${lead + 1 < 10 ? `=${v4(LOG[lead + 1])}` : ""}$ より最高位は $${lead}$`,
      `$\\log_{10}\\dfrac1N=-${v4(Lap)}=-${D}+${v4(g)}$`,
      `$${lg(li)}=${v4(LOG[li])}<${v4(g)}<${lg(li + 1)}${li + 1 < 10 ? `=${v4(LOG[li + 1])}` : ""}$ より $\\dfrac1N=${li}.\\cdots\\times10^{-${D}}$。小数第 ${D} 位に初めて $${li}$ が現れる`,
    ],
    point: "$\\log_{10}N$ の整数部分で桁数、小数部分で最高位の数字がわかる。$\\dfrac1N$ は $-\\log_{10}N$ を「負の整数 $+$ 小数部分（$0$ 以上 $1$ 未満）」に直す。",
    detail: [
      `方針：$\\log_{10}N$ を「整数部分 $+$ 小数部分」に分ける。整数部分が桁数、小数部分を $\\log_{10}1,\\ \\log_{10}2,\\dots$ と比べて最高位の数字を決める。$\\dfrac1N$ も同じ考え方。`,
      `理由：$\\log_{10}N=n+\\alpha$（$n$ は整数、$0\\le\\alpha<1$）なら $N=10^{\\alpha}\\times10^n$ で、$1\\le10^\\alpha<10$。$10^\\alpha$ の整数部分が最高位の数字、$n+1$ が桁数。`,
      `計算：$\\log_{10}N=${a}\\times0.3010${b ? `+${b}\\times0.4771` : ""}=${v4(Lap)}$。整数部分 $${D - 1}$ なので ${D} 桁。`,
      `最高位：使える値は $\\log_{10}4=0.6020$、$\\log_{10}5=1-\\log_{10}2=0.6990$、$\\log_{10}6=0.7781$、$\\log_{10}8=0.9030$、$\\log_{10}9=0.9542$ など。$${v4(f)}$ は $${lg(lead)}$ と $${lg(lead + 1)}$ の間なので、最高位は $${lead}$。`,
      `$\\dfrac1N$：$\\log_{10}\\dfrac1N=-${v4(Lap)}$。小数部分を $0$ 以上にするため $-${D}+${v4(g)}$ と書く。だから $\\dfrac1N=10^{${v4(g)}}\\times10^{-${D}}$。`,
      `数字：$${v4(g)}$ は $${lg(li)}$ と $${lg(li + 1)}$ の間なので $10^{${v4(g)}}=${li}.\\cdots$。$${li}.\\cdots\\times10^{-${D}}$ は小数第 ${D} 位に初めて $${li}$ が現れる。`,
      `確かめ：$10^{${v4(f)}}\\times10^{${v4(g)}}=10$ なので、$${lead}.\\cdots$ と $${li}.\\cdots$ を掛けるとちょうど $10$。実際 $${lead}\\times${li}\\le10<${lead + 1}\\times${li + 1}$ で、矛盾しない。`,
      `よくあるまちがい：$-${v4(Lap)}$ の小数部分を $0.${v4(f).slice(2)}$ としてしまう（負の数の小数部分は $1$ から引いたもの）。桁数を整数部分 $${D - 1}$ のまま答える。`,
    ],
    v: { a, b },
  };
});

/* ================= 図形と三角比 ================= */
add("x8-tetra", "fig", "Ⅰ", 3, "直角に交わる3辺をもつ四面体", (t, F) => {
  const TR = [[1, 1, 2, 3], [1, 2, 3, 7], [1, 2, 8, 18], [1, 3, 4, 13], [1, 4, 5, 21], [1, 5, 6, 31], [2, 2, 4, 12], [2, 3, 5, 19], [2, 3, 9, 33], [2, 4, 6, 28], [2, 5, 7, 39], [2, 6, 8, 52], [3, 3, 6, 27], [3, 4, 7, 37], [3, 5, 8, 49], [3, 6, 9, 63], [4, 4, 8, 48], [4, 5, 9, 61], [4, 7, 7, 63], [5, 5, 10, 75], [6, 7, 7, 77], [6, 7, 9, 93], [6, 8, 9, 102]];
  const tr = t.pick(TR), s = tr[3], [A, B, C] = t.shuffle(tr.slice(0, 3));
  const area = fr(s, 2), V = fr(A * B * C, 6), h = fr(A * B * C, s);
  need(small(area, V, h));
  const AB2 = A * A + B * B, BC2 = B * B + C * C, CA2 = C * C + A * A;
  return {
    q: `四面体 $\\mathrm{OABC}$ において、$\\mathrm{OA}=${A}$、$\\mathrm{OB}=${B}$、$\\mathrm{OC}=${C}$、$\\angle\\mathrm{AOB}=\\angle\\mathrm{BOC}=\\angle\\mathrm{COA}=90^\\circ$ である。$\\triangle\\mathrm{ABC}$ の面積 $S$、四面体の体積 $V$、頂点 $\\mathrm{O}$ から平面 $\\mathrm{ABC}$ に下ろした垂線の長さ $h$ を求めよ。`,
    form: `$S=${F.f(area)}$、$V=${F.f(V)}$、$h=${F.f(h)}$`,
    steps: [
      `三平方の定理：$\\mathrm{AB}^2=${AB2}$、$\\mathrm{BC}^2=${BC2}$、$\\mathrm{CA}^2=${CA2}$`,
      `余弦定理：$\\cos\\angle\\mathrm{BAC}=\\dfrac{${AB2}+${CA2}-${BC2}}{2\\sqrt{${AB2}}\\sqrt{${CA2}}}=\\dfrac{${A * A}}{\\sqrt{${AB2 * CA2}}}$`,
      `$\\sin^2\\angle\\mathrm{BAC}=1-\\dfrac{${A ** 4}}{${AB2 * CA2}}=\\dfrac{${s * s}}{${AB2 * CA2}}$`,
      `$S=\\dfrac12\\cdot\\mathrm{AB}\\cdot\\mathrm{CA}\\sin\\angle\\mathrm{BAC}=\\dfrac12\\sqrt{${AB2 * CA2}}\\cdot\\dfrac{${s}}{\\sqrt{${AB2 * CA2}}}=${ftex(area)}$`,
      `底面 $\\triangle\\mathrm{OAB}$、高さ $\\mathrm{OC}$ として $V=\\dfrac13\\cdot\\dfrac12\\cdot${A}\\cdot${B}\\cdot${C}=${ftex(V)}$`,
      `$V=\\dfrac13Sh$ より $h=\\dfrac{3V}{S}=${ftex(h)}$`,
    ],
    point: "体積は「求めやすい底面」で出し、同じ体積を別の底面で表して高さを求める。空間の三角形は、辺の長さから余弦定理 → $\\sin$ → 面積の順。",
    v: { A, B, C },
  };
});

add("x8-cyclic2", "fig", "Ⅰ", 5, "円に内接する四角形の2本の対角線", (t, F) => {
  const a = t.ri(2, 8), b = t.ri(2, 8), c = t.ri(2, 8), d = t.ri(2, 8);
  const cB = fr(a * a + b * b - c * c - d * d, 2 * (a * b + c * d)), cA = fr(a * a + d * d - b * b - c * c, 2 * (a * d + b * c));
  need(Math.abs(cB[0]) < cB[1] && Math.abs(cA[0]) < cA[1] && cB[0] !== 0 && cA[0] !== 0);
  const AC2 = fr((a * c + b * d) * (a * d + b * c), a * b + c * d), BD2 = fr((a * c + b * d) * (a * b + c * d), a * d + b * c), PR = a * c + b * d;
  need(small(AC2, BD2) && AC2[1] > 1);
  const AC2b = fsub(fi(a * a + b * b), fmul(fi(2 * a * b), cB)), BD2b = fsub(fi(a * a + d * d), fmul(fi(2 * a * d), cA));
  return {
    q: `円に内接する四角形 $\\mathrm{ABCD}$ において、$\\mathrm{AB}=${a}$、$\\mathrm{BC}=${b}$、$\\mathrm{CD}=${c}$、$\\mathrm{DA}=${d}$ である。対角線について、$\\mathrm{AC}^2$、$\\mathrm{BD}^2$ と、積 $\\mathrm{AC}\\cdot\\mathrm{BD}$ を求めよ。`,
    form: `$\\mathrm{AC}^2=${F.f(AC2)}$、$\\mathrm{BD}^2=${F.f(BD2)}$、$\\mathrm{AC}\\cdot\\mathrm{BD}=${F.n(PR)}$`,
    steps: [
      `$\\angle\\mathrm{B}+\\angle\\mathrm{D}=180^\\circ$ より $\\cos\\mathrm{D}=-\\cos\\mathrm{B}$。$\\triangle\\mathrm{ABC}$ と $\\triangle\\mathrm{ACD}$ で $\\mathrm{AC}^2$ を表して等しいとおく`,
      `$${a * a + b * b}-${2 * a * b}\\cos\\mathrm{B}=${c * c + d * d}+${2 * c * d}\\cos\\mathrm{B}$ より $\\cos\\mathrm{B}=${ftex(cB)}$、$\\mathrm{AC}^2=${ftex(AC2b)}$`,
      `同じく $\\angle\\mathrm{A}+\\angle\\mathrm{C}=180^\\circ$：$${a * a + d * d}-${2 * a * d}\\cos\\mathrm{A}=${b * b + c * c}+${2 * b * c}\\cos\\mathrm{A}$ より $\\cos\\mathrm{A}=${ftex(cA)}$`,
      `$\\mathrm{BD}^2=${a * a + d * d}-${2 * a * d}\\cdot${fpa(cA)}=${ftex(BD2b)}$`,
      `$\\mathrm{AC}^2\\cdot\\mathrm{BD}^2=${ftex(fmul(AC2, BD2))}=${PR}^2$ より $\\mathrm{AC}\\cdot\\mathrm{BD}=${PR}$`,
    ],
    point: "対角線ごとに「向かい合う角の和 $180^\\circ$」を使う。AC には $\\angle$B と $\\angle$D、BD には $\\angle$A と $\\angle$C の組を使う。",
    detail: [
      `方針：対角線 AC は $\\triangle\\mathrm{ABC}$ と $\\triangle\\mathrm{ACD}$ に共通なので、余弦定理を2回使って $\\cos\\mathrm{B}$ を求める。BD も同じように $\\triangle\\mathrm{ABD}$ と $\\triangle\\mathrm{BCD}$ で $\\cos\\mathrm{A}$ を求める。`,
      `理由：円に内接する四角形は向かい合う角の和が $180^\\circ$。$\\cos(180^\\circ-\\theta)=-\\cos\\theta$ なので、2つの三角形の式が同じ未知数1つで書ける。`,
      `AC：$\\mathrm{AC}^2=${a}^2+${b}^2-2\\cdot${a}\\cdot${b}\\cos\\mathrm{B}=${c}^2+${d}^2+2\\cdot${c}\\cdot${d}\\cos\\mathrm{B}$。$${2 * (a * b + c * d)}\\cos\\mathrm{B}=${a * a + b * b - c * c - d * d}$ より $\\cos\\mathrm{B}=${ftex(cB)}$。`,
      `代入：$\\mathrm{AC}^2=${a * a + b * b}-${2 * a * b}\\cdot${fpa(cB)}=${ftex(AC2)}$。`,
      `BD：$\\mathrm{BD}^2=${a}^2+${d}^2-2\\cdot${a}\\cdot${d}\\cos\\mathrm{A}=${b}^2+${c}^2+2\\cdot${b}\\cdot${c}\\cos\\mathrm{A}$ より $\\cos\\mathrm{A}=${ftex(cA)}$、$\\mathrm{BD}^2=${ftex(BD2)}$。`,
      `積：$\\mathrm{AC}^2\\cdot\\mathrm{BD}^2=${ftex(AC2)}\\times${ftex(BD2)}=${PR * PR}$ なので $\\mathrm{AC}\\cdot\\mathrm{BD}=${PR}$。`,
      `確かめ：トレミーの定理（円に内接する四角形で $\\mathrm{AC}\\cdot\\mathrm{BD}=\\mathrm{AB}\\cdot\\mathrm{CD}+\\mathrm{AD}\\cdot\\mathrm{BC}$）でも $${a}\\cdot${c}+${d}\\cdot${b}=${PR}$ となり一致する。`,
      `よくあるまちがい：BD でも $\\cos\\mathrm{B}$ を使ってしまう（BD をはさむ角は A と C）。$\\cos\\mathrm{D}=\\cos\\mathrm{B}$ と符号を変え忘れる。`,
    ],
    v: { a, b, c, d },
  };
});

/* ---------- 外から使う ---------- */
export const MATH5_TYPES = T;
// 既存の単元に追加する型（units.js・add_premium.js の単元 id）
export const MATH5_UNIT_TYPES = {
  "m2-vec": ["x8-vecdiv", "x8-vecangle", "x8-vecfoot", "x8-vecarea", "x8-sphere", "x8-veclineplane", "x8-volratio", "x8-veccircum"],
  "m3-cplx": ["x8-cpolar", "x8-csquare", "x8-cpowim", "x8-cline", "x8-capollo", "x8-ceqtri", "x8-cellipse"],
  "m3-lim": ["x8-limgsum", "x8-limrange", "x8-limfloor", "x8-limtrig", "x8-limsqrtrec", "x8-lime2"],
  "m3-diff": ["x8-tannorm", "x8-fracext", "x8-inflect", "x8-rootcount"],
  "m3-func": ["x8-mobinv", "x8-fracineq", "x8-sqrtline", "x8-mobinvol"],
  "m2-explog": ["x8-logineq", "x8-expmin", "x8-digits2"],
  "m-tri": ["x8-tetra", "x8-cyclic2"],
  "pm-vec": ["x8-veclineplane", "x8-volratio", "x8-veccircum"],
  "pm-cplx": ["x8-capollo", "x8-ceqtri", "x8-cellipse"],
  "pm-limint": ["x8-limfloor"],
  "pm-seq": ["x8-limsqrtrec"],
  "pm-quad": ["x8-sqrtline"],
  "pm-case": ["x8-expmin"],
  "pm-stat": ["x8-cyclic2"],
};
const hashStr = (str) => { let x = 5381; for (const ch of str) x = (Math.imul(x, 33) + ch.codePointAt(0)) | 0; return "h" + (x >>> 0).toString(36) + str.length; };
const cache = new Map();
export function makeProblem5(id, seed) {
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
    const F = new Form();
    try {
      const { v, ...out } = tpl.gen(t, F);
      need(F.k <= 12); // 枠が多すぎる問題は作り直す
      const p ={ id, seed, lv: tpl.lv, title: tpl.title, ...out, labels: Object.keys(F.ans), key: F.ans, opts: F.opts, sig: hashStr(out.q + out.form) };
      if (globalThis.__MATH5_TEST__) globalThis.__MATH5_TEST__.set(key, v); // テスト用（ふだんは何もしない）
      cache.set(key, p);
      return p;
    } catch (e) { if (!(e instanceof Retry)) throw e; }
  }
  throw new Error("問題を作れませんでした: " + id);
}
