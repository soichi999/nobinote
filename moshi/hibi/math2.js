// 日々トレ（juken_app/app/lib）からコピー。直すときは元を直して tools/hibi/sync.mjs を動かす
// 数学ⅡBC（Ⅲ はあとで）の問題パターン。答えはア・イ…の枠に数字や「−」をマークする形（ノビノートの数学ⅠAと同じ）。
// 問題文・解説はこのアプリ用に自作。数値は seed から決まり、まちがえた問題は別の seed（＝別の数値）で出し直す。
// 型：{ id, u(まとめた単元), c(もとの科目), lv(1〜5), title, gen(t, F) → { q, form, steps, point } }
import { rng } from "./mc.js";

const LBL = [..."アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモ"];
class Retry extends Error {}
const need = (c) => { if (!c) throw new Retry(); };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const C = (n, k) => fact(n) / (fact(k) * fact(n - k));
// 分数 [分子, 分母]（約分ずみ・分母は正）
const fr = (n, d) => { need(d !== 0); const g = gcd(n, d) || 1; const s = d < 0 ? -1 : 1; return [(s * n) / g, (s * d) / g]; };
const ftex = ([n, d]) => (d === 1 ? `${n}` : `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${d}}`);

class Form {
  constructor() { this.k = 0; this.ans = {}; }
  box(ch) { const l = LBL[this.k++]; this.ans[l] = ch; return `[${l}]`; }
  // 整数：1けたずつ枠、負なら先頭の枠が「−」
  n(v) { need(Number.isInteger(v)); return (v < 0 ? this.box("−") : "") + [...String(Math.abs(v))].map((c) => this.box(c)).join(""); }
  // 分数（整数なら整数の枠）。符号は先頭の枠
  f([num, den]) { if (den === 1) return this.n(num); return (num < 0 ? this.box("−") : "") + `\\dfrac{${this.n(Math.abs(num))}}{${this.n(den)}}`; }
}

const T = [];
const add = (id, u, c, lv, title, gen) => T.push({ id, u, c, lv, title, gen });

/* ================= 数と式（Ⅱ いろいろな式） ================= */
add("x2-binom", "num", "Ⅱ", 2, "二項定理の係数", (t, F) => {
  const n = t.ri(4, 6), a = t.pick([1, 2, 3, -1, -2]), k = t.ri(1, n - 1);
  const coef = C(n, k) * a ** (n - k);
  const s = a < 0 ? `-${-a}` : `+${a}`;
  return {
    q: `$(x${s})^{${n}}$ を展開したときの $x^{${k}}$ の係数を求めよ。`,
    form: `$${F.n(coef)}$`,
    steps: [`一般項は $${"{}"}_{${n}}\\mathrm{C}_{r}\\,x^{${n}-r}\\,(${a})^{r}$`, `$x^{${k}}$ になるのは $r=${n - k}$`, `$${"{}"}_{${n}}\\mathrm{C}_{${n - k}}\\times(${a})^{${n - k}} = ${C(n, k)}\\times${a ** (n - k) < 0 ? "(" + a ** (n - k) + ")" : a ** (n - k)} = ${coef}$`],
    point: "負の数を何乗するかで符号が変わる。$(-2)^3=-8$。",
  };
});
add("x2-remainder", "num", "Ⅱ", 1, "剰余の定理", (t, F) => {
  const a = t.ri(-4, 4), b = t.ri(-5, 5), c = t.ri(-6, 6), k = t.pick([-2, -1, 1, 2, 3]);
  const r = k ** 3 + a * k * k + b * k + c;
  const P = `x^3${a ? (a > 0 ? "+" : "-") + (Math.abs(a) === 1 ? "" : Math.abs(a)) + "x^2" : ""}${b ? (b > 0 ? "+" : "-") + (Math.abs(b) === 1 ? "" : Math.abs(b)) + "x" : ""}${c ? (c > 0 ? "+" : "-") + Math.abs(c) : ""}`;
  return {
    q: `$P(x) = ${P}$ を $x${k > 0 ? "-" + k : "+" + -k}$ で割った余りを求めよ。`,
    form: `$${F.n(r)}$`,
    steps: [`剰余の定理：$x-a$ で割った余りは $P(a)$`, `$P(${k}) = ${r}$`],
    point: "実際に割り算しなくても、$P(a)$ を計算するだけでよい。",
  };
});
add("x2-factor", "num", "Ⅱ", 2, "因数定理で定数を決める", (t, F) => {
  const p = t.ri(-4, 4), q = t.ri(-6, 6), k = t.pick([-2, -1, 1, 2, 3]);
  const m = -(k ** 3 + p * k * k + q * k);
  const P = `x^3${p ? (p > 0 ? "+" : "-") + (Math.abs(p) === 1 ? "" : Math.abs(p)) + "x^2" : ""}${q ? (q > 0 ? "+" : "-") + (Math.abs(q) === 1 ? "" : Math.abs(q)) + "x" : ""}+m`;
  return {
    q: `$${P}$ が $x${k > 0 ? "-" + k : "+" + -k}$ で割り切れるとき、定数 $m$ の値を求めよ。`,
    form: `$m=${F.n(m)}$`,
    steps: [`因数定理：$x-a$ で割り切れる ⇔ $P(a)=0$`, `$P(${k}) = ${k ** 3 + p * k * k + q * k} + m = 0$`, `$m = ${m}$`],
    point: "「割り切れる」は「余りが0」。代入して0とおく。",
  };
});
add("x2-vieta", "num", "Ⅱ", 2, "解と係数の関係", (t, F) => {
  const s = t.ri(-5, 5), p = t.pick([-3, -2, -1, 1, 2, 3, 4]);
  const ask = t.pick(["sq", "inv"]);
  const eq = `x^2${s ? (s > 0 ? "-" : "+") + (Math.abs(s) === 1 ? "" : Math.abs(s)) + "x" : ""}${p > 0 ? "+" + p : "-" + -p}=0`;
  if (ask === "sq") return {
    q: `2次方程式 $${eq}$ の2つの解を $\\alpha,\\ \\beta$ とするとき、$\\alpha^2+\\beta^2$ の値を求めよ。`,
    form: `$${F.n(s * s - 2 * p)}$`,
    steps: [`$\\alpha+\\beta=${s},\\ \\alpha\\beta=${p}$`, `$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${s * s}-(${2 * p})=${s * s - 2 * p}$`],
    point: "$\\alpha+\\beta=-\\dfrac{b}{a},\\ \\alpha\\beta=\\dfrac{c}{a}$。符号に注意。",
  };
  need(s !== 0);
  const v = fr(s, p);
  return {
    q: `2次方程式 $${eq}$ の2つの解を $\\alpha,\\ \\beta$ とするとき、$\\dfrac{1}{\\alpha}+\\dfrac{1}{\\beta}$ の値を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`$\\alpha+\\beta=${s},\\ \\alpha\\beta=${p}$`, `$\\dfrac{1}{\\alpha}+\\dfrac{1}{\\beta}=\\dfrac{\\alpha+\\beta}{\\alpha\\beta}=${ftex(v)}$`],
    point: "通分して $\\alpha+\\beta$ と $\\alpha\\beta$ で表す。",
  };
});
add("x2-complex", "num", "Ⅱ", 1, "複素数の計算", (t, F) => {
  const a = t.ri(-4, 4), b = t.ri(1, 4), c = t.ri(-4, 4), d = t.ri(-4, 4);
  need(d !== 0);
  const re = a * c - b * d, im = a * d + b * c;
  const z = (x, y) => `${x}${y >= 0 ? "+" : "-"}${Math.abs(y) === 1 ? "" : Math.abs(y)}i`;
  return {
    q: `$(${z(a, b)})(${z(c, d)})$ を計算し、$a+bi$（$a,\\ b$ は実数）の形で表せ。`,
    form: `$${F.n(re)}+(${F.n(im)})i$`,
    steps: [`展開して $i^2=-1$ を使う`, `実部：$${a}\\times${pn(c)}-${b}\\times${pn(d)}=${re}$`, `虚部：$${a}\\times${pn(d)}+${b}\\times${pn(c)}=${im}$`],
    point: "$i^2=-1$ を忘れると実部の符号がずれる。",
  };
});
add("x2-amgm", "num", "Ⅱ", 3, "相加平均と相乗平均", (t, F) => {
  const r = t.ri(1, 6), k = r * r, a = t.pick([1, 2, 4]);
  // a x + k/x の最小値 = 2√(a k)
  need(Number.isInteger(Math.sqrt(a * k)));
  const m = 2 * Math.sqrt(a * k);
  return {
    q: `$x>0$ のとき、$${a === 1 ? "" : a}x+\\dfrac{${k}}{x}$ の最小値を求めよ。`,
    form: `$${F.n(m)}$`,
    steps: [`$x>0$ なので相加平均と相乗平均の関係が使える`, `$${a === 1 ? "" : a}x+\\dfrac{${k}}{x}\\ge2\\sqrt{${a === 1 ? "" : a}x\\cdot\\dfrac{${k}}{x}}=2\\sqrt{${a * k}}=${m}$`, `等号は $${a === 1 ? "" : a}x=\\dfrac{${k}}{x}$ のとき成り立つ`],
    point: "積が定数になる2つの正の数の和 → 相加・相乗。等号が成り立つか必ず確かめる。",
  };
});

/* ================= 図形（Ⅱ 図形と方程式） ================= */
add("x2-section", "fig", "Ⅱ", 1, "内分点の座標", (t, F) => {
  const m = t.ri(1, 3), n = t.ri(1, 3), x1 = t.ri(-5, 5), y1 = t.ri(-5, 5), x2 = t.ri(-5, 5), y2 = t.ri(-5, 5);
  const X = (n * x1 + m * x2) / (m + n), Y = (n * y1 + m * y2) / (m + n);
  need(Number.isInteger(X) && Number.isInteger(Y) && (x1 !== x2 || y1 !== y2));
  return {
    q: `2点 $\\mathrm{A}(${x1},\\ ${y1}),\\ \\mathrm{B}(${x2},\\ ${y2})$ を結ぶ線分 AB を $${m}:${n}$ に内分する点の座標を求めよ。`,
    form: `$(${F.n(X)},\\ ${F.n(Y)})$`,
    steps: [`$\\left(\\dfrac{n x_1+m x_2}{m+n},\\ \\dfrac{n y_1+m y_2}{m+n}\\right)$`, `$x=\\dfrac{${n}\\times(${x1})+${m}\\times(${x2})}{${m + n}}=${X}$、$y=${Y}$`],
    point: "内分は「遠いほうの比」を掛ける。A には $n$、B には $m$。",
  };
});
add("x2-line", "fig", "Ⅱ", 1, "2点を通る直線", (t, F) => {
  const x1 = t.ri(-4, 3), sl = t.pick([-3, -2, -1, 1, 2, 3]), dx = t.ri(1, 3), y1 = t.ri(-5, 5);
  const x2 = x1 + dx, y2 = y1 + sl * dx, b = y1 - sl * x1;
  return {
    q: `2点 $(${x1},\\ ${y1}),\\ (${x2},\\ ${y2})$ を通る直線の方程式を $y=mx+n$ の形で求めよ。`,
    form: `$y=${F.n(sl)}x+(${F.n(b)})$`,
    steps: [`傾き $=\\dfrac{${y2}-(${y1})}{${x2}-(${x1})}=${sl}$`, `$y-(${y1})=${sl}(x-(${x1}))$ より $y=${sl}x+(${b})$`],
    point: "傾きは「$y$ の増え方 ÷ $x$ の増え方」。",
  };
});
add("x2-dist", "fig", "Ⅱ", 2, "点と直線の距離", (t, F) => {
  const [a, b] = t.pick([[3, 4], [4, 3], [3, -4], [5, 12], [12, 5], [6, 8], [8, -6]]), L = Math.hypot(a, b);
  const x0 = t.ri(-4, 4), y0 = t.ri(-4, 4), c = t.ri(-10, 10);
  const num = Math.abs(a * x0 + b * y0 + c);
  need(num !== 0);
  const v = fr(num, L);
  return {
    q: `点 $(${x0},\\ ${y0})$ と直線 $${a}x${b >= 0 ? "+" : "-"}${Math.abs(b)}y${c >= 0 ? "+" : "-"}${Math.abs(c)}=0$ の距離を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`$d=\\dfrac{|ax_0+by_0+c|}{\\sqrt{a^2+b^2}}$`, `$=\\dfrac{|${a * x0 + b * y0 + c}|}{\\sqrt{${a * a + b * b}}}=\\dfrac{${num}}{${L}}$`],
    point: "分子の絶対値を忘れない。分母は $\\sqrt{a^2+b^2}$。",
  };
});
add("x2-circle", "fig", "Ⅱ", 2, "円の中心と半径", (t, F) => {
  const p = t.ri(-4, 4), q = t.ri(-4, 4), r = t.ri(1, 6), A = -2 * p, B = -2 * q, Cc = p * p + q * q - r * r;
  const sg = (v, s) => (v ? (v > 0 ? "+" : "-") + (Math.abs(v) === 1 ? "" : Math.abs(v)) + s : "");
  return {
    q: `円 $x^2+y^2${sg(A, "x")}${sg(B, "y")}${Cc ? (Cc > 0 ? "+" : "-") + Math.abs(Cc) : ""}=0$ の中心の座標と半径を求めよ。`,
    form: `中心 $(${F.n(p)},\\ ${F.n(q)})$、半径 $${F.n(r)}$`,
    steps: [`$x,\\ y$ それぞれ平方完成する`, `$(x${p > 0 ? "-" + p : p < 0 ? "+" + -p : ""})^2+(y${q > 0 ? "-" + q : q < 0 ? "+" + -q : ""})^2=${r * r}$`],
    point: "$(x-a)^2+(y-b)^2=r^2$ の形に直す。右辺は $r^2$ なので平方根をとる。",
  };
});

/* ================= 三角比・三角関数（Ⅱ） ================= */
add("x2-radian", "trig", "Ⅱ", 1, "弧度法", (t, F) => {
  const deg = t.pick([30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330]);
  const v = fr(deg, 180);
  return {
    q: `$${deg}^\\circ$ を弧度法で表せ。`,
    form: `$\\dfrac{${F.n(v[0])}}{${F.n(v[1])}}\\pi$`,
    steps: [`$180^\\circ=\\pi$ なので $${deg}^\\circ=\\dfrac{${deg}}{180}\\pi=\\dfrac{${v[0]}}{${v[1]}}\\pi$`],
    point: "$1^\\circ=\\dfrac{\\pi}{180}$。",
  };
});
add("x2-addition", "trig", "Ⅱ", 2, "加法定理", (t, F) => {
  const [name, plus] = t.pick([["\\sin75^\\circ", true], ["\\cos15^\\circ", true], ["\\sin15^\\circ", false], ["\\cos75^\\circ", false], ["\\sin105^\\circ", true]]);
  return {
    q: `$${name}$ の値を求めよ。`,
    form: `$\\dfrac{\\sqrt{${F.n(6)}}${plus ? "+" : "-"}\\sqrt{${F.n(2)}}}{${F.n(4)}}$`,
    steps: [`$45^\\circ$ と $30^\\circ$（または $60^\\circ$）の和・差に分ける`, plus ? `例：$\\sin(45^\\circ+30^\\circ)=\\sin45^\\circ\\cos30^\\circ+\\cos45^\\circ\\sin30^\\circ$` : `例：$\\sin(45^\\circ-30^\\circ)=\\sin45^\\circ\\cos30^\\circ-\\cos45^\\circ\\sin30^\\circ$`, `$=\\dfrac{\\sqrt2}{2}\\cdot\\dfrac{\\sqrt3}{2}${plus ? "+" : "-"}\\dfrac{\\sqrt2}{2}\\cdot\\dfrac12=\\dfrac{\\sqrt6${plus ? "+" : "-"}\\sqrt2}{4}$`],
    point: "$\\sin(\\alpha\\pm\\beta)=\\sin\\alpha\\cos\\beta\\pm\\cos\\alpha\\sin\\beta$、$\\cos(\\alpha\\pm\\beta)=\\cos\\alpha\\cos\\beta\\mp\\sin\\alpha\\sin\\beta$（符号が逆）。",
  };
});
add("x2-double", "trig", "Ⅱ", 2, "2倍角の公式", (t, F) => {
  const [a, b, c] = t.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17]]);
  const ask = t.pick(["sin", "cos"]);
  const v = ask === "sin" ? fr(2 * a * b, c * c) : fr(b * b - a * a, c * c);
  return {
    q: `$0^\\circ<\\theta<90^\\circ$ で $\\sin\\theta=\\dfrac{${a}}{${c}}$ のとき、$\\${ask}2\\theta$ の値を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`$\\cos\\theta=\\sqrt{1-\\sin^2\\theta}=\\dfrac{${b}}{${c}}$（$\\cos\\theta>0$）`, ask === "sin" ? `$\\sin2\\theta=2\\sin\\theta\\cos\\theta=2\\cdot\\dfrac{${a}}{${c}}\\cdot\\dfrac{${b}}{${c}}=${ftex(v)}$` : `$\\cos2\\theta=\\cos^2\\theta-\\sin^2\\theta=\\dfrac{${b * b}-${a * a}}{${c * c}}=${ftex(v)}$`],
    point: "$\\cos2\\theta$ は $1-2\\sin^2\\theta$ でも求められる。",
  };
});
add("x2-synth", "trig", "Ⅱ", 2, "三角関数の合成と最大値", (t, F) => {
  const [a, b] = t.pick([[3, 4], [4, 3], [5, 12], [12, 5], [6, 8], [8, 6], [1, 1]]);
  need(!(a === 1 && b === 1));
  const r = Math.hypot(a, b), k = t.ri(-3, 3);
  return {
    q: `$y=${a}\\sin\\theta+${b}\\cos\\theta${k ? (k > 0 ? "+" : "-") + Math.abs(k) : ""}$ の最大値を求めよ。`,
    form: `$${F.n(r + k)}$`,
    steps: [`$${a}\\sin\\theta+${b}\\cos\\theta=\\sqrt{${a}^2+${b}^2}\\sin(\\theta+\\alpha)=${r}\\sin(\\theta+\\alpha)$`, `$\\sin$ の最大は $1$ なので最大値は $${r}${k ? (k > 0 ? "+" : "-") + Math.abs(k) : ""}=${r + k}$`],
    point: "$a\\sin\\theta+b\\cos\\theta$ の最大は $\\sqrt{a^2+b^2}$、最小は $-\\sqrt{a^2+b^2}$。",
  };
});
add("x2-sincos", "trig", "Ⅱ", 3, "$\\sin\\theta+\\cos\\theta$ と $\\sin\\theta\\cos\\theta$", (t, F) => {
  const [n, d] = t.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]]);
  const v = fr(n * n - d * d, 2 * d * d);
  return {
    q: `$\\sin\\theta+\\cos\\theta=\\dfrac{${n}}{${d}}$ のとき、$\\sin\\theta\\cos\\theta$ の値を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`両辺を2乗：$1+2\\sin\\theta\\cos\\theta=\\dfrac{${n * n}}{${d * d}}$`, `$\\sin\\theta\\cos\\theta=\\dfrac{1}{2}\\left(\\dfrac{${n * n}}{${d * d}}-1\\right)=${ftex(v)}$`],
    point: "2乗すると $\\sin^2\\theta+\\cos^2\\theta=1$ が使える。",
  };
});

/* ================= 関数とグラフ（Ⅱ 指数・対数） ================= */
add("x2-exp", "func", "Ⅱ", 1, "指数の計算", (t, F) => {
  const [base, root, p] = t.pick([[8, 3, 2], [27, 3, 2], [16, 4, 3], [32, 5, 2], [9, 2, 3], [4, 2, 3], [64, 3, 2], [81, 4, 3]]);
  const neg = t.rand() < 0.35;
  const r = Math.round(base ** (1 / root)), val = r ** p;
  return {
    q: `$${base}^{${neg ? "-" : ""}\\frac{${p}}{${root}}}$ の値を求めよ。`,
    form: neg ? `$\\dfrac{${F.n(1)}}{${F.n(val)}}$` : `$${F.n(val)}$`,
    steps: [`$${base}=${r}^{${root}}$ なので $${base}^{\\frac{${p}}{${root}}}=${r}^{${p}}=${val}$`, neg ? `負の指数は逆数：$\\dfrac{1}{${val}}$` : ""].filter(Boolean),
    point: "$a^{\\frac{m}{n}}=\\left(\\sqrt[n]{a}\\right)^m$。先に $n$ 乗根をとると計算が小さくてすむ。",
  };
});
add("x2-log", "func", "Ⅱ", 1, "対数の計算", (t, F) => {
  const b = t.pick([2, 3]);
  const x = t.ri(1, 4), y = t.ri(1, 3), z = t.ri(0, 3);
  const A = b ** x, B = b ** y;
  // log_b(A·k) + log_b(B) - log_b(k·b^z)  の形にして、まとめる練習
  const k = t.pick([3, 5, 7].filter((v) => v !== b));
  const val = x + y - z;
  return {
    q: `$\\log_{${b}}${A * k}+\\log_{${b}}${B}-\\log_{${b}}${k * b ** z}$ の値を求めよ。`,
    form: `$${F.n(val)}$`,
    steps: [`和は積、差は商にまとめる：$\\log_{${b}}\\dfrac{${A * k}\\times${B}}{${k * b ** z}}=\\log_{${b}}${b ** val >= 1 ? b ** val : "\\frac{1}{" + b ** -val + "}"}$`, `$=${val}$`],
    point: "$\\log_a M+\\log_a N=\\log_a MN$、$\\log_a M-\\log_a N=\\log_a\\dfrac{M}{N}$。",
  };
});
add("x2-logbase", "func", "Ⅱ", 2, "底の変換", (t, F) => {
  const p = t.pick([2, 3, 5]), m = t.ri(2, 3), n = t.ri(1, 5);
  need(n % m !== 0);
  const v = fr(n, m);
  return {
    q: `$\\log_{${p ** m}}${p ** n}$ の値を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`底を $${p}$ にそろえる：$\\dfrac{\\log_{${p}}${p ** n}}{\\log_{${p}}${p ** m}}=\\dfrac{${n}}{${m}}$`],
    point: "$\\log_a b=\\dfrac{\\log_c b}{\\log_c a}$。同じ数の累乗にそろえる。",
  };
});
add("x2-expeq", "func", "Ⅱ", 3, "指数方程式（おきかえ）", (t, F) => {
  const b = t.pick([2, 3]), k = t.ri(1, 3), neg = t.ri(1, 6);
  // (b^x)^2 - (b^k - neg) b^x - b^k·neg = 0 → (t - b^k)(t + neg) = 0
  const B = b ** k, s = B - neg, P = B * neg;
  return {
    q: `方程式 $${b * b}^{x}${s ? (s > 0 ? "-" : "+") + (Math.abs(s) === 1 ? "" : Math.abs(s) + "\\cdot") + b + "^{x}" : ""}-${P}=0$ を解け。`,
    form: `$x=${F.n(k)}$`,
    steps: [`$${b}^x=X$ とおくと $X>0$ で $X^2${s ? (s > 0 ? "-" : "+") + Math.abs(s) + "X" : ""}-${P}=0$`, `$(X-${B})(X+${neg})=0$、$X>0$ より $X=${B}$`, `$${b}^x=${B}$ より $x=${k}$`],
    point: "おきかえたら $X>0$ の条件を忘れない（負の解は捨てる）。",
  };
});
add("x2-digits", "func", "Ⅱ", 3, "桁数（常用対数）", (t, F) => {
  const [b, lg] = t.pick([[2, 0.301], [3, 0.4771]]), n = t.ri(20, 60);
  const L = n * lg, d = Math.floor(L) + 1;
  need(L - Math.floor(L) > 0.02 && L - Math.floor(L) < 0.98);
  return {
    q: `$${b}^{${n}}$ は何桁の整数か。$\\log_{10}${b}=${lg}$ とする。`,
    form: `$${F.n(d)}$ 桁`,
    steps: [`$\\log_{10}${b}^{${n}}=${n}\\times${lg}=${(+L.toFixed(4))}$`, `$10^{${Math.floor(L)}}<${b}^{${n}}<10^{${Math.floor(L) + 1}}$ なので $${d}$ 桁`],
    point: "$10^{k}\\le N<10^{k+1}$ なら $N$ は $k+1$ 桁。",
  };
});

/* ================= 微分（Ⅱ） ================= */
const poly = (cs) => {
  // cs: [a3, a2, a1, a0]
  const deg = cs.length - 1;
  let s = "";
  cs.forEach((c, i) => {
    const p = deg - i;
    if (!c) return;
    const abs = Math.abs(c), sign = c < 0 ? "-" : s ? "+" : "";
    const coef = abs === 1 && p > 0 ? "" : abs;
    s += sign + coef + (p === 0 ? "" : p === 1 ? "x" : `x^${p}`);
  });
  return s || "0";
};
add("x2-deriv", "diff", "Ⅱ", 1, "微分係数", (t, F) => {
  const a = t.ri(1, 3), b = t.ri(-4, 4), c = t.ri(-5, 5), d = t.ri(-5, 5), k = t.ri(-2, 3);
  const v = 3 * a * k * k + 2 * b * k + c;
  return {
    q: `$f(x)=${poly([a, b, c, d])}$ のとき、$f'(${k})$ を求めよ。`,
    form: `$${F.n(v)}$`,
    steps: [`$f'(x)=${poly([3 * a, 2 * b, c])}$`, `$f'(${k})=${v}$`],
    point: "$(x^n)'=nx^{n-1}$。定数は微分すると0。",
  };
});
add("x2-tangent", "diff", "Ⅱ", 2, "接線の方程式", (t, F) => {
  const b = t.ri(-4, 4), c = t.ri(-4, 4), k = t.ri(-3, 3);
  const y0 = k * k + b * k + c, m = 2 * k + b, n = y0 - m * k;
  return {
    q: `曲線 $y=${poly([1, b, c])}$ 上の点 $(${k},\\ ${y0})$ における接線の方程式を求めよ。`,
    form: `$y=${F.n(m)}x+(${F.n(n)})$`,
    steps: [`$y'=${poly([2, b])}$、$x=${k}$ で傾き $${m}$`, `$y-${y0 < 0 ? "(" + y0 + ")" : y0}=${m}(x-${k < 0 ? "(" + k + ")" : k})$ より $y=${m}x+(${n})$`],
    point: "接線：$y-f(a)=f'(a)(x-a)$。",
  };
});
add("x2-extreme", "diff", "Ⅱ", 3, "極値", (t, F) => {
  const r1 = t.ri(-3, 1), r2 = r1 + 2 * t.ri(1, 2), d = t.ri(-5, 5);
  // f'(x)=3(x-r1)(x-r2) → f = x^3 - (3/2)(r1+r2)x^2 + 3r1r2 x + d
  const a2 = (-3 * (r1 + r2)) / 2, a1 = 3 * r1 * r2;
  need(Number.isInteger(a2));
  const f = (x) => x ** 3 + a2 * x * x + a1 * x + d;
  const ask = t.pick(["max", "min"]);
  const v = ask === "max" ? f(r1) : f(r2);
  return {
    q: `$f(x)=${poly([1, a2, a1, d])}$ の${ask === "max" ? "極大値" : "極小値"}を求めよ。`,
    form: `$${F.n(v)}$`,
    steps: [`$f'(x)=${poly([3, 2 * a2, a1])}=3(x${r1 > 0 ? "-" + r1 : r1 < 0 ? "+" + -r1 : ""})(x${r2 > 0 ? "-" + r2 : r2 < 0 ? "+" + -r2 : ""})$`, `増減表：$x=${r1}$ で極大、$x=${r2}$ で極小`, `${ask === "max" ? `$f(${r1})=${v}$` : `$f(${r2})=${v}$`}`],
    point: "$x^3$ の係数が正なら、左の解で極大・右の解で極小。",
  };
});

/* ================= 積分（Ⅱ） ================= */
// 原始関数の式：係数（分数）の配列 [x^3, x^2, x] → 「\dfrac{2}{3}x^3-x^2+4x」
const anti = (cs) => {
  let s = "";
  cs.forEach(([n, d], i) => {
    if (!n) return;
    const pw = ["x^3", "x^2", "x"][i], sign = n < 0 ? "-" : s ? "+" : "", an = Math.abs(n);
    s += sign + (d === 1 ? (an === 1 ? "" : an) : `\\dfrac{${an}}{${d}}`) + pw;
  });
  return s || "0";
};
add("x2-defint", "integ", "Ⅱ", 1, "定積分", (t, F) => {
  const p = t.ri(-2, 3), q = t.ri(-4, 4), r = t.ri(-4, 4), a = t.ri(-2, 1), b = a + t.ri(1, 3);
  need(p !== 0);
  // ∫ = p(b^3-a^3)/3 + q(b^2-a^2)/2 + r(b-a) → 分母6
  const num = 2 * p * (b ** 3 - a ** 3) + 3 * q * (b * b - a * a) + 6 * r * (b - a);
  const v = fr(num, 6);
  return {
    q: `$\\displaystyle\\int_{${a}}^{${b}}(${poly([p, q, r])})\\,dx$ を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`$\\left[${anti([fr(p, 3), fr(q, 2), [r, 1]])}\\right]_{${a}}^{${b}}$ を計算する（上端の値 − 下端の値）`, `$=${ftex(v)}$`],
    point: "$\\displaystyle\\int x^n dx=\\dfrac{x^{n+1}}{n+1}+C$。上端の値 − 下端の値。",
  };
});
add("x2-area1", "integ", "Ⅱ", 2, "放物線と $x$ 軸で囲まれた面積", (t, F) => {
  const al = t.ri(-3, 1), be = al + t.ri(1, 4);
  const v = fr((be - al) ** 3, 6);
  return {
    q: `放物線 $y=${poly([1, -(al + be), al * be])}$ と $x$ 軸で囲まれた部分の面積を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`$x$ 軸との交点は $x=${al},\\ ${be}$`, `この区間で $y\\le0$ なので $S=-\\displaystyle\\int_{${al}}^{${be}}(x-${al < 0 ? "(" + al + ")" : al})(x-${be})dx$`, `$=\\dfrac{(${be}-(${al}))^3}{6}=${ftex(v)}$`],
    point: "$\\displaystyle\\int_\\alpha^\\beta(x-\\alpha)(x-\\beta)dx=-\\dfrac{(\\beta-\\alpha)^3}{6}$（6分の1公式）。",
  };
});
add("x2-area2", "integ", "Ⅱ", 3, "放物線と直線で囲まれた面積", (t, F) => {
  const al = t.ri(-3, 1), be = al + t.ri(1, 4), m = al + be, n = -al * be;
  const v = fr((be - al) ** 3, 6);
  return {
    q: `放物線 $y=x^2$ と直線 $y=${poly([m, n])}$ で囲まれた部分の面積を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`$x^2=${poly([m, n])}$ を解くと $x=${al},\\ ${be}$`, `$S=\\displaystyle\\int_{${al}}^{${be}}\\{(${poly([m, n])})-x^2\\}dx=\\dfrac{(${be}-(${al}))^3}{6}=${ftex(v)}$`],
    point: "上の式 − 下の式 を積分。$x^2$ の係数が1なら6分の1公式がそのまま使える。",
  };
});

/* ================= 数列と極限（B 数列） ================= */
add("x2-arith", "seq", "B", 1, "等差数列", (t, F) => {
  const a = t.ri(-5, 10), d = t.pick([-3, -2, 2, 3, 4, 5]), n = t.ri(8, 20), ask = t.pick(["an", "sn"]);
  const an = a + (n - 1) * d, sn = (n * (2 * a + (n - 1) * d)) / 2;
  return {
    q: `初項 $${a}$、公差 $${d}$ の等差数列で、${ask === "an" ? `第 $${n}$ 項` : `初項から第 $${n}$ 項までの和`}を求めよ。`,
    form: `$${F.n(ask === "an" ? an : sn)}$`,
    steps: ask === "an" ? [`$a_n=a+(n-1)d=${a}+${n - 1}\\times(${d})=${an}$`] : [`$S_n=\\dfrac{n\\{2a+(n-1)d\\}}{2}=\\dfrac{${n}\\{${2 * a}+${n - 1}\\times(${d})\\}}{2}=${sn}$`],
    point: "和は「（初項＋末項）× 項数 ÷ 2」でもよい。",
  };
});
add("x2-geom", "seq", "B", 2, "等比数列の和", (t, F) => {
  const a = t.ri(1, 4), r = t.pick([2, 3, -2]), n = t.ri(4, 7);
  const s = (a * (r ** n - 1)) / (r - 1);
  return {
    q: `初項 $${a}$、公比 $${r}$ の等比数列の、初項から第 $${n}$ 項までの和を求めよ。`,
    form: `$${F.n(s)}$`,
    steps: [`$S_n=\\dfrac{a(r^n-1)}{r-1}=\\dfrac{${a}\\{(${r})^{${n}}-1\\}}{${r}-1}=${s}$`],
    point: "公比が1のときは使えない（$S_n=na$）。",
  };
});
add("x2-sigma", "seq", "B", 2, "Σの計算", (t, F) => {
  const n = t.ri(5, 12), a = t.ri(1, 3), b = t.ri(-3, 4), ask = t.pick(["sq", "lin"]);
  const sq = (n * (n + 1) * (2 * n + 1)) / 6, lin = (a * n * (n + 1)) / 2 + b * n;
  return ask === "sq" ? {
    q: `$\\displaystyle\\sum_{k=1}^{${n}}k^2$ を求めよ。`,
    form: `$${F.n(sq)}$`,
    steps: [`$\\displaystyle\\sum_{k=1}^{n}k^2=\\dfrac{n(n+1)(2n+1)}{6}=\\dfrac{${n}\\cdot${n + 1}\\cdot${2 * n + 1}}{6}=${sq}$`],
    point: "$\\sum k=\\dfrac{n(n+1)}{2}$、$\\sum k^2=\\dfrac{n(n+1)(2n+1)}{6}$、$\\sum k^3=\\left\\{\\dfrac{n(n+1)}{2}\\right\\}^2$。",
  } : {
    q: `$\\displaystyle\\sum_{k=1}^{${n}}(${poly([a, b])})$ を求めよ。`.replace(/x/g, "k"),
    form: `$${F.n(lin)}$`,
    steps: [`$${a === 1 ? "" : a}\\displaystyle\\sum k${b ? (b > 0 ? "+" : "-") + Math.abs(b) + "\\cdot" + n : ""}=${a === 1 ? "" : a + "\\cdot"}\\dfrac{${n}\\cdot${n + 1}}{2}${b ? (b > 0 ? "+" : "-") + Math.abs(b * n) : ""}=${lin}$`],
    point: "定数の和は「定数 × 個数」：$\\displaystyle\\sum_{k=1}^{n}c=cn$。",
  };
});
add("x2-recur", "seq", "B", 3, "漸化式 $a_{n+1}=pa_n+q$", (t, F) => {
  const p = t.pick([2, 3]), q = t.ri(1, 4) * (p - 1), a1 = t.ri(1, 5);
  // 特性方程式 α = pα + q → α = -q/(p-1)
  const al = -q / (p - 1), c0 = a1 - al;
  return {
    q: `$a_1=${a1},\\ a_{n+1}=${p}a_n+${q}$ で定まる数列 $\\{a_n\\}$ の一般項を求めよ。`,
    form: `$a_n=${F.n(c0)}\\cdot${F.n(p)}^{n-1}-${F.n(-al)}$`,
    steps: [`$\\alpha=${p}\\alpha+${q}$ より $\\alpha=${al}$`, `$a_{n+1}+${-al}=${p}(a_n+${-al})$ なので $\\{a_n+${-al}\\}$ は初項 $${c0}$、公比 $${p}$ の等比数列`, `$a_n=${c0}\\cdot${p}^{n-1}-${-al}$`],
    point: "$\\alpha=p\\alpha+q$ の解 $\\alpha$ を使って $a_{n+1}-\\alpha=p(a_n-\\alpha)$ と変形する。",
  };
});

/* ================= 場合の数・確率・統計（B 統計的な推測） ================= */
add("x2-binomdist", "prob", "B", 2, "二項分布の期待値と分散", (t, F) => {
  const [pn, pd] = t.pick([[1, 2], [1, 3], [2, 3], [1, 4], [1, 5]]), k = t.ri(1, 6), n = pd * pd * k;
  const E = (n * pn) / pd, V = (n * pn * (pd - pn)) / (pd * pd);
  return {
    q: `確率変数 $X$ が二項分布 $B\\left(${n},\\ \\dfrac{${pn}}{${pd}}\\right)$ に従うとき、$X$ の期待値と分散を求めよ。`,
    form: `$E(X)=${F.n(E)}$、$V(X)=${F.n(V)}$`,
    steps: [`$E(X)=np=${n}\\times\\dfrac{${pn}}{${pd}}=${E}$`, `$V(X)=np(1-p)=${E}\\times\\dfrac{${pd - pn}}{${pd}}=${V}$`],
    point: "$E=np$、$V=np(1-p)$、標準偏差は $\\sqrt{np(1-p)}$。",
  };
});
add("x2-normal", "prob", "B", 3, "正規分布（標準化）", (t, F) => {
  const m = t.pick([50, 60, 100, 170]), s = t.pick([5, 10, 20]), k = t.pick([1, 2]), dir = t.pick(["ge", "le"]);
  const tail = k === 1 ? "1587" : "0228";
  const x = dir === "ge" ? m + k * s : m - k * s;
  return {
    q: `確率変数 $X$ が正規分布 $N(${m},\\ ${s}^2)$ に従うとき、$P(X${dir === "ge" ? "\\ge" : "\\le"}${x})$ を小数第4位まで求めよ。ただし、標準正規分布で $P(0\\le Z\\le1)=0.3413,\\ P(0\\le Z\\le2)=0.4772$ とする。`,
    form: `$0.${[...tail].map((c) => F.box(c)).join("")}$`,
    steps: [`$Z=\\dfrac{X-${m}}{${s}}$ と標準化すると、$X=${x}$ は $Z=${dir === "ge" ? k : -k}$`, `$P(Z${dir === "ge" ? "\\ge" + k : "\\le-" + k})=0.5-${k === 1 ? "0.3413" : "0.4772"}=0.${tail}$`],
    point: "標準化 $Z=\\dfrac{X-m}{\\sigma}$。正規分布は平均について左右対称。",
  };
});

/* ================= ベクトル（C） ================= */
add("x2-dot", "vec", "C", 1, "内積と大きさ", (t, F) => {
  const a1 = t.ri(-4, 4), a2 = t.ri(-4, 4), b1 = t.ri(-4, 4), b2 = t.ri(-4, 4), ask = t.pick(["dot", "len"]);
  need((a1 || a2) && (b1 || b2));
  if (ask === "dot") return {
    q: `$\\vec{a}=(${a1},\\ ${a2}),\\ \\vec{b}=(${b1},\\ ${b2})$ のとき、内積 $\\vec{a}\\cdot\\vec{b}$ を求めよ。`,
    form: `$${F.n(a1 * b1 + a2 * b2)}$`,
    steps: [`$\\vec{a}\\cdot\\vec{b}=a_1b_1+a_2b_2=${a1 * b1}+(${a2 * b2})=${a1 * b1 + a2 * b2}$`],
    point: "内積は数（ベクトルではない）。",
  };
  const s1 = a1 + b1, s2 = a2 + b2, L2 = s1 * s1 + s2 * s2;
  need(Number.isInteger(Math.sqrt(L2)) && L2 > 0);
  return {
    q: `$\\vec{a}=(${a1},\\ ${a2}),\\ \\vec{b}=(${b1},\\ ${b2})$ のとき、$|\\vec{a}+\\vec{b}|$ を求めよ。`,
    form: `$${F.n(Math.sqrt(L2))}$`,
    steps: [`$\\vec{a}+\\vec{b}=(${s1},\\ ${s2})$`, `$|\\vec{a}+\\vec{b}|=\\sqrt{${s1 < 0 ? "(" + s1 + ")" : s1}^2+${s2 < 0 ? "(" + s2 + ")" : s2}^2}=${Math.sqrt(L2)}$`],
    point: "成分ごとに足してから大きさを求める。",
  };
});
add("x2-angle", "vec", "C", 2, "内積となす角", (t, F) => {
  const p = t.ri(1, 4), q = t.ri(1, 4), [cosN, th] = t.pick([[1, 60], [-1, 120], [0, 90]]);
  const dot = (p * q * cosN) / 2;
  need(Number.isInteger(dot * 2));
  const dtex = Number.isInteger(dot) ? `${dot}` : `${dot < 0 ? "-" : ""}\\dfrac{${Math.abs(dot * 2)}}{2}`;
  return {
    q: `$|\\vec{a}|=${p},\\ |\\vec{b}|=${q},\\ \\vec{a}\\cdot\\vec{b}=${dtex}$ のとき、$\\vec{a}$ と $\\vec{b}$ のなす角 $\\theta$（$0^\\circ\\le\\theta\\le180^\\circ$）を求めよ。`,
    form: `$\\theta=${F.n(th)}^\\circ$`,
    steps: [`$\\cos\\theta=\\dfrac{\\vec{a}\\cdot\\vec{b}}{|\\vec{a}||\\vec{b}|}=\\dfrac{${dtex}}{${p * q}}=${cosN === 0 ? "0" : cosN > 0 ? "\\dfrac12" : "-\\dfrac12"}$`, `$\\theta=${th}^\\circ$`],
    point: "内積が負なら鈍角、0なら垂直。",
  };
});
add("x2-perp", "vec", "C", 2, "垂直・平行の条件", (t, F) => {
  const a1 = t.ri(-4, 4), b1 = t.ri(-4, 4), b2 = t.pick([-3, -2, -1, 1, 2, 3]), kind = t.pick(["perp", "para"]);
  if (kind === "perp") {
    const k = (-a1 * b1) / b2;
    need(Number.isInteger(k) && a1 !== 0);
    return {
      q: `$\\vec{a}=(${a1},\\ k),\\ \\vec{b}=(${b1},\\ ${b2})$ が垂直になるような $k$ の値を求めよ。`,
      form: `$k=${F.n(k)}$`,
      steps: [`垂直 ⇔ 内積が0：$${a1}\\times${b1 < 0 ? "(" + b1 + ")" : b1}+k\\times${b2 < 0 ? "(" + b2 + ")" : b2}=0$`, `$k=${k}$`],
      point: "垂直 ⇔ $\\vec{a}\\cdot\\vec{b}=0$（どちらも $\\vec{0}$ でないとき）。",
    };
  }
  const k = (a1 * b2) / b1;
  need(b1 !== 0 && Number.isInteger(k) && a1 !== 0);
  return {
    q: `$\\vec{a}=(${a1},\\ k),\\ \\vec{b}=(${b1},\\ ${b2})$ が平行になるような $k$ の値を求めよ。`,
    form: `$k=${F.n(k)}$`,
    steps: [`平行 ⇔ $a_1b_2-a_2b_1=0$：$${a1}\\times${b2 < 0 ? "(" + b2 + ")" : b2}-k\\times${b1 < 0 ? "(" + b1 + ")" : b1}=0$`, `$k=${k}$`],
    point: "平行 ⇔ $\\vec{a}=t\\vec{b}$。成分の比が等しい。",
  };
});
add("x2-divvec", "vec", "C", 2, "内分点の位置ベクトル", (t, F) => {
  const m = t.ri(1, 4), n = t.ri(1, 4);
  need(m !== n);
  const A = fr(n, m + n), B = fr(m, m + n);
  return {
    q: `$\\triangle\\mathrm{OAB}$ で、辺 AB を $${m}:${n}$ に内分する点を P とする。$\\overrightarrow{\\mathrm{OA}}=\\vec{a},\\ \\overrightarrow{\\mathrm{OB}}=\\vec{b}$ として $\\overrightarrow{\\mathrm{OP}}$ を表せ。`,
    form: `$\\overrightarrow{\\mathrm{OP}}=\\dfrac{${F.n(A[0])}}{${F.n(A[1])}}\\vec{a}+\\dfrac{${F.n(B[0])}}{${F.n(B[1])}}\\vec{b}$`,
    steps: [`$\\overrightarrow{\\mathrm{OP}}=\\dfrac{n\\vec{a}+m\\vec{b}}{m+n}=\\dfrac{${n}\\vec{a}+${m}\\vec{b}}{${m + n}}$`, "約分して答えの形にする"],
    point: "A に近い点ほど $\\vec{a}$ の係数が大きい（遠いほうの比を掛ける）。",
  };
});
add("x2-space", "vec", "C", 2, "空間ベクトルの大きさと内積", (t, F) => {
  const v = [[1, 2, 2], [2, 3, 6], [1, 4, 8], [2, 6, 9], [4, 4, 7]];
  const [x, y, z] = t.pick(v).map((c) => (t.rand() < 0.3 ? -c : c)), b = [t.ri(-3, 3), t.ri(-3, 3), t.ri(-3, 3)];
  const ask = t.pick(["len", "dot"]);
  if (ask === "len") return {
    q: `$\\vec{a}=(${x},\\ ${y},\\ ${z})$ の大きさを求めよ。`,
    form: `$${F.n(Math.hypot(x, y, z))}$`,
    steps: [`$|\\vec{a}|=\\sqrt{${[x, y, z].map((c) => (c < 0 ? "(" + c + ")" : c) + "^2").join("+")}}=\\sqrt{${x * x + y * y + z * z}}=${Math.hypot(x, y, z)}$`],
    point: "空間でも成分の2乗の和の平方根。",
  };
  const d = x * b[0] + y * b[1] + z * b[2];
  return {
    q: `$\\vec{a}=(${x},\\ ${y},\\ ${z}),\\ \\vec{b}=(${b.join(",\\ ")})$ のとき、$\\vec{a}\\cdot\\vec{b}$ を求めよ。`,
    form: `$${F.n(d)}$`,
    steps: [`$\\vec{a}\\cdot\\vec{b}=${x * b[0]}+(${y * b[1]})+(${z * b[2]})=${d}$`],
    point: "成分どうしを掛けて3つ足す。",
  };
});

/* ================= 数学Ⅲ：数列と極限 ================= */
const sgn = (v, s = "") => (v ? (v > 0 ? "+" : "-") + (Math.abs(v) === 1 && s ? "" : Math.abs(v)) + s : "");
add("x3-limrat", "seq", "Ⅲ", 1, "数列の極限（分数式）", (t, F) => {
  const a = t.ri(1, 6), b = t.ri(-5, 5), c = t.ri(1, 6), d = t.ri(-5, 5);
  const v = fr(a, c);
  return {
    q: `$\\displaystyle\\lim_{n\\to\\infty}\\dfrac{${a === 1 ? "" : a}n^2${sgn(b, "n")}}{${c === 1 ? "" : c}n^2${sgn(d)}}$ を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: ["分母・分子を最も高い次数 $n^2$ で割る", `$\\dfrac{${a}${b ? sgn(b) + "\\cdot\\frac1n" : ""}}{${c}${d ? sgn(d) + "\\cdot\\frac{1}{n^2}" : ""}}\\to\\dfrac{${a}}{${c}}=${ftex(v)}$`],
    point: "分母の最高次で割ると、残りは 0 に近づく。",
  };
});
add("x3-limsqrt", "seq", "Ⅲ", 2, "根号を含む極限", (t, F) => {
  const a = t.pick([1, 2, 3, 4, 5, 6, -2, -4]);
  const v = fr(a, 2);
  return {
    q: `$\\displaystyle\\lim_{n\\to\\infty}\\left(\\sqrt{n^2${sgn(a, "n")}}-n\\right)$ を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: ["分子を有理化：$\\dfrac{(n^2" + sgn(a, "n") + ")-n^2}{\\sqrt{n^2" + sgn(a, "n") + "}+n}=\\dfrac{" + a + "n}{\\sqrt{n^2" + sgn(a, "n") + "}+n}$", `$n$ で割ると $\\dfrac{${a}}{\\sqrt{1${sgn(a)}/n}+1}\\to\\dfrac{${a}}{2}$`],
    point: "$\\infty-\\infty$ の形は有理化して分数にする。",
  };
});
add("x3-limgeo", "seq", "Ⅲ", 2, "$r^n$ を含む極限", (t, F) => {
  const [r, s] = t.pick([[3, 2], [4, 3], [5, 2], [3, 1], [5, 4]]), a = t.ri(1, 3);
  return {
    q: `$\\displaystyle\\lim_{n\\to\\infty}\\dfrac{${a === 1 ? "" : a + "\\cdot"}${r}^{n+1}+${s}^n}{${r}^n-${s}^n}$ を求めよ。`,
    form: `$${F.n(a * r)}$`,
    steps: [`分母・分子を $${r}^n$ で割る：$\\dfrac{${a * r}+\\left(\\frac{${s}}{${r}}\\right)^n}{1-\\left(\\frac{${s}}{${r}}\\right)^n}$`, `$\\left|\\dfrac{${s}}{${r}}\\right|<1$ なので $\\to${a * r}$`],
    point: "一番大きい底の累乗で割る。$|r|<1$ なら $r^n\\to0$。",
  };
});
add("x3-series", "seq", "Ⅲ", 2, "無限等比級数", (t, F) => {
  const a = t.ri(1, 6), [rn, rd] = t.pick([[1, 2], [1, 3], [2, 3], [-1, 2], [-1, 3], [1, 4], [3, 4]]);
  const v = fr(a * rd, rd - rn);
  return {
    q: `無限等比級数 $${a}${rn > 0 ? "+" : "-"}${a}\\cdot\\dfrac{${Math.abs(rn)}}{${rd}}+${a}\\cdot\\left(${ftex(fr(rn, rd))}\\right)^2+\\cdots$ の和を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`初項 $${a}$、公比 $${ftex(fr(rn, rd))}$（$|r|<1$ なので収束）`, `和 $=\\dfrac{a}{1-r}=\\dfrac{${a}}{1-(${ftex(fr(rn, rd))})}=${ftex(v)}$`],
    point: "収束するのは $|r|<1$ のときだけ。",
  };
});
add("x3-limsin", "seq", "Ⅲ", 1, "$\\dfrac{\\sin x}{x}$ の極限", (t, F) => {
  const a = t.ri(1, 6), b = t.ri(1, 6);
  need(a !== b);
  const v = fr(a, b);
  return {
    q: `$\\displaystyle\\lim_{x\\to0}\\dfrac{\\sin ${a === 1 ? "" : a}x}{${b === 1 ? "" : b}x}$ を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`$\\dfrac{\\sin${a}x}{${b}x}=\\dfrac{${a}}{${b}}\\cdot\\dfrac{\\sin${a}x}{${a}x}$`, `$\\dfrac{\\sin${a}x}{${a}x}\\to1$ なので $${ftex(v)}$`],
    point: "$\\displaystyle\\lim_{\\theta\\to0}\\dfrac{\\sin\\theta}{\\theta}=1$。角と分母をそろえる。",
  };
});
add("x3-lime", "seq", "Ⅲ", 3, "$e$ の定義と極限", (t, F) => {
  const a = t.pick([2, 3, 4, -1, -2]);
  return {
    q: `$\\displaystyle\\lim_{n\\to\\infty}\\left(1${a > 0 ? "+" : "-"}\\dfrac{${Math.abs(a)}}{n}\\right)^n$ を求めよ。`,
    form: `$e^{${F.n(a)}}$`,
    steps: [`$\\left(1+\\dfrac{${a}}{n}\\right)^n=\\left\\{\\left(1+\\dfrac{${a}}{n}\\right)^{\\frac{n}{${a}}}\\right\\}^{${a}}$`, `$\\displaystyle\\lim_{h\\to0}(1+h)^{\\frac1h}=e$ より $e^{${a}}$`],
    point: "$\\displaystyle\\lim_{n\\to\\infty}\\left(1+\\dfrac{a}{n}\\right)^n=e^a$。",
  };
});

/* ================= 数学Ⅲ：関数 ================= */
add("x3-asym", "func", "Ⅲ", 1, "分数関数の漸近線", (t, F) => {
  const a = t.ri(-3, 4), b = t.ri(-6, 6), c = t.ri(-4, 4);
  need(a * c !== b && a !== 0);
  return {
    q: `関数 $y=\\dfrac{${a === 1 ? "" : a === -1 ? "-" : a}x${sgn(b)}}{x${sgn(c)}}$ のグラフの漸近線を求めよ。`,
    form: `$x=${F.n(-c)}$、$y=${F.n(a)}$`,
    steps: [`$y=${a}+\\dfrac{${b - a * c}}{x${sgn(c)}}$ と変形する`, `漸近線は $x=${-c}$ と $y=${a}$`],
    point: "$y=\\dfrac{k}{x-p}+q$ の形にすると、漸近線は $x=p,\\ y=q$。",
  };
});
add("x3-compose", "func", "Ⅲ", 1, "合成関数", (t, F) => {
  const a = t.ri(-3, 3), b = t.ri(-4, 4), c = t.ri(-5, 5), k = t.ri(-3, 3);
  need(a !== 0);
  const inner = a * k + b, v = inner * inner + c;
  return {
    q: `$f(x)=${a === 1 ? "" : a === -1 ? "-" : a}x${sgn(b)},\\ g(x)=x^2${sgn(c)}$ のとき、$(g\\circ f)(${k})$ を求めよ。`,
    form: `$${F.n(v)}$`,
    steps: [`$(g\\circ f)(${k})=g(f(${k}))$`, `$f(${k})=${inner}$、$g(${inner})=${v}$`],
    point: "$g\\circ f$ は「先に $f$、あとで $g$」。",
  };
});
add("x3-inverse", "func", "Ⅲ", 2, "逆関数", (t, F) => {
  const a = t.pick([2, 3, -2, 4]), b = t.ri(-6, 6);
  const A = fr(1, a), B = fr(-b, a);
  return {
    q: `関数 $y=${a}x${sgn(b)}$ の逆関数を $y=px+q$ の形で求めよ。`,
    form: `$y=${F.f(A)}x+\\left(${F.f(B)}\\right)$`,
    steps: [`$x$ について解く：$x=\\dfrac{y${sgn(-b)}}{${a}}$`, `$x$ と $y$ を入れかえて $y=${ftex(A)}x+(${ftex(B)})$`],
    point: "逆関数のグラフは、もとのグラフと $y=x$ について対称。",
  };
});

/* ================= 数学Ⅲ：微分 ================= */
add("x3-dchain", "diff", "Ⅲ", 1, "合成関数の微分", (t, F) => {
  const a = t.ri(1, 3), b = t.ri(-3, 3), n = t.ri(2, 4), k = t.ri(-1, 2);
  const v = n * a * (a * k + b) ** (n - 1);
  return {
    q: `$f(x)=(${a === 1 ? "" : a}x${sgn(b)})^{${n}}$ のとき、$f'(${k})$ を求めよ。`,
    form: `$${F.n(v)}$`,
    steps: [`$f'(x)=${n}(${a}x${sgn(b)})^{${n - 1}}\\cdot${a}$`, `$f'(${k})=${n * a}\\times(${a * k + b})^{${n - 1}}=${v}$`],
    point: "中身の微分を掛け忘れない：$\\{g(x)^n\\}'=n\\,g(x)^{n-1}g'(x)$。",
  };
});
add("x3-dquot", "diff", "Ⅲ", 2, "商の微分", (t, F) => {
  const a = t.ri(1, 4), b = t.ri(-5, 5), c = t.ri(-3, 3), k = t.ri(-2, 3);
  need(a * c !== b && k + c !== 0);
  const v = fr(a * c - b, (k + c) ** 2);
  return {
    q: `$f(x)=\\dfrac{${a === 1 ? "" : a}x${sgn(b)}}{x${sgn(c)}}$ のとき、$f'(${k})$ を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`$f'(x)=\\dfrac{${a}(x${sgn(c)})-(${a}x${sgn(b)})\\cdot1}{(x${sgn(c)})^2}=\\dfrac{${a * c - b}}{(x${sgn(c)})^2}$`, `$f'(${k})=\\dfrac{${a * c - b}}{${(k + c) ** 2}}$`],
    point: "$\\left(\\dfrac{u}{v}\\right)'=\\dfrac{u'v-uv'}{v^2}$（分子は「上の微分×下 − 上×下の微分」）。",
  };
});
add("x3-dlog", "diff", "Ⅲ", 2, "積の微分（対数）", (t, F) => {
  const n = t.ri(2, 4);
  return {
    q: `$f(x)=x^{${n}}\\log x$ のとき、$f'(e)$ を求めよ。`,
    form: `$${F.n(n + 1)}e^{${F.n(n - 1)}}$`,
    steps: [`$f'(x)=${n}x^{${n - 1}}\\log x+x^{${n}}\\cdot\\dfrac1x=${n}x^{${n - 1}}\\log x+x^{${n - 1}}$`, `$\\log e=1$ より $f'(e)=${n}e^{${n - 1}}+e^{${n - 1}}=${n + 1}e^{${n - 1}}$`],
    point: "$(uv)'=u'v+uv'$、$(\\log x)'=\\dfrac1x$。",
  };
});
add("x3-tanexp", "diff", "Ⅲ", 2, "指数関数の接線", (t, F) => {
  const a = t.pick([1, 2, 3, -1, -2]), m = t.ri(-2, 2), b = -a * m;
  return {
    q: `曲線 $y=e^{${a === 1 ? "" : a === -1 ? "-" : a}x${sgn(b)}}$ 上の点 $(${m},\\ 1)$ における接線の方程式を求めよ。`,
    form: `$y=${F.n(a)}x+(${F.n(1 - a * m)})$`,
    steps: [`$y'=${a}e^{${a}x${sgn(b)}}$、$x=${m}$ で傾き $${a}$`, `$y-1=${a}(x-${m < 0 ? "(" + m + ")" : m})$ より $y=${a}x+(${1 - a * m})$`],
    point: "$(e^{ax+b})'=ae^{ax+b}$。",
  };
});
add("x3-maxexp", "diff", "Ⅲ", 3, "$xe^{-x}$ 型の最大値", (t, F) => {
  const a = t.ri(1, 6);
  return {
    q: `$x\\ge0$ で、関数 $f(x)=xe^{-\\frac{x}{${a}}}$ の最大値を求めよ。`.replace("\\frac{x}{1}", "x"),
    form: `$\\dfrac{${F.n(a)}}{e}$`,
    steps: [`$f'(x)=e^{-\\frac{x}{${a}}}\\left(1-\\dfrac{x}{${a}}\\right)$`, `$x=${a}$ の前後で $+\\to-$ なので、そこで最大`, `$f(${a})=${a}e^{-1}=\\dfrac{${a}}{e}$`],
    point: "$e^{(\\cdots)}>0$ なので、$f'(x)$ の符号は残りの部分だけで決まる。",
  };
});
add("x3-maxlog", "diff", "Ⅲ", 3, "$\\dfrac{\\log x}{x^n}$ の最大値", (t, F) => {
  const n = t.ri(1, 4);
  return {
    q: `$x>0$ で、関数 $f(x)=\\dfrac{\\log x}{x${n === 1 ? "" : "^{" + n + "}"}}$ の最大値を求めよ。`,
    form: `$\\dfrac{${F.n(1)}}{${F.n(n)}e}$`,
    steps: [`$f'(x)=\\dfrac{1-${n === 1 ? "" : n}\\log x}{x^{${n + 1}}}$`, `$\\log x=${ftex([1, n])}$、つまり $x=e^{\\frac{1}{${n}}}$ で最大`, n === 1 ? `$f=\\dfrac{1}{e}$` : `$f=\\dfrac{1/${n}}{e}=\\dfrac{1}{${n}e}$`],
    point: "$\\log x$ の値から $x$ を決めるより、$\\log x$ のまま代入すると楽。",
  };
});

/* ================= 数学Ⅲ：積分 ================= */
add("x3-isin", "integ", "Ⅲ", 1, "三角関数の定積分", (t, F) => {
  const a = t.ri(1, 6);
  const v = fr(2, a);
  return {
    q: `$\\displaystyle\\int_0^{\\frac{\\pi}{${a}}}\\sin ${a === 1 ? "" : a}x\\,dx$ を求めよ。`.replace("\\frac{\\pi}{1}", "\\pi"),
    form: `$${F.f(v)}$`,
    steps: [`$\\left[-\\dfrac{1}{${a}}\\cos${a}x\\right]_0^{\\frac{\\pi}{${a}}}=-\\dfrac{1}{${a}}(\\cos\\pi-\\cos0)=${ftex(v)}$`],
    point: "$\\displaystyle\\int\\sin ax\\,dx=-\\dfrac1a\\cos ax+C$。",
  };
});
add("x3-iparts", "integ", "Ⅲ", 3, "部分積分", (t, F) => {
  const k = t.ri(2, 4);
  return {
    q: `$\\displaystyle\\int_0^{${k}}xe^x\\,dx$ を求めよ。`,
    form: `$${F.n(k - 1)}e^{${F.n(k)}}+${F.n(1)}$`,
    steps: [`部分積分：$\\displaystyle\\int xe^xdx=xe^x-\\int e^xdx=(x-1)e^x+C$`, `$\\left[(x-1)e^x\\right]_0^{${k}}=${k - 1}e^{${k}}-(-1)=${k - 1}e^{${k}}+1$`],
    point: "$\\displaystyle\\int f\\,g'dx=fg-\\int f'g\\,dx$。微分して簡単になるほう（$x$）を $f$ にする。",
  };
});
add("x3-isub", "integ", "Ⅲ", 3, "置換積分", (t, F) => {
  const n = t.ri(1, 4);
  const v = fr(2 ** (n + 1) - 1, 2 * (n + 1));
  return {
    q: `$\\displaystyle\\int_0^1x(x^2+1)^{${n}}\\,dx$ を求めよ。`.replace("^{1}", ""),
    form: `$${F.f(v)}$`,
    steps: [`$u=x^2+1$ とおくと $du=2x\\,dx$、$x:0\\to1$ で $u:1\\to2$`, `$\\dfrac12\\displaystyle\\int_1^2u^{${n}}du=\\dfrac12\\left[\\dfrac{u^{${n + 1}}}{${n + 1}}\\right]_1^2=\\dfrac{${2 ** (n + 1)}-1}{${2 * (n + 1)}}$`],
    point: "置換したら積分区間も変える。",
  };
});
add("x3-volume", "integ", "Ⅲ", 2, "回転体の体積", (t, F) => {
  const kind = t.pick(["sqrt", "sq"]), a = t.ri(1, 3);
  if (kind === "sqrt") {
    const v = fr(a * a, 2);
    return {
      q: `曲線 $y=\\sqrt{x}$ と $x$ 軸、直線 $x=${a}$ で囲まれた部分を $x$ 軸のまわりに1回転してできる立体の体積を求めよ。`,
      form: `$${F.f(v)}\\pi$`,
      steps: [`$V=\\pi\\displaystyle\\int_0^{${a}}(\\sqrt{x})^2dx=\\pi\\left[\\dfrac{x^2}{2}\\right]_0^{${a}}=${ftex(v)}\\pi$`],
      point: "$V=\\pi\\displaystyle\\int_a^b y^2dx$（2乗を忘れない）。",
    };
  }
  const v = fr(a ** 5, 5);
  return {
    q: `曲線 $y=x^2$ と $x$ 軸、直線 $x=${a}$ で囲まれた部分を $x$ 軸のまわりに1回転してできる立体の体積を求めよ。`,
    form: `$${F.f(v)}\\pi$`,
    steps: [`$V=\\pi\\displaystyle\\int_0^{${a}}(x^2)^2dx=\\pi\\left[\\dfrac{x^5}{5}\\right]_0^{${a}}=${ftex(v)}\\pi$`],
    point: "$V=\\pi\\displaystyle\\int_a^b y^2dx$。",
  };
});
add("x3-riemann", "integ", "Ⅲ", 3, "区分求積法", (t, F) => {
  const m = t.ri(1, 4);
  return {
    q: `$\\displaystyle\\lim_{n\\to\\infty}\\dfrac{1}{n}\\sum_{k=1}^{n}\\left(\\dfrac{k}{n}\\right)^{${m}}$ を求めよ。`.replace("^{1}", ""),
    form: `$\\dfrac{${F.n(1)}}{${F.n(m + 1)}}$`,
    steps: [`区分求積法：$\\displaystyle\\lim_{n\\to\\infty}\\dfrac1n\\sum_{k=1}^{n}f\\!\\left(\\dfrac kn\\right)=\\int_0^1f(x)dx$`, `$\\displaystyle\\int_0^1x^{${m}}dx=\\dfrac{1}{${m + 1}}$`],
    point: "$\\dfrac1n$ が $dx$、$\\dfrac kn$ が $x$ にあたる。",
  };
});

/* ================= 複素数平面（C） ================= */
add("x3-cabs", "cplx", "C", 1, "複素数の絶対値", (t, F) => {
  const [a, b] = t.pick([[3, 4], [4, 3], [5, 12], [12, 5], [6, 8], [8, 6]]).map((x) => (t.rand() < 0.4 ? -x : x));
  const c = t.ri(-3, 3), d = t.ri(-3, 3);
  return {
    q: `$z=${c + a}${sgn(d + b, "i")}$、$w=${c}${sgn(d, "i")}$ のとき、$|z-w|$ を求めよ。`,
    form: `$${F.n(Math.hypot(a, b))}$`,
    steps: [`$z-w=${a}${sgn(b, "i")}$`, `$|z-w|=\\sqrt{${a < 0 ? "(" + a + ")" : a}^2+${b < 0 ? "(" + b + ")" : b}^2}=${Math.hypot(a, b)}$`],
    point: "$|z-w|$ は、複素数平面上の2点 $z,\\ w$ の距離。",
  };
});
add("x3-demoivre", "cplx", "C", 2, "ド・モアブルの定理", (t, F) => {
  const [base, r, th, n] = t.pick([["1+i", 2, 45, 4], ["1+i", 2, 45, 8], ["1+\\sqrt{3}i", 2, 60, 3], ["1+\\sqrt{3}i", 2, 60, 6], ["\\sqrt{3}+i", 2, 30, 6], ["-1+i", 2, 135, 4]]);
  // r は絶対値の2乗（1+i → √2）または絶対値
  const absv = base.includes("\\sqrt") ? 2 : Math.SQRT2;
  const ang = (th * n) % 360, re = Math.round(absv ** n * Math.cos((ang * Math.PI) / 180));
  return {
    q: `$(${base})^{${n}}$ を計算せよ。`,
    form: `$${F.n(re)}$`,
    steps: [`$${base}=${base.includes("\\sqrt") ? "2" : "\\sqrt2"}\\left(\\cos${th}^\\circ+i\\sin${th}^\\circ\\right)$`, `$(${base})^{${n}}=${base.includes("\\sqrt") ? 2 : "(\\sqrt2)"}^{${n}}\\left(\\cos${th * n}^\\circ+i\\sin${th * n}^\\circ\\right)=${re}$`],
    point: "極形式にして $r^n(\\cos n\\theta+i\\sin n\\theta)$。",
  };
});
add("x3-crot", "cplx", "C", 1, "回転", (t, F) => {
  const a = t.ri(-5, 5), b = t.ri(-5, 5), ang = t.pick([90, 180, -90]);
  need(a || b);
  const [x, y] = ang === 90 ? [-b, a] : ang === 180 ? [-a, -b] : [b, -a];
  return {
    q: `複素数平面上で、点 $z=${a}${sgn(b, "i")}$ を原点のまわりに $${ang}^\\circ$ 回転した点を $x+yi$ の形で表せ。`.replace("z=0+", "z="),
    form: `$${F.n(x)}+(${F.n(y)})i$`,
    steps: [ang === 180 ? "$180^\\circ$ 回転は $-1$ を掛ける" : `$${ang}^\\circ$ 回転は $${ang === 90 ? "i" : "-i"}$ を掛ける`, `$${x}+(${y})i$`],
    point: "$\\theta$ 回転 ＝ $\\cos\\theta+i\\sin\\theta$ を掛ける。$90^\\circ$ なら $i$。",
  };
});

/* ================= 図形：2次曲線（C） ================= */
add("x3-ellipse", "fig", "C", 1, "楕円の焦点", (t, F) => {
  const [a, b, c] = t.pick([[5, 3, 4], [5, 4, 3], [13, 12, 5], [13, 5, 12], [10, 6, 8], [10, 8, 6]]);
  return {
    q: `楕円 $\\dfrac{x^2}{${a * a}}+\\dfrac{y^2}{${b * b}}=1$ の焦点の座標を求めよ。`,
    form: `$(\\pm${F.n(c)},\\ 0)$`,
    steps: [`$a=${a},\\ b=${b}$（$a>b$ なので焦点は $x$ 軸上）`, `$c=\\sqrt{a^2-b^2}=\\sqrt{${a * a - b * b}}=${c}$`],
    point: "楕円は $c^2=a^2-b^2$、双曲線は $c^2=a^2+b^2$。",
  };
});
add("x3-hyper", "fig", "C", 2, "双曲線の焦点と漸近線", (t, F) => {
  const [a, b, c] = t.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]]);
  const ask = t.pick(["focus", "asym"]);
  if (ask === "focus") return {
    q: `双曲線 $\\dfrac{x^2}{${a * a}}-\\dfrac{y^2}{${b * b}}=1$ の焦点の座標を求めよ。`,
    form: `$(\\pm${F.n(c)},\\ 0)$`,
    steps: [`$c=\\sqrt{a^2+b^2}=\\sqrt{${a * a + b * b}}=${c}$`],
    point: "双曲線は $c^2=a^2+b^2$（楕円とは逆に足す）。",
  };
  const v = fr(b, a);
  return {
    q: `双曲線 $\\dfrac{x^2}{${a * a}}-\\dfrac{y^2}{${b * b}}=1$ の漸近線の方程式を $y=\\pm mx$ の形で求めよ（$m>0$）。`,
    form: `$y=\\pm${F.f(v)}x$`,
    steps: [`漸近線は $y=\\pm\\dfrac{b}{a}x=\\pm\\dfrac{${b}}{${a}}x$`],
    point: "右辺を 0 にした $\\dfrac{x^2}{a^2}-\\dfrac{y^2}{b^2}=0$ が漸近線。",
  };
});
add("x3-parab", "fig", "C", 1, "放物線の焦点と準線", (t, F) => {
  const p = t.pick([1, 2, 3, -1, -2, 4]);
  return {
    q: `放物線 $y^2=${4 * p}x$ の焦点の座標と準線の方程式を求めよ。`,
    form: `焦点 $(${F.n(p)},\\ 0)$、準線 $x=${F.n(-p)}$`,
    steps: [`$y^2=4px$ の形にすると $p=${p}$`, `焦点 $(${p},\\ 0)$、準線 $x=${-p}$`],
    point: "放物線は「焦点からの距離＝準線からの距離」となる点の集まり。",
  };
});

/* ================= レベル4の追加 ================= */
// くわしい解説（detail）用：負の数はかっこつき
const pn = (v) => (v < 0 ? `(${v})` : `${v}`);
add("x4-recur2", "seq", "B", 4, "漸化式 $a_{n+1}=2a_n+n$", (t, F) => {
  const a1 = t.ri(1, 5);
  // a_n = (a1+2)·2^{n-1} - n - 1
  return {
    q: `$a_1=${a1},\\ a_{n+1}=2a_n+n$ で定まる数列 $\\{a_n\\}$ の一般項を求めよ。`,
    form: `$a_n=${F.n(a1 + 2)}\\cdot2^{n-1}-n-${F.n(1)}$`,
    steps: ["$a_{n+1}+(n+1)+1=2(a_n+n+1)$ と変形できる（$a_n+\\alpha n+\\beta$ とおいて係数を比べる）", `$\\{a_n+n+1\\}$ は初項 $${a1 + 2}$、公比 $2$ の等比数列`, `$a_n=${a1 + 2}\\cdot2^{n-1}-n-1$`],
    point: "$n$ の1次式を足した形で等比数列をつくる。",
    detail: [
      `【方針】$a_{n+1}=2a_n+n$ は、よけいな $+n$ があるのでそのままでは等比数列になりません。$a_n$ に $n$ の1次式 $\\alpha n+\\beta$ を足した $a_n+\\alpha n+\\beta$ が「公比 $2$ の等比数列」になるように $\\alpha,\\ \\beta$ を決めます。`,
      `$a_{n+1}+\\alpha(n+1)+\\beta=2(a_n+\\alpha n+\\beta)$ とおいて整理すると $a_{n+1}=2a_n+\\alpha n+(\\beta-\\alpha)$ になります。`,
      `これがもとの式 $a_{n+1}=2a_n+n$ と同じになるには、$n$ の係数から $\\alpha=1$、定数項から $\\beta-\\alpha=0$ より $\\beta=1$ です。`,
      `そこで $b_n=a_n+n+1$ とおくと $b_{n+1}=2b_n$。初項は $b_1=a_1+1+1=${a1}+2=${a1 + 2}$ です。`,
      `等比数列なので $b_n=${a1 + 2}\\cdot2^{n-1}$。もどして $a_n=b_n-n-1=${a1 + 2}\\cdot2^{n-1}-n-1$ です。`,
      `【確かめ】$n=1$：$${a1 + 2}\\cdot1-1-1=${a1}$ で $a_1$ と一致。$n=2$：式からは $${a1 + 2}\\cdot2-2-1=${2 * (a1 + 2) - 3}$、漸化式からは $a_2=2\\cdot${a1}+1=${2 * a1 + 1}$ で一致します。`,
      `【よくあるまちがい】初項を $b_1=${a1}$（$a_1$ のまま）にしてしまう、$2^{n-1}$ を $2^n$ と書いてしまう、の2つ。最後に $n=1,\\ 2$ を代入して確かめるくせをつけましょう。`,
    ],
  };
});
add("x4-cplxsum", "cplx", "C", 4, "$z+\\dfrac1z$ から $z^n+\\dfrac{1}{z^n}$", (t, F) => {
  const n = t.ri(2, 12);
  const v = Math.round(2 * Math.cos((n * Math.PI) / 3));
  return {
    q: `複素数 $z$ が $z+\\dfrac1z=1$ を満たすとき、$z^{${n}}+\\dfrac{1}{z^{${n}}}$ の値を求めよ。`,
    form: `$${F.n(v)}$`,
    steps: ["$z^2-z+1=0$ より $z=\\cos60^\\circ\\pm i\\sin60^\\circ$（$z^3=-1$ でもよい）", `$z^{${n}}+\\dfrac{1}{z^{${n}}}=2\\cos(${n}\\times60^\\circ)=${v}$`],
    point: "$|z|=1$ なら $\\dfrac1z=\\bar{z}$。極形式にすると $2\\cos n\\theta$ になる。",
    detail: [
      `【方針】$z+\\dfrac1z=1$ から $z$ そのものを求めると、絶対値 $1$ のきれいな複素数になります。極形式にすればド・モアブルの定理で $z^{${n}}$ が一気に計算できます。`,
      `両辺に $z$ を掛けて $z^2-z+1=0$。解の公式で $z=\\dfrac{1\\pm\\sqrt3\\,i}{2}$ です。`,
      `$|z|^2=\\dfrac14+\\dfrac34=1$ なので $z=\\cos60^\\circ\\pm i\\sin60^\\circ$。$|z|=1$ のとき $\\dfrac1z=\\bar z=\\cos60^\\circ\\mp i\\sin60^\\circ$ です。`,
      `ド・モアブルの定理より $z^{${n}}=\\cos${60 * n}^\\circ\\pm i\\sin${60 * n}^\\circ$、$\\dfrac{1}{z^{${n}}}=\\cos${60 * n}^\\circ\\mp i\\sin${60 * n}^\\circ$。足すと虚部が消えて $2\\cos${60 * n}^\\circ$ です。`,
      `$2\\cos${60 * n}^\\circ=2\\cos${(60 * n) % 360}^\\circ=${v}$。`,
      `【別の見方】$z^3+1=(z+1)(z^2-z+1)=0$ より $z^3=-1$、$z^6=1$。$${n}=6\\times${Math.floor(n / 6)}+${n % 6}$ なので $z^{${n}}+\\dfrac{1}{z^{${n}}}=z^{${n % 6}}+\\dfrac{1}{z^{${n % 6}}}$ と小さくでき、同じ $${v}$ になります。`,
      `【よくあるまちがい】$\\pm$ のどちらの $z$ を選ぶかで答えが変わると思いがちですが、和をとると虚部が打ち消し合うので同じ値です。$n=1$ なら $2\\cos60^\\circ=1$ で、条件の式と一致することも確かめられます。`,
    ],
  };
});

/* ================= レベル5（誘導なし・自分で方針を立てる） ================= */
add("x5-tangarea", "integ", "Ⅱ", 5, "2本の接線と放物線で囲まれた面積", (t, F) => {
  const p = t.ri(-2, 2), d = t.ri(1, 3), q = p * p - d * d;
  const v = fr(2 * d ** 3, 3);
  return {
    q: `点 $(${p},\\ ${q})$ から放物線 $y=x^2$ に引いた2本の接線と、放物線とで囲まれた部分の面積を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`接点を $(t,\\ t^2)$ とすると接線は $y=2tx-t^2$。点を通るので $t^2-${2 * p}t${sgn(q)}=0$`, `$t=${p - d},\\ ${p + d}$（接点の $x$ 座標の差は $${2 * d}$）`, `面積は $\\dfrac{(\\beta-\\alpha)^3}{12}=\\dfrac{${2 * d}^3}{12}=${ftex(v)}$`],
    point: "放物線と2本の接線で囲まれた面積は、接点の $x$ 座標を $\\alpha,\\beta$ として $\\dfrac{(\\beta-\\alpha)^3}{12}$（$x^2$ の係数が1のとき）。",
    detail: (() => {
      const al = p - d, be = p + d;
      return [
        `【方針】点 $(${p},\\ ${q})$ は放物線の上にないので、接点がどこかわかりません。接点を $(t,\\ t^2)$ と文字でおき、「接線がこの点を通る」という条件から $t$ を求めます。`,
        `$y'=2x$ なので、接点 $(t,\\ t^2)$ での接線は $y=2t(x-t)+t^2=2tx-t^2$ です。`,
        `これが $(${p},\\ ${q})$ を通るので $${q}=${2 * p}t-t^2$、つまり $t^2${sgn(-2 * p, "t")}${sgn(q)}=0$。因数分解すると $(t${sgn(-al)})(t${sgn(-be)})=0$ で、$t=${al},\\ ${be}$ です（$\\alpha=${al},\\ \\beta=${be}$ とします）。`,
        `2本の接線の交点の $x$ 座標は $\\dfrac{\\alpha+\\beta}{2}=${p}$ で、ちょうど接点の真ん中です。放物線と接線の差は、接点で重解になるので $(x-\\alpha)^2$、$(x-\\beta)^2$ という形になります。`,
        `面積 $=\\displaystyle\\int_{${al}}^{${p}}(x${sgn(-al)})^2dx+\\int_{${p}}^{${be}}(x${sgn(-be)})^2dx=\\dfrac{${d}^3}{3}+\\dfrac{${d}^3}{3}=${ftex(v)}$。`,
        `【確かめ】公式 $\\dfrac{(\\beta-\\alpha)^3}{12}=\\dfrac{${2 * d}^3}{12}=\\dfrac{${8 * d ** 3}}{12}=${ftex(v)}$ と一致します。`,
        `【よくあるまちがい】放物線と「1本の直線」で囲まれた面積の公式 $\\dfrac{(\\beta-\\alpha)^3}{6}$ と混ぜてしまうこと。接線2本のときは $\\dfrac{1}{12}$ です。また、差を展開してから積分すると計算ミスが増えるので、$(x-\\alpha)^2$ の形のまま積分しましょう。`,
      ];
    })(),
  };
});
add("x5-intmin", "integ", "Ⅱ", 5, "定積分の最小値", (t, F) => {
  const m = t.ri(2, 4);
  // ∫_0^1 (x^m - a x)^2 dx = 1/(2m+1) - 2a/(m+2) + a^2/3 → a = 3/(m+2)
  const v = fr((m + 2) ** 2 - 3 * (2 * m + 1), (2 * m + 1) * (m + 2) ** 2);
  return {
    q: `$a$ が実数全体を動くとき、$\\displaystyle\\int_0^1(x^{${m}}-ax)^2dx$ の最小値を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`展開して積分：$\\dfrac{1}{${2 * m + 1}}-\\dfrac{2a}{${m + 2}}+\\dfrac{a^2}{3}$`, `$a$ の2次関数として平方完成。$a=\\dfrac{3}{${m + 2}}$ で最小`, `最小値 $=\\dfrac{1}{${2 * m + 1}}-\\dfrac{3}{${(m + 2) ** 2}}=${ftex(v)}$`],
    point: "積分すると $a$ の2次関数になる。「変数はどれか」を見きわめる。",
    detail: [
      `【方針】積分すると $x$ は消えて、$a$ だけの式が残ります。「$a$ の2次関数の最小値」を求める問題に言いかえられます。`,
      `中身を展開します：$(x^{${m}}-ax)^2=x^{${2 * m}}-2ax^{${m + 1}}+a^2x^2$。`,
      `1項ずつ積分します：$\\displaystyle\\int_0^1x^{${2 * m}}dx=\\dfrac{1}{${2 * m + 1}}$、$\\displaystyle\\int_0^1 2ax^{${m + 1}}dx=\\dfrac{2a}{${m + 2}}$、$\\displaystyle\\int_0^1 a^2x^2dx=\\dfrac{a^2}{3}$。`,
      `よって $I(a)=\\dfrac{a^2}{3}-\\dfrac{2a}{${m + 2}}+\\dfrac{1}{${2 * m + 1}}$。平方完成すると $I(a)=\\dfrac13\\left(a-\\dfrac{3}{${m + 2}}\\right)^2-\\dfrac{3}{${(m + 2) ** 2}}+\\dfrac{1}{${2 * m + 1}}$ です。`,
      `$a=\\dfrac{3}{${m + 2}}$ のとき最小で、最小値は $\\dfrac{1}{${2 * m + 1}}-\\dfrac{3}{${(m + 2) ** 2}}=\\dfrac{${(m + 2) ** 2}-${3 * (2 * m + 1)}}{${(2 * m + 1) * (m + 2) ** 2}}=${ftex(v)}$。`,
      `【確かめ】2乗を積分したものは $0$ 以上で、$x^{${m}}$ と $ax$ はぴったり一致しないので最小値は正のはずです。$${ftex(v)}>0$ でOK。`,
      `【よくあるまちがい】$x$ で微分して $0$ とおいてしまうこと。動かしているのは $a$ なので、$a$ についての2次関数として考えます。`,
    ],
  };
});
add("x5-vecarea", "vec", "C", 5, "大きさだけから三角形の面積", (t, F) => {
  const p = t.ri(2, 7), q = t.ri(2, 7), r = t.ri(2, 12);
  const dot2 = r * r - p * p - q * q; // 2(a·b)
  const inner = 4 * p * p * q * q - dot2 * dot2; // (2·2S)^2 → S = sqrt(inner)/4
  need(inner > 0);
  const s = Math.sqrt(inner);
  need(Number.isInteger(s));
  const v = fr(s, 4);
  return {
    q: `$\\triangle\\mathrm{OAB}$ で $|\\overrightarrow{\\mathrm{OA}}|=${p},\\ |\\overrightarrow{\\mathrm{OB}}|=${q},\\ |\\overrightarrow{\\mathrm{OA}}+\\overrightarrow{\\mathrm{OB}}|=${r}$ のとき、$\\triangle\\mathrm{OAB}$ の面積を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`$|\\vec{a}+\\vec{b}|^2=|\\vec{a}|^2+2\\vec{a}\\cdot\\vec{b}+|\\vec{b}|^2$ より $\\vec{a}\\cdot\\vec{b}=${ftex(fr(dot2, 2))}$`, `$S=\\dfrac12\\sqrt{|\\vec{a}|^2|\\vec{b}|^2-(\\vec{a}\\cdot\\vec{b})^2}$`, `$=${ftex(v)}$`],
    point: "大きさの条件は2乗して内積を出す。面積は $\\dfrac12\\sqrt{|\\vec a|^2|\\vec b|^2-(\\vec a\\cdot\\vec b)^2}$。",
    detail: [
      `【方針】角度が書かれていないので、まず内積 $\\vec a\\cdot\\vec b$（$\\vec a=\\overrightarrow{\\mathrm{OA}},\\ \\vec b=\\overrightarrow{\\mathrm{OB}}$）を求めます。大きさの式は2乗すると内積が出てきます。`,
      `$|\\vec a+\\vec b|^2=|\\vec a|^2+2\\vec a\\cdot\\vec b+|\\vec b|^2$ に代入：$${r * r}=${p * p}+2\\vec a\\cdot\\vec b+${q * q}$。`,
      `よって $2\\vec a\\cdot\\vec b=${r * r}-${p * p}-${q * q}=${dot2}$、$\\vec a\\cdot\\vec b=${ftex(fr(dot2, 2))}$ です。`,
      `面積の公式 $S=\\dfrac12|\\vec a||\\vec b|\\sin\\theta$ で $\\sin\\theta=\\sqrt{1-\\cos^2\\theta}$ を使うと、$S=\\dfrac12\\sqrt{|\\vec a|^2|\\vec b|^2-(\\vec a\\cdot\\vec b)^2}$ になります（角度を出さずにすむ）。`,
      `$|\\vec a|^2|\\vec b|^2-(\\vec a\\cdot\\vec b)^2=${p * p * q * q}-${ftex(fr(dot2 * dot2, 4))}=${ftex(fr(inner, 4))}$。`,
      `$S=\\dfrac12\\sqrt{${ftex(fr(inner, 4))}}=\\dfrac12\\cdot${ftex(fr(s, 2))}=${ftex(v)}$。`,
      `【確かめ・まちがい】$|\\vec a\\cdot\\vec b|<|\\vec a||\\vec b|=${p * q}$ なら三角形ができます（$${ftex(fr(Math.abs(dot2), 2))}<${p * q}$ でOK）。$|\\vec a+\\vec b|=|\\vec a|+|\\vec b|$ と思いこむ、最後の $\\dfrac12$ を忘れる、がよくあるミスです。`,
    ],
  };
});
add("x5-riemann2", "integ", "Ⅲ", 5, "和の極限を積分で表す", (t, F) => {
  const kind = t.pick(["atan", "log"]);
  if (kind === "atan") return {
    q: `$\\displaystyle\\lim_{n\\to\\infty}\\sum_{k=1}^{n}\\dfrac{n}{n^2+k^2}$ を求めよ。`,
    form: `$\\dfrac{\\pi}{${F.n(4)}}$`,
    steps: [`$\\dfrac{n}{n^2+k^2}=\\dfrac1n\\cdot\\dfrac{1}{1+(k/n)^2}$`, `$\\displaystyle\\int_0^1\\dfrac{dx}{1+x^2}$。$x=\\tan\\theta$ とおくと $\\displaystyle\\int_0^{\\frac\\pi4}d\\theta=\\dfrac\\pi4$`],
    point: "$\\dfrac1n$ をくくり出し、$\\dfrac kn$ の関数の形にする。",
    detail: [
      `【方針】「$\\displaystyle\\sum$ の $n\\to\\infty$ の極限」は、区分求積法 $\\displaystyle\\lim_{n\\to\\infty}\\dfrac1n\\sum_{k=1}^{n}f\\left(\\dfrac kn\\right)=\\int_0^1f(x)dx$ の形にできないかを考えます。`,
      `分母・分子を $n^2$ で割ると $\\dfrac{n}{n^2+k^2}=\\dfrac1n\\cdot\\dfrac{1}{1+\\left(\\frac kn\\right)^2}$。$\\dfrac1n$ がくくり出せました。`,
      `$f(x)=\\dfrac{1}{1+x^2}$ で、$k=1,\\ 2,\\ \\dots,\\ n$ なので $\\dfrac kn$ は $0$ から $1$ まで動きます。よって極限は $\\displaystyle\\int_0^1\\dfrac{dx}{1+x^2}$。`,
      `$x=\\tan\\theta$ とおくと $dx=\\dfrac{d\\theta}{\\cos^2\\theta}$、$1+\\tan^2\\theta=\\dfrac{1}{\\cos^2\\theta}$ なので、中身はちょうど $d\\theta$ になります。`,
      `$x:0\\to1$ のとき $\\theta:0\\to\\dfrac\\pi4$。よって $\\displaystyle\\int_0^{\\frac\\pi4}d\\theta=\\dfrac\\pi4$ です。`,
      `【確かめ】$\\dfrac\\pi4\\approx0.785$。各項は $\\dfrac{1}{2n}$ 以上 $\\dfrac1n$ 未満なので、和は $\\dfrac12$ と $1$ の間にあるはずで、つじつまが合います。`,
      `【よくあるまちがい】$\\dfrac1n$ をくくり出さずに $\\dfrac{n}{1+x^2}$ のように書いてしまう、$\\tan$ の置換で積分区間を $0\\to1$ のままにする、の2つに注意。`,
    ],
  };
  const m = t.ri(2, 3);
  return {
    q: `$\\displaystyle\\lim_{n\\to\\infty}\\sum_{k=1}^{${m === 2 ? "" : m - 1}n}\\dfrac{1}{n+k}$ を求めよ。`,
    form: `$\\log${F.n(m)}$`,
    steps: [`$\\dfrac{1}{n+k}=\\dfrac1n\\cdot\\dfrac{1}{1+k/n}$。$k$ は $${m - 1}n$ 個なので区間は $0\\le x\\le${m - 1}$`, `$\\displaystyle\\int_0^{${m - 1}}\\dfrac{dx}{1+x}=\\log${m}$`],
    point: "和の個数が $n$ の何倍かで、積分の区間が決まる。",
    detail: [
      `【方針】$n\\to\\infty$ の和の極限なので、区分求積法 $\\displaystyle\\lim\\dfrac1n\\sum f\\left(\\dfrac kn\\right)=\\int f(x)dx$ の形にします。`,
      `$\\dfrac{1}{n+k}=\\dfrac1n\\cdot\\dfrac{1}{1+\\frac kn}$ と変形すると、$f(x)=\\dfrac{1}{1+x}$ です。`,
      `$k$ は $1$ から $${m === 2 ? "" : m - 1}n$ まで動くので、$\\dfrac kn$ は $0$ 付近から $${m - 1}$ まで動きます。幅 $\\dfrac1n$ の長方形が $${m === 2 ? "" : m - 1}n$ 個ならぶので、区間は $0\\le x\\le ${m - 1}$ です。`,
      `よって極限 $=\\displaystyle\\int_0^{${m - 1}}\\dfrac{dx}{1+x}=\\Big[\\log(1+x)\\Big]_0^{${m - 1}}=\\log${m}-\\log1=\\log${m}$。`,
      `【確かめ】$\\log${m}\\approx${m === 2 ? "0.693" : "1.099"}$。各項は $\\dfrac{1}{${m}n}$ 以上 $\\dfrac1n$ 未満で、項は $${m === 2 ? "" : m - 1}n$ 個なので、和は $${ftex(fr(m - 1, m))}$ と $${m - 1}$ の間。つじつまが合います。`,
      `【よくあるまちがい】和の上の端が $n$ でないのに、区間をいつもの $0\\le x\\le1$ にしてしまうこと${m === 2 ? "" : "（その場合は $\\log2$ になってしまう）"}。「何個の長方形か」を必ず数えましょう。`,
    ],
  };
});
add("x5-trigmin", "trig", "Ⅱ", 5, "$\\sin2\\theta$ と $\\sin\\theta+\\cos\\theta$ の最小値", (t, F) => {
  const k = t.pick([1, 2]);
  const v = fr(-(k * k) - 4, 4);
  return {
    q: `関数 $y=\\sin2\\theta+${k === 1 ? "" : k}(\\sin\\theta+\\cos\\theta)$ の最小値を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: ["$t=\\sin\\theta+\\cos\\theta$ とおくと $\\sin2\\theta=t^2-1$、$-\\sqrt2\\le t\\le\\sqrt2$", `$y=t^2+${k === 1 ? "" : k}t-1=\\left(t+\\dfrac{${k}}{2}\\right)^2-${ftex(fr(k * k + 4, 4))}$`, `$t=-\\dfrac{${k}}{2}$ は範囲内なので、最小値は $${ftex(v)}$`],
    point: "おきかえたら $t$ の範囲（$-\\sqrt2\\le t\\le\\sqrt2$）を必ず確かめる。",
    detail: [
      `【方針】$\\sin2\\theta$ と $\\sin\\theta+\\cos\\theta$ がまざっています。$t=\\sin\\theta+\\cos\\theta$ とおくと、$\\sin2\\theta$ も $t$ で表せて、$t$ の2次関数になります。`,
      `$t^2=\\sin^2\\theta+2\\sin\\theta\\cos\\theta+\\cos^2\\theta=1+\\sin2\\theta$ なので $\\sin2\\theta=t^2-1$。`,
      `$t$ の範囲：合成すると $t=\\sqrt2\\sin(\\theta+45^\\circ)$ なので $-\\sqrt2\\le t\\le\\sqrt2$ です（この範囲を忘れないのが大事）。`,
      `$y=t^2-1+${k === 1 ? "" : k}t=\\left(t+\\dfrac{${k}}{2}\\right)^2-\\dfrac{${k * k}}{4}-1=\\left(t+\\dfrac{${k}}{2}\\right)^2-${ftex(fr(k * k + 4, 4))}$。`,
      `軸 $t=-\\dfrac{${k}}{2}=${ftex(fr(-k, 2))}$ は $-\\sqrt2\\approx-1.41$ 以上で範囲の中なので、そこで最小。最小値は $${ftex(v)}$ です。`,
      `【確かめ】$t=${ftex(fr(-k, 2))}$ となる $\\theta$ は、$\\sin(\\theta+45^\\circ)=${ftex(fr(-k, 2))}\\div\\sqrt2$ を満たすもので、右辺の絶対値は $1$ 以下なのでちゃんと存在します。`,
      `【よくあるまちがい】$t$ の範囲を $-1\\le t\\le1$ としてしまう、または範囲を調べずに頂点の値を答えてしまうこと。軸が範囲の外なら、はしの値が最小になります。`,
    ],
  };
});
add("x5-squares", "intg", "A", 5, "$x^2-y^2=N$ の自然数解", (t, F) => {
  const N = t.pick([45, 60, 96, 105, 120, 135, 144, 165, 180]);
  let cnt = 0;
  for (let d = 1; d * d < N; d++) if (N % d === 0 && (N / d - d) % 2 === 0) cnt++;
  return {
    q: `$x^2-y^2=${N}$ を満たす自然数の組 $(x,\\ y)$ は何組あるか。`,
    form: `$${F.n(cnt)}$ 組`,
    steps: [`$(x+y)(x-y)=${N}$。$x+y>x-y>0$ で、2つは偶奇が同じ`, `${N} を「小さい × 大きい」に分け、偶奇がそろう組を数える → $${cnt}$ 組`],
    point: "$x+y$ と $x-y$ は和が $2x$（偶数）なので、偶奇が同じ。",
    detail: (() => {
      const all = [], ok = [];
      for (let e = 1; e * e < N; e++) if (N % e === 0) { all.push([e, N / e]); if ((N / e - e) % 2 === 0) ok.push([e, N / e]); }
      const sq = Number.isInteger(Math.sqrt(N));
      return [
        `【方針】$x^2-y^2$ は $(x+y)(x-y)$ と因数分解できます。「かけて $${N}$ になる2つの整数」を数える問題に言いかえます。`,
        `$x,\\ y$ は自然数なので $x+y>0$。積が正なので $x-y>0$ で、さらに $x+y>x-y$ です。$x-y=A,\\ x+y=B$ とおくと $A<B$、$AB=${N}$。`,
        `$x=\\dfrac{A+B}{2},\\ y=\\dfrac{B-A}{2}$ が整数になるには、$A$ と $B$ の偶奇が同じ（和が偶数）でなければなりません。`,
        `$${N}$ を $A\\times B$（$A<B$）に分ける組：$${all.map(([a, b]) => `${a}\\times${b}`).join(",\\ ")}$${sq ? `（$A=B=${Math.sqrt(N)}$ は $y=0$ になるので除く）` : ""}。`,
        ok.length ? `このうち偶奇がそろうのは $${ok.map(([a, b]) => `${a}\\times${b}`).join(",\\ ")}$ で、$(x,\\ y)=${ok.map(([a, b]) => `(${(a + b) / 2},\\ ${(b - a) / 2})`).join(",\\ ")}$。` : `偶奇がそろう組はありません。`,
        `よって $${cnt}$ 組です。`,
        `【確かめ】たとえば $${ok.length ? `${((ok[0][0] + ok[0][1]) / 2) ** 2}-${((ok[0][1] - ok[0][0]) / 2) ** 2}=${N}` : `${N}`}$ で成り立ちます。【よくあるまちがい】偶奇のチェックを忘れて約数の組をすべて数えてしまう（$${all.length}$ 組と答えてしまう）ことです。`,
      ];
    })(),
  };
});

/* ================= レベル5（追加） ================= */
add("x5-cubicmin", "diff", "Ⅱ", 5, "最小値から定数を決める（場合分け）", (t, F) => {
  const k = t.ri(1, 3), L = k + t.ri(0, 2), m = -2 * k ** 3;
  return {
    q: `$a>0$ とする。関数 $f(x)=x^3-3a^2x$ の $0\\le x\\le${L}$ における最小値が $${m}$ であるとき、$a$ の値を求めよ。`,
    form: `$a=${F.n(k)}$`,
    steps: [`$f'(x)=3(x+a)(x-a)$。$x\\ge0$ では $x=a$ で極小 $f(a)=-2a^3$`, `(i) $a\\le${L}$ のとき最小値 $-2a^3=${m}$ より $a=${k}$（条件を満たす）`, `(ii) $a>${L}$ のとき最小値 $f(${L})=${L ** 3}-${3 * L}a^2$。$=${m}$ とすると $a^2=${ftex(fr(L ** 3 - m, 3 * L))}$ で、$a>${L}$ を満たさない`, `よって $a=${k}$`],
    point: "極小をとる $x=a$ が区間の中か外かで場合分け。出た答えが場合の条件を満たすか確かめる。",
    detail: [
      `【方針】区間での最小値は「極小値」か「区間のはしの値」のどちらかです。極小をとる位置が $a$ によって動くので、それが区間 $0\\le x\\le${L}$ の中か外かで場合分けします。`,
      `$f'(x)=3x^2-3a^2=3(x+a)(x-a)$。$x\\ge0$ では、$0\\le x\\le a$ で減少、$x\\ge a$ で増加なので、$x=a$ で極小 $f(a)=a^3-3a^3=-2a^3$ です。`,
      `(i) $0<a\\le${L}$ のとき：$x=a$ が区間の中なので最小値は $-2a^3$（$f(0)=0$ より小さい）。$-2a^3=${m}$ より $a^3=${k ** 3}$、$a=${k}$。$${k}\\le${L}$ なので条件OK。`,
      `(ii) $a>${L}$ のとき：区間全体で減少するので最小値は $f(${L})=${L ** 3}-${3 * L}a^2$。$=${m}$ とおくと $a^2=\\dfrac{${L ** 3}+${2 * k ** 3}}{${3 * L}}=${ftex(fr(L ** 3 + 2 * k ** 3, 3 * L))}$。`,
      `ところが $a>${L}$ なら $a^2>${L * L}$ のはずですが、$${ftex(fr(L ** 3 + 2 * k ** 3, 3 * L))}\\le${L * L}$ なので条件に合いません。(ii) は不適です。`,
      `よって $a=${k}$。`,
      `【確かめ】$a=${k}$ のとき $f(x)=x^3-${3 * k * k}x$、$f(${k})=${k ** 3}-${3 * k ** 3}=${m}$。区間のはし $f(${L})=${L ** 3 - 3 * k * k * L}$ はこれ以上なので、最小値は確かに $${m}$ です。`,
      `【よくあるまちがい】場合分けをせずに「はし $x=${L}$ で最小」と決めつける、(ii) で出た値が場合の条件 $a>${L}$ を満たすか確かめない、の2つです。`,
    ],
  };
});
add("x5-tangcount", "diff", "Ⅱ", 5, "引ける接線の本数", (t, F) => {
  const p = t.ri(-3, 3), q = t.ri(-8, 8);
  // y=x^3-3x 上の点 t の接線が (p,q) を通る ⇔ g(t)=-2t^3+3pt^2-3p-q=0
  const g = (s) => -2 * s ** 3 + 3 * p * s * s - 3 * p - q;
  const ex = p === 0 ? [0] : [0, p];
  ex.forEach((s) => need(g(s) !== 0)); // 重解（接線の本数が変わる境目）はさける
  // 3次関数の実数解の個数：極値が2つあって符号が逆なら3個、それ以外は1個
  const cnt = p !== 0 && g(0) * g(p) < 0 ? 3 : 1;
  return {
    q: `点 $(${p},\\ ${q})$ から曲線 $y=x^3-3x$ に引ける接線は何本あるか。`,
    form: `$${F.n(cnt)}$ 本`,
    steps: [`接点を $(t,\\ t^3-3t)$ とすると接線は $y=(3t^2-3)(x-t)+t^3-3t$`, `点を通る条件：$${q}=-2t^3${sgn(3 * p, "t^2")}${sgn(-3 * p)}$`, `$g(t)=-2t^3${sgn(3 * p, "t^2")}${sgn(-3 * p - q)}$ の実数解の個数 ＝ 接線の本数。$g'(t)=-6t(t${sgn(-p)})$ で極値の符号を調べると $${cnt}$ 個`],
    point: "3次関数では「接点が違えば接線も違う」ので、接点の $t$ の個数がそのまま接線の本数。",
    detail: [
      `【方針】点 $(${p},\\ ${q})$ が曲線上にあるとは限らないので、接点を $(t,\\ t^3-3t)$ と文字でおきます。「接線がこの点を通る」条件を $t$ の方程式にし、その実数解の個数を数えます。`,
      `$y'=3x^2-3$ より接線は $y=(3t^2-3)(x-t)+t^3-3t$。整理すると $y=(3t^2-3)x-2t^3$ です。`,
      `$(${p},\\ ${q})$ を通るので $${q}=(3t^2-3)\\cdot${pn(p)}-2t^3$、移項して $g(t)=-2t^3${sgn(3 * p, "t^2")}${sgn(-3 * p - q)}=0$。`,
      `3次関数では接点が違えば接線も違うので、「$g(t)=0$ の実数解の個数＝接線の本数」です。`,
      p === 0
        ? `$g'(t)=-6t^2\\le0$ なので $g(t)$ はずっと減少し、$g(t)=0$ の実数解はちょうど $1$ 個です。`
        : `$g'(t)=-6t^2${sgn(6 * p, "t")}=-6t(t${sgn(-p)})$ より、極値は $t=0$ と $t=${p}$ でとります。$g(0)=${-3 * p - q}$、$g(${p})=${p ** 3}-${pn(3 * p)}-${pn(q)}=${p ** 3 - 3 * p - q}$。`,
      p === 0 ? `よって接線は $${cnt}$ 本です。` : `2つの極値の積は $${pn(-3 * p - q)}\\times${pn(p ** 3 - 3 * p - q)}${(-3 * p - q) * (p ** 3 - 3 * p - q) < 0 ? "<" : ">"}0$。積が負なら $t$ 軸と3回交わって解は3個、正なら1個なので、接線は $${cnt}$ 本です。`,
      `【よくあるまちがい】点 $(${p},\\ ${q})$ での傾き $f'(${p})$ を使って接線を1本だけ作ってしまうこと。点が曲線上にないときは、接点を文字でおくのが基本です。また極値の積が $0$ のときは重解になり2本になります。`,
    ],
  };
});
add("x5-maxrect", "diff", "Ⅱ", 5, "放物線に内接する長方形の面積の最大", (t, F) => {
  const a = t.pick([1, 2, 3]);
  // 面積 2x(a^2-x^2) は x=a/√3 で最大 4√3 a^3/9
  const v = fr(4 * a ** 3, 9);
  return {
    q: `放物線 $y=${a * a}-x^2$ と $x$ 軸で囲まれた部分に、1辺が $x$ 軸上にある長方形を内接させる。この長方形の面積の最大値を求めよ。`,
    form: v[1] === 1 ? `$${F.n(v[0])}\\sqrt{${F.n(3)}}$` : `$\\dfrac{${F.n(v[0])}\\sqrt{${F.n(3)}}}{${F.n(v[1])}}$`,
    steps: [`右上の頂点を $(x,\\ ${a * a}-x^2)$（$0<x<${a}$）とすると面積 $S=2x(${a * a}-x^2)$`, `$S'=2(${a * a}-3x^2)=0$ より $x=\\dfrac{${a}}{\\sqrt3}$ で最大`, `$S=\\dfrac{${2 * a}}{\\sqrt3}\\cdot\\dfrac{${2 * a * a}}{3}=${v[1] === 1 ? v[0] : "\\dfrac{" + v[0] + "}{" + v[1] + "}"}\\sqrt3$`],
    point: "変数を1つ決めて、面積を関数で表すところが一番大事。定義域（$0<x<" + a + "$）も書く。",
    detail: [
      `【方針】長方形の上の2つの頂点は放物線上にあり、同じ高さなので $y$ 軸について左右対称です。右上の頂点の $x$ 座標を変数 $x$ にすると、面積が $x$ の3次関数で表せます。`,
      `右上の頂点 $(x,\\ ${a * a}-x^2)$（$0<x<${a}$）。横の長さは $2x$、縦の長さは $${a * a}-x^2$ なので $S=2x(${a * a}-x^2)=${2 * a * a}x-2x^3$。`,
      `$S'=${2 * a * a}-6x^2=0$ より $x^2=${ftex(fr(a * a, 3))}$、$x=\\dfrac{${a}}{\\sqrt3}$（$0<x<${a}$ の中にある）。`,
      `増減：$x<\\dfrac{${a}}{\\sqrt3}$ で $S'>0$、$x>\\dfrac{${a}}{\\sqrt3}$ で $S'<0$ なので、ここで最大です。`,
      `このとき縦は $${a * a}-${ftex(fr(a * a, 3))}=${ftex(fr(2 * a * a, 3))}$。$S=2\\cdot\\dfrac{${a}}{\\sqrt3}\\cdot${ftex(fr(2 * a * a, 3))}=\\dfrac{${4 * a ** 3}}{3\\sqrt3}=\\dfrac{${4 * a ** 3}\\sqrt3}{9}=${v[1] === 1 ? v[0] : "\\dfrac{" + v[0] + "}{" + v[1] + "}"}\\sqrt3$。`,
      `【確かめ】$x\\to0$ でも $x\\to${a}$ でも $S\\to0$ なので、最大は区間の内部にあるはずで、結果と合います。`,
      `【よくあるまちがい】横の長さを $2x$ でなく $x$ にしてしまう、$\\dfrac{1}{\\sqrt3}$ の有理化で $\\dfrac{\\sqrt3}{3}$ にし忘れる、の2つです。`,
    ],
  };
});
add("x5-telescope", "seq", "B", 5, "部分分数分解で和を求める", (t, F) => {
  const n = t.ri(3, 12);
  // Σ 1/(k(k+1)(k+2)) = 1/4 - 1/(2(n+1)(n+2))
  const v = fr((n + 1) * (n + 2) - 2, 4 * (n + 1) * (n + 2));
  return {
    q: `$\\displaystyle\\sum_{k=1}^{${n}}\\dfrac{1}{k(k+1)(k+2)}$ を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: ["$\\dfrac{1}{k(k+1)(k+2)}=\\dfrac12\\left\\{\\dfrac{1}{k(k+1)}-\\dfrac{1}{(k+1)(k+2)}\\right\\}$", `足すと間が消えて $\\dfrac12\\left\\{\\dfrac12-\\dfrac{1}{${n + 1}\\cdot${n + 2}}\\right\\}$`, `$=${ftex(v)}$`],
    point: "3つの積は「2つの積の差」に分けると、となりどうしが打ち消し合う。",
    detail: [
      `【方針】分母が「となりあう数の積」の和は、部分分数に分けて「差の形」にすると、足したときに途中がどんどん消えます（望遠鏡のように縮む）。`,
      `$\\dfrac{1}{k(k+1)}-\\dfrac{1}{(k+1)(k+2)}=\\dfrac{(k+2)-k}{k(k+1)(k+2)}=\\dfrac{2}{k(k+1)(k+2)}$ なので、$\\dfrac{1}{k(k+1)(k+2)}=\\dfrac12\\left\\{\\dfrac{1}{k(k+1)}-\\dfrac{1}{(k+1)(k+2)}\\right\\}$。`,
      `書き並べると $\\dfrac12\\left\\{\\left(\\dfrac{1}{1\\cdot2}-\\dfrac{1}{2\\cdot3}\\right)+\\left(\\dfrac{1}{2\\cdot3}-\\dfrac{1}{3\\cdot4}\\right)+\\cdots+\\left(\\dfrac{1}{${n}\\cdot${n + 1}}-\\dfrac{1}{${n + 1}\\cdot${n + 2}}\\right)\\right\\}$。`,
      `となりどうしが打ち消し合い、最初と最後だけ残ります：$\\dfrac12\\left(\\dfrac12-\\dfrac{1}{${(n + 1) * (n + 2)}}\\right)$。`,
      `計算すると $\\dfrac12\\cdot\\dfrac{${(n + 1) * (n + 2)}-2}{${2 * (n + 1) * (n + 2)}}=\\dfrac{${(n + 1) * (n + 2) - 2}}{${4 * (n + 1) * (n + 2)}}=${ftex(v)}$。`,
      `【確かめ】$n=1$ なら $\\dfrac{1}{6}$ になるはずで、同じ式 $\\dfrac{6-2}{24}=\\dfrac16$ と一致します。また $n\\to\\infty$ で $\\dfrac14$ に近づくので、答えは $\\dfrac14$ より少し小さい値です。`,
      `【よくあるまちがい】前の $\\dfrac12$ を掛け忘れる、または $\\dfrac1k-\\dfrac{1}{k+2}$ のような分け方をして、残る項を数えまちがえることです。`,
    ],
  };
});
add("x5-bayes", "prob", "A", 5, "原因の確率（条件付き確率）", (t, F) => {
  const r1 = t.ri(2, 5), w1 = t.ri(1, 4), r2 = t.ri(1, 4), w2 = t.ri(2, 5);
  const n1 = r1 + w1, n2 = r2 + w2;
  need(r1 >= 2 && r2 >= 2);
  // 袋を等確率で選び、2個同時に取り出して両方赤 → 袋Aである確率
  const pa = fr(r1 * (r1 - 1), n1 * (n1 - 1)), pb = fr(r2 * (r2 - 1), n2 * (n2 - 1));
  const num = pa[0] * pb[1], den = pa[0] * pb[1] + pb[0] * pa[1];
  const v = fr(num, den);
  return {
    q: `袋Aには赤玉 $${r1}$ 個と白玉 $${w1}$ 個、袋Bには赤玉 $${r2}$ 個と白玉 $${w2}$ 個が入っている。どちらかの袋を等しい確率で選び、そこから2個を同時に取り出したところ、2個とも赤玉だった。選んだ袋がAである確率を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`Aを選んで2個とも赤：$\\dfrac12\\cdot\\dfrac{{}_{${r1}}\\mathrm{C}_2}{{}_{${n1}}\\mathrm{C}_2}=\\dfrac12\\cdot${ftex(pa)}$`, `Bを選んで2個とも赤：$\\dfrac12\\cdot${ftex(pb)}$`, `求める確率 $=\\dfrac{${ftex(pa)}}{${ftex(pa)}+${ftex(pb)}}=${ftex(v)}$`],
    point: "「赤だった」という結果のもとでの確率なので、分母は「赤になるすべての場合」。",
    detail: [
      `【方針】「2個とも赤だった」という結果を知ったうえで、原因（袋A）の確率をきく問題です。条件付き確率 $P_R(\\mathrm A)=\\dfrac{P(\\mathrm A\\cap R)}{P(R)}$（$R$：2個とも赤）を使います。`,
      `袋Aから2個とも赤：$\\dfrac{{}_{${r1}}\\mathrm{C}_2}{{}_{${n1}}\\mathrm{C}_2}=\\dfrac{${C(r1, 2)}}{${C(n1, 2)}}${pa[1] === C(n1, 2) ? "" : `=${ftex(pa)}`}$。`,
      `袋Bから2個とも赤：$\\dfrac{{}_{${r2}}\\mathrm{C}_2}{{}_{${n2}}\\mathrm{C}_2}=\\dfrac{${C(r2, 2)}}{${C(n2, 2)}}${pb[1] === C(n2, 2) ? "" : `=${ftex(pb)}`}$。`,
      `袋の選び方はそれぞれ $\\dfrac12$ なので $P(\\mathrm A\\cap R)=\\dfrac12\\cdot${ftex(pa)}$、$P(R)=\\dfrac12\\cdot${ftex(pa)}+\\dfrac12\\cdot${ftex(pb)}$。`,
      `$\\dfrac12$ は分母・分子で約分できて、$P_R(\\mathrm A)=\\dfrac{${ftex(pa)}}{${ftex(pa)}+${ftex(pb)}}=\\dfrac{${ftex(pa)}}{${ftex(fr(pa[0] * pb[1] + pb[0] * pa[1], pa[1] * pb[1]))}}=${ftex(v)}$。`,
      `【確かめ】2個とも赤になりやすい袋ほど「原因」の確率は大きくなるはずです。${pa[0] * pb[1] > pb[0] * pa[1] ? "袋Aのほうが赤が出やすいので、答えは $\\dfrac12$ より大きい" : pa[0] * pb[1] < pb[0] * pa[1] ? "袋Bのほうが赤が出やすいので、答えは $\\dfrac12$ より小さい" : "2つの袋の出やすさが同じなので、答えは $\\dfrac12$"}（$${ftex(v)}$）でつじつまが合います。`,
      `【よくあるまちがい】分母を「袋Aを選ぶ確率 $\\dfrac12$」にしてしまう、$\\dfrac12$ を片方だけに掛ける、2個同時を「1個目と2個目で別々の袋」と考える、などです。`,
    ],
  };
});
add("x5-maxdice", "prob", "A", 5, "最大の目の期待値", (t, F) => {
  const n = t.pick([2, 3]), m = t.pick([4, 6]);
  // 最大値 X の期待値：Σ k{k^n-(k-1)^n}/m^n
  let s = 0;
  for (let k = 1; k <= m; k++) s += k * (k ** n - (k - 1) ** n);
  const v = fr(s, m ** n);
  return {
    q: `1から${m}までの目が等しい確率で出る${m}面さいころを${n}個同時に投げる。出た目の最大値の期待値を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`最大値が $k$ 以下：$\\left(\\dfrac{k}{${m}}\\right)^{${n}}$`, `最大値がちょうど $k$：$\\dfrac{k^{${n}}-(k-1)^{${n}}}{${m ** n}}$`, `期待値 $=\\displaystyle\\sum_{k=1}^{${m}}k\\cdot\\dfrac{k^{${n}}-(k-1)^{${n}}}{${m ** n}}=\\dfrac{${s}}{${m ** n}}=${ftex(v)}$`],
    point: "「最大値がちょうど $k$」は「$k$ 以下」−「$k-1$ 以下」。",
    detail: (() => {
      const cs = Array.from({ length: m }, (_, i) => (i + 1) ** n - i ** n);
      return [
        `【方針】「最大値がちょうど $k$」の場合を直接数えるのは大変です。「全部 $k$ 以下」なら数えやすいので、「$k$ 以下」から「$k-1$ 以下」を引いて求めます。`,
        `${n}個とも $k$ 以下になるのは $k^{${n}}$ 通り（全部で $${m}^{${n}}=${m ** n}$ 通り）。`,
        `最大値がちょうど $k$ になるのは $k^{${n}}-(k-1)^{${n}}$ 通り。$k=1,\\ 2,\\ \\dots,\\ ${m}$ の順に $${cs.join(",\\ ")}$ 通りです。`,
        `【確かめ】合計 $${cs.join("+")}=${cs.reduce((x, y) => x + y, 0)}$ は全体の $${m ** n}$ 通りと一致します。`,
        `期待値 $=\\dfrac{${cs.map((c, i) => `${i + 1}\\cdot${c}`).join("+")}}{${m ** n}}=\\dfrac{${s}}{${m ** n}}${v[1] === m ** n ? "" : `=${ftex(v)}`}$。`,
        `【確かめ】さいころ1個の目の期待値は $${ftex(fr(m + 1, 2))}$。最大値はそれより大きく $${m}$ より小さいはずで、$${ftex(v)}\\approx${(s / m ** n).toFixed(2)}$ はその間にあります。`,
        `【よくあるまちがい】「最大値が $k$」の確率を $\\left(\\dfrac{1}{${m}}\\right)^{${n}}$ や $\\left(\\dfrac{k}{${m}}\\right)^{${n}}$ としてしまうこと。後者は「$k$ 以下」の確率です。`,
      ];
    })(),
  };
});
add("x5-unitfrac", "intg", "A", 5, "$\\dfrac1x+\\dfrac1y=\\dfrac1n$ の解の個数", (t, F) => {
  const n = t.pick([2, 3, 4, 5, 6, 8, 10, 12, 15]);
  let d = 0;
  for (let k = 1; k <= n * n; k++) if ((n * n) % k === 0) d++;
  return {
    q: `$\\dfrac1x+\\dfrac1y=\\dfrac{1}{${n}}$ を満たす自然数の組 $(x,\\ y)$ は何組あるか。`,
    form: `$${F.n(d)}$ 組`,
    steps: [`分母を払って $xy-${n}x-${n}y=0$、つまり $(x-${n})(y-${n})=${n * n}$`, `$x,\\ y>${n}$ なので、$${n * n}$ の正の約数 $x-${n}$ を1つ決めると1組決まる`, `$${n * n}$ の正の約数は $${d}$ 個`],
    point: "$(x-a)(y-b)=c$ の形にすると、約数の数え上げになる。",
    detail: (() => {
      const fac = [];
      let r = n;
      for (let pr = 2; pr <= r; pr++) { let e = 0; while (r % pr === 0) { r /= pr; e++; } if (e) fac.push([pr, 2 * e]); }
      return [
        `【方針】分数のままでは整数の条件が使いにくいので、分母を払って「積 ＝ 一定の数」の形に変形します。そうすれば約数を数える問題になります。`,
        `両辺に $${n}xy$ を掛けると $${n}y+${n}x=xy$、移項して $xy-${n}x-${n}y=0$。両辺に $${n * n}$ を足すと $(x-${n})(y-${n})=${n * n}$ です。`,
        `$\\dfrac1x<\\dfrac{1}{${n}}$ なので $x>${n}$、同じく $y>${n}$。よって $x-${n},\\ y-${n}$ はどちらも正の整数です。`,
        `$x-${n}=e$（$${n * n}$ の正の約数）を1つ決めると $y-${n}=\\dfrac{${n * n}}{e}$ も決まり、組が1つできます。`,
        `$${n * n}=${fac.map(([pr, e]) => `${pr}^{${e}}`).join("\\cdot")}$ なので、正の約数の個数は $${fac.map(([, e]) => `(${e}+1)`).join("\\times")}=${d}$ 個。よって $${d}$ 組です。`,
        `【確かめ】$e=1$ のとき $(x,\\ y)=(${n + 1},\\ ${n + n * n})$ で、$\\dfrac{1}{${n + 1}}+\\dfrac{1}{${n + n * n}}=\\dfrac{${n}+1}{${n + n * n}}=\\dfrac{1}{${n}}$ と成り立ちます。`,
        `【よくあるまちがい】$(x,\\ y)$ と $(y,\\ x)$ を同じ組として数えてしまう（この問題では別の組）、$x-${n}$ が負の場合まで数えてしまう、の2つです。`,
      ];
    })(),
  };
});
add("x5-lastdigits", "intg", "A", 5, "累乗の下2桁", (t, F) => {
  const b = t.pick([3, 7, 9, 11, 13, 17]), k = t.ri(40, 200);
  let r = 1n; const B = BigInt(b);
  for (let i = 0; i < k; i++) r = (r * B) % 100n;
  const v = Number(r);
  let per = 1, x = b % 100;
  while (x !== 1) { x = (x * b) % 100; per++; }
  return {
    q: `$${b}^{${k}}$ の下2桁を求めよ。`,
    form: `$${F.box(String(Math.floor(v / 10)))}${F.box(String(v % 10))}$`,
    steps: [`$${b}$ の累乗を 100 で割った余りを調べると、$${b}^{${per}}\\equiv1\\pmod{100}$`, `$${k}=${per}\\times${Math.floor(k / per)}+${k % per}$ なので $${b}^{${k}}\\equiv${b}^{${k % per}}\\equiv${v}$`],
    point: "余りが1になる累乗を見つけると、周期で一気に小さくできる。",
    detail: (() => {
      const seq = []; let y = 1;
      for (let i = 1; i <= Math.min(per, 6); i++) { y = (y * b) % 100; seq.push(`${b}^{${i}}\\equiv${y}`); }
      const qq = Math.floor(k / per), rr = k % per;
      return [
        `【方針】下2桁は「$100$ で割った余り」です。$${b}^{${k}}$ は大きすぎて計算できないので、余りだけを追いかけ、余りが $1$ にもどる周期を見つけます。`,
        `余りは「前の余り × $${b}$」の下2桁だけで決まるので、順に計算できます：$${seq.join(",\\ ")}${per > 6 ? ",\\ \\dots" : ""}\\pmod{100}$。`,
        `続けると $${b}^{${per}}\\equiv1\\pmod{100}$ になります。ここから先は同じ余りがくり返します。`,
        `$${k}=${per}\\times${qq}+${rr}$ なので $${b}^{${k}}=(${b}^{${per}})^{${qq}}\\cdot${b}^{${rr}}\\equiv1^{${qq}}\\cdot${b}^{${rr}}\\pmod{100}$。`,
        `$${b}^{${rr}}$ を $100$ で割った余りは $${v}$ なので、下2桁は $${String(v).padStart(2, "0")}$ です。`,
        `【確かめ】一の位だけなら周期は短く、$${b % 10}$ の累乗の一の位は $4$ 乗ごとにくり返します。$${k}$ を $4$ で割った余りは $${k % 4}$ で、$${b % 10}^{${k % 4}}$ の一の位は $${(b % 10) ** (k % 4) % 10}$。答えの一の位 $${v % 10}$ と一致します。`,
        `【よくあるまちがい】一の位の周期（$10$ で割った余り）を使って下2桁を出してしまうこと。下2桁は $100$ で割った余りの周期で考えます。`,
      ];
    })(),
  };
});
add("x5-vecmin", "vec", "C", 5, "$|\\vec a+t\\vec b|$ の最小値", (t, F) => {
  const p = t.ri(2, 8), q = t.ri(1, 5), d = t.ri(-p * q + 1, p * q - 1);
  const inner = p * p * q * q - d * d;
  const s = Math.sqrt(inner);
  need(Number.isInteger(s) && d !== 0);
  const v = fr(s, q), tt = fr(-d, q * q);
  return {
    q: `$|\\vec{a}|=${p},\\ |\\vec{b}|=${q},\\ \\vec{a}\\cdot\\vec{b}=${d}$ のとき、実数 $t$ を動かしたときの $|\\vec{a}+t\\vec{b}|$ の最小値を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`$|\\vec{a}+t\\vec{b}|^2=${q * q}t^2${sgn(2 * d, "t")}+${p * p}$`, `$t=${ftex(tt)}$ で最小：$${p * p}-\\dfrac{${d * d}}{${q * q}}=${ftex(fr(inner, q * q))}$`, `最小値 $=${ftex(v)}$`],
    point: "大きさは2乗して $t$ の2次関数にする。最小のとき $\\vec{a}+t\\vec{b}\\perp\\vec{b}$。",
    detail: [
      `【方針】大きさ $|\\ |$ のままでは計算できないので、2乗します。2乗すると $t$ の2次関数になり、平方完成で最小値がわかります（大きさは0以上なので、2乗が最小のとき大きさも最小）。`,
      `$|\\vec a+t\\vec b|^2=|\\vec a|^2+2t\\,\\vec a\\cdot\\vec b+t^2|\\vec b|^2=${p * p}${sgn(2 * d, "t")}+${q === 1 ? "" : q * q}t^2$。`,
      `平方完成：$${q === 1 ? "" : q * q}t^2${sgn(2 * d, "t")}+${p * p}=${q === 1 ? "" : q * q}\\left(t${d > 0 ? "+" : "-"}${ftex(fr(Math.abs(d), q * q))}\\right)^2+${p * p}-${ftex(fr(d * d, q * q))}$。`,
      `$t=${ftex(tt)}$ のとき最小で、2乗の最小値は $${p * p}-${ftex(fr(d * d, q * q))}=${ftex(fr(inner, q * q))}$。`,
      `大きさにもどすと $\\sqrt{${ftex(fr(inner, q * q))}}=${ftex(v)}$。`,
      `【図で確かめ】最小のとき $\\vec a+t\\vec b$ は $\\vec b$ と垂直です：$(\\vec a+t\\vec b)\\cdot\\vec b=${d}+${q === 1 ? "" : q * q}t=0$ からも $t=${ftex(tt)}$ が出て一致します。`,
      `【よくあるまちがい】2乗の最小値 $${ftex(fr(inner, q * q))}$ をそのまま答えてしまう（ルートを忘れる）ことです。`,
    ],
  };
});
add("x5-rootsunity", "cplx", "C", 5, "1の $n$ 乗根の積", (t, F) => {
  const n = t.ri(3, 9);
  return {
    q: `$z=\\cos\\dfrac{2\\pi}{${n}}+i\\sin\\dfrac{2\\pi}{${n}}$ のとき、$(1-z)(1-z^2)\\cdots(1-z^{${n - 1}})$ の値を求めよ。`,
    form: `$${F.n(n)}$`,
    steps: [`$1,\\ z,\\ z^2,\\ \\dots,\\ z^{${n - 1}}$ は $x^{${n}}=1$ の解`, `$x^{${n}}-1=(x-1)(x-z)\\cdots(x-z^{${n - 1}})$ より $(x-z)\\cdots(x-z^{${n - 1}})=${n === 3 ? "x^{2}+x+1" : `x^{${n - 1}}+\\cdots+x+1`}$`, `$x=1$ を代入して $${n}$`],
    point: "1の $n$ 乗根は $x^n-1=0$ の解。因数分解された形に代入する。",
    detail: [
      `【方針】$(1-z)(1-z^2)\\cdots$ を1つずつ計算するのは大変です。$z^k$ が「$x^{${n}}=1$ の解」であることに気づくと、多項式の因数分解に1を代入するだけで求まります。`,
      `ド・モアブルの定理より $(z^k)^{${n}}=\\cos2k\\pi+i\\sin2k\\pi=1$。$1,\\ z,\\ \\dots,\\ z^{${n - 1}}$ は単位円を $${n}$ 等分する異なる点なので、$x^{${n}}=1$ の $${n}$ 個の解がすべてそろっています。`,
      `よって $x^{${n}}-1=(x-1)(x-z)(x-z^2)\\cdots(x-z^{${n - 1}})$ と因数分解できます。`,
      `一方 $x^{${n}}-1=(x-1)(${n === 3 ? "x^{2}+x+1" : `x^{${n - 1}}+x^{${n - 2}}+\\cdots+x+1`})$ でもあるので、$x-1$ で割って $(x-z)\\cdots(x-z^{${n - 1}})=${n === 3 ? "x^{2}+x+1" : `x^{${n - 1}}+\\cdots+x+1`}$。`,
      `$x=1$ を代入すると、右辺は $1$ が $${n}$ 個で $${n}$。よって $(1-z)(1-z^2)\\cdots(1-z^{${n - 1}})=${n}$ です。`,
      `【確かめ】同じ考えで $n=2$ なら $z=-1$、$1-(-1)=2$ となり「答え ＝ $n$」が成り立ちます。`,
      `【よくあるまちがい】$x^{${n}}-1=(x-1)(x-z)\\cdots$ に直接 $x=1$ を入れて「$0$」と答えてしまうこと。先に $x-1$ で割っておくのがポイントです。`,
    ],
  };
});
add("x5-trigcount", "trig", "Ⅱ", 5, "三角方程式の解の個数", (t, F) => {
  const k = t.ri(-3, 3), c = t.ri(-3, 3);
  // cos2θ + k sinθ = c → 2s^2 - k s + (c-1) = 0
  const D = k * k - 8 * (c - 1);
  need(D >= 0);
  const roots = D === 0 ? [k / 4] : [(k - Math.sqrt(D)) / 4, (k + Math.sqrt(D)) / 4];
  let cnt = 0;
  for (const r of roots) {
    if (r < -1 - 1e-9 || r > 1 + 1e-9) continue;
    cnt += Math.abs(Math.abs(r) - 1) < 1e-9 ? 1 : 2;
  }
  need(cnt > 0);
  return {
    q: `$0\\le\\theta<2\\pi$ のとき、方程式 $\\cos2\\theta${sgn(k, "\\sin\\theta")}=${c}$ を満たす $\\theta$ は何個あるか。`,
    form: `$${F.n(cnt)}$ 個`,
    steps: [`$\\cos2\\theta=1-2\\sin^2\\theta$、$s=\\sin\\theta$ とおくと $2s^2${sgn(-k, "s")}${sgn(c - 1)}=0$（$-1\\le s\\le1$）`, `$s$ の解：${roots.map((r) => "$" + (+r.toFixed(3)) + "$").join("、")}`, "$-1<s<1$ の解1つにつき $\\theta$ は2個、$s=\\pm1$ なら1個 → " + `$${cnt}$ 個`],
    point: "$s=\\sin\\theta$ の値1つに対して $\\theta$ がいくつあるかを、単位円で確かめる。",
    detail: (() => {
      const sq = Number.isInteger(Math.sqrt(D));
      const exact = (sgnr) => (D === 0 ? ftex(fr(k, 4)) : sq ? ftex(fr(k + sgnr * Math.sqrt(D), 4)) : `\\dfrac{${k}${sgnr > 0 ? "+" : "-"}\\sqrt{${D}}}{4}`);
      const lines = roots.map((r, i) => {
        const ex = exact(D === 0 ? 0 : i === 0 ? -1 : 1);
        const out = r < -1 - 1e-9 || r > 1 + 1e-9, edge = Math.abs(Math.abs(r) - 1) < 1e-9;
        return `$s=${ex}${sq ? "" : `\\approx${(+r.toFixed(3))}`}$：${out ? "$-1\\le s\\le1$ の外なので $\\theta$ は $0$ 個" : edge ? `$\\sin\\theta=${Math.round(r)}$ なので $\\theta$ は $1$ 個` : "$-1<s<1$ なので $\\theta$ は $2$ 個"}`;
      });
      return [
        `【方針】$\\cos2\\theta$ と $\\sin\\theta$ がまざっているので、2倍角の公式 $\\cos2\\theta=1-2\\sin^2\\theta$ で $\\sin\\theta$ だけの式にします。そのあと「$s=\\sin\\theta$ の値1つに $\\theta$ が何個対応するか」を数えます。`,
        `$s=\\sin\\theta$ とおくと $1-2s^2${sgn(k, "s")}=${c}$、整理して $2s^2${sgn(-k, "s")}${sgn(c - 1)}=0$。ただし $-1\\le s\\le1$ です。`,
        D === 0 ? `判別式 $D=${pn(-k)}^2-8\\cdot${pn(c - 1)}=0$ なので重解です。` : `判別式 $D=${pn(-k)}^2-8\\cdot${pn(c - 1)}=${D}>0$、解の公式で $s=\\dfrac{${k}\\pm\\sqrt{${D}}}{4}$ です。`,
        ...lines,
        `合計で $${cnt}$ 個です（$0\\le\\theta<2\\pi$ では、$-1<s<1$ の値1つに $\\theta$ が2個、$s=\\pm1$ には1個ずつ対応します）。`,
        `【よくあるまちがい】$s=\\pm1$ のときも $\\theta$ を2個と数えてしまう、$-1\\le s\\le1$ の外の解を捨て忘れる、の2つ。単位円に横線を引いて交点を数えると確実です。`,
      ];
    })(),
  };
});
add("x5-ellipsemax", "fig", "C", 5, "楕円上の点で $px+qy$ の最大値", (t, F) => {
  const a = t.ri(1, 5), b = t.ri(1, 5), p = t.ri(1, 4), q = t.ri(1, 4);
  const s = Math.sqrt(p * p * a * a + q * q * b * b);
  need(Number.isInteger(s) && a !== b);
  return {
    q: `点 $(x,\\ y)$ が楕円 $\\dfrac{x^2}{${a * a}}+\\dfrac{y^2}{${b * b}}=1$ 上を動くとき、$${p === 1 ? "" : p}x+${q === 1 ? "" : q}y$ の最大値を求めよ。`,
    form: `$${F.n(s)}$`,
    steps: [`$x=${a}\\cos\\theta,\\ y=${b}\\sin\\theta$ とおく`, `$${p}x+${q}y=${q * b}\\sin\\theta+${p * a}\\cos\\theta=\\sqrt{${q * b}^2+${p * a}^2}\\sin(\\theta+\\alpha)$`, `最大値 $\\sqrt{${s * s}}=${s}$`],
    point: "楕円は $x=a\\cos\\theta,\\ y=b\\sin\\theta$ で表すと、三角関数の合成になる。",
    detail: [
      `【方針】楕円上の点は $x,\\ y$ の2つが条件でしばられています。媒介変数 $\\theta$ を使って1つの文字で表すと、三角関数の合成で最大値がわかります。`,
      `$x=${a}\\cos\\theta,\\ y=${b}\\sin\\theta$ とおくと $\\dfrac{x^2}{${a * a}}+\\dfrac{y^2}{${b * b}}=\\cos^2\\theta+\\sin^2\\theta=1$ となり、楕円上のすべての点をこの形で表せます。`,
      `$${p === 1 ? "" : p}x+${q === 1 ? "" : q}y=${p * a === 1 ? "" : p * a}\\cos\\theta+${q * b === 1 ? "" : q * b}\\sin\\theta$。`,
      `合成：$${q * b === 1 ? "" : q * b}\\sin\\theta+${p * a === 1 ? "" : p * a}\\cos\\theta=\\sqrt{${q * b}^2+${p * a}^2}\\,\\sin(\\theta+\\alpha)=\\sqrt{${s * s}}\\,\\sin(\\theta+\\alpha)$（$\\cos\\alpha=\\dfrac{${q * b}}{${s}},\\ \\sin\\alpha=\\dfrac{${p * a}}{${s}}$）。`,
      `$\\sin(\\theta+\\alpha)$ の最大値は $1$ で、$\\theta+\\alpha=\\dfrac\\pi2$ となる $\\theta$ はあるので、最大値は $\\sqrt{${s * s}}=${s}$ です。`,
      `【確かめ】$x$ だけ、$y$ だけの最大を足した $${p * a}+${q * b}=${p * a + q * b}$ より小さいはずで（$x,\\ y$ は同時には最大にならない）、$${s}<${p * a + q * b}$ でOK。`,
      `【よくあるまちがい】$x$ の最大 $${a}$ と $y$ の最大 $${b}$ を別々に代入して $${p * a + q * b}$ と答えてしまうこと。また、媒介変数を $x=${b}\\cos\\theta$ のように $a,\\ b$ を逆にしないよう注意。`,
    ],
  };
});
add("x4-absint", "integ", "Ⅱ", 4, "絶対値を含む定積分", (t, F) => {
  const a = t.ri(1, 3), m = a + t.ri(1, 3);
  // ∫_0^m |x^2 - a^2| dx = 2a^3/3 + (m^3 - a^3)/3 - a^2(m - a)
  const v = fr(2 * a ** 3 + (m ** 3 - a ** 3) - 3 * a * a * (m - a), 3);
  return {
    q: `$\\displaystyle\\int_0^{${m}}|x^2-${a * a}|\\,dx$ を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [`$0\\le x\\le${a}$ では $${a * a}-x^2$、$${a}\\le x\\le${m}$ では $x^2-${a * a}$`, `$\\displaystyle\\int_0^{${a}}(${a * a}-x^2)dx+\\int_{${a}}^{${m}}(x^2-${a * a})dx=${ftex(fr(2 * a ** 3, 3))}+${ftex(fr((m ** 3 - a ** 3) - 3 * a * a * (m - a), 3))}=${ftex(v)}$`],
    point: "絶対値の中が0になる $x$ で区間を分ける。",
    detail: [
      `【方針】絶対値はそのままでは積分できないので、中身の符号が変わる $x$ で区間を分け、それぞれ絶対値をはずします。`,
      `$x^2-${a * a}=(x+${a})(x-${a})$ は、$0\\le x\\le${a}$ で $0$ 以下、$${a}\\le x\\le${m}$ で $0$ 以上です。よって前半は $${a * a}-x^2$、後半は $x^2-${a * a}$ になります。`,
      `前半：$\\displaystyle\\int_0^{${a}}(${a * a}-x^2)dx=\\Big[${a === 1 ? "" : a * a}x-\\dfrac{x^3}{3}\\Big]_0^{${a}}=${a ** 3}-${ftex(fr(a ** 3, 3))}=${ftex(fr(2 * a ** 3, 3))}$。`,
      `後半：$\\displaystyle\\int_{${a}}^{${m}}(x^2-${a * a})dx=\\Big[\\dfrac{x^3}{3}-${a === 1 ? "" : a * a}x\\Big]_{${a}}^{${m}}=\\left(${ftex(fr(m ** 3, 3))}-${a * a * m}\\right)-\\left(${ftex(fr(a ** 3, 3))}-${a ** 3}\\right)=${ftex(fr((m ** 3 - a ** 3) - 3 * a * a * (m - a), 3))}$。`,
      `合計：$${ftex(fr(2 * a ** 3, 3))}+${ftex(fr((m ** 3 - a ** 3) - 3 * a * a * (m - a), 3))}=${ftex(v)}$。`,
      `【確かめ】絶対値の積分は「$x$ 軸より下の部分を折り返した面積」なので、必ず正になります。$${ftex(v)}>0$ でOK。`,
      `【よくあるまちがい】絶対値をはずさずに $\\displaystyle\\int_0^{${m}}(x^2-${a * a})dx=${ftex(fr(m ** 3 - 3 * a * a * m, 3))}$ と計算してしまうこと。これは下の部分を引いてしまった値です。`,
    ],
  };
});

add("x5-posineq", "num", "Ⅰ", 5, "$x\\ge0$ でつねに成り立つ不等式", (t, F) => {
  const r = t.ri(2, 5), c = r * (r - 1);
  // x^2 - 2ax + a + c > 0 が x≧0 で常に成り立つ ⇔ -c < a < r
  return {
    q: `$x\\ge0$ を満たすすべての $x$ について、不等式 $x^2-2ax+a+${c}>0$ が成り立つような定数 $a$ の値の範囲を求めよ。`,
    form: `$${F.n(-c)}<a<${F.n(r)}$`,
    steps: [`$f(x)=(x-a)^2-a^2+a+${c}$。軸 $x=a$ の位置で場合分け`, `(i) $a\\le0$ のとき、最小値 $f(0)=a+${c}>0$ より $${-c}<a\\le0$`, `(ii) $a>0$ のとき、最小値 $f(a)=-a^2+a+${c}>0$、$(a-${r})(a+${r - 1})<0$ より $0<a<${r}$`, `合わせて $${-c}<a<${r}$`],
    point: "「$x\\ge0$ でつねに正」は「$x\\ge0$ での最小値が正」。軸が範囲の中か外かで場合分け。",
    detail: [
      `【方針】「$x\\ge0$ のすべての $x$ で $f(x)>0$」は「$x\\ge0$ での $f(x)$ の最小値が正」と言いかえられます。2次関数の最小値は軸の位置で変わるので、軸 $x=a$ が $x\\ge0$ の中か外かで場合分けします。`,
      `平方完成：$f(x)=x^2-2ax+a+${c}=(x-a)^2-a^2+a+${c}$。軸は $x=a$ です。`,
      `(i) $a\\le0$ のとき：$x\\ge0$ では $f(x)$ は増加するので、最小値は $f(0)=a+${c}$。$a+${c}>0$ より $a>${-c}$。$a\\le0$ と合わせて $${-c}<a\\le0$。`,
      `(ii) $a>0$ のとき：軸が範囲の中なので最小値は $f(a)=-a^2+a+${c}$。$-a^2+a+${c}>0$ は $a^2-a-${c}<0$、因数分解して $(a-${r})(a+${r - 1})<0$、$${-(r - 1)}<a<${r}$。$a>0$ と合わせて $0<a<${r}$。`,
      `(i) と (ii) を合わせて $${-c}<a<${r}$ です。`,
      `【確かめ】$a=${r}$ では $f(${r})=-${r * r}+${r}+${c}=0$ となり「$>0$」にならないので含みません。$a=${-c}$ では $f(0)=0$ で、やはり含みません。`,
      `【よくあるまちがい】判別式 $D<0$ だけで解いて $${-(r - 1)}<a<${r}$ と答えること。軸が $x<0$ にあるときは、$D\\ge0$ でも $x\\ge0$ の部分は正になりうるので、$${-c}<a\\le${-(r - 1)}$ の部分を落としてしまいます。`,
    ],
  };
});
add("x5-expsol", "func", "Ⅱ", 5, "指数方程式が2つの解をもつ条件", (t, F) => {
  const p = t.ri(1, 3), q = t.ri(-2, 6);
  // 4^x - 2p·2^x + q = k、t=2^x>0 で t^2-2pt+q=k が t>0 に異なる2解 ⇔ q-p^2 < k < q
  return {
    q: `$x$ の方程式 $4^x-${2 * p}\\cdot2^x${sgn(q)}=k$ が異なる2つの実数解をもつような定数 $k$ の値の範囲を求めよ。`,
    form: `$${F.n(q - p * p)}<k<${F.n(q)}$`,
    steps: [`$X=2^x$ とおくと $X>0$、$X$ と $x$ は1対1に対応する`, `$y=X^2-${2 * p}X${sgn(q)}=(X-${p})^2${sgn(q - p * p)}$（$X>0$）と直線 $y=k$ が2点で交わる条件を考える`, `頂点の $y$ 座標 $${q - p * p}$ より大きく、$X=0$ のときの値 $${q}$ より小さい：$${q - p * p}<k<${q}$`],
    point: "おきかえた文字の範囲（$X>0$）と、もとの解との対応（1対1か）を必ず確かめる。",
    detail: [
      `【方針】$4^x=(2^x)^2$ なので、$X=2^x$ とおくと $X$ の2次方程式になります。ただし $X>0$ で、$X$ の値1つに $x$ が1つだけ対応することに注意します。`,
      `方程式は $X^2-${2 * p}X${sgn(q)}=k$（$X>0$）。「$x$ の解が異なる2つ」⇔「$X>0$ の範囲に $X$ の解が異なる2つ」です。`,
      `「定数 $k$ ＝ 関数」の形なので、グラフ $y=X^2-${2 * p}X${sgn(q)}$（$X>0$）と横線 $y=k$ の交点の個数で考えます。`,
      `$y=(X-${p})^2${sgn(q - p * p)}$。頂点は $(${p},\\ ${q - p * p})$ で $X>0$ の中にあり、$X\\to0$ のとき $y\\to${q}$（$X=0$ はふくまない）です。`,
      `横線が2点で交わるのは、頂点より上で、$X=0$ での値より下のとき：$${q - p * p}<k<${q}$。`,
      `【確かめ】$k=${q}$ のとき $X(X-${2 * p})=0$ で $X=0,\\ ${2 * p}$。$X=0$ は $2^x>0$ に合わないので解は1つだけになり、$k=${q}$ が入らないことが確かめられます。`,
      `【よくあるまちがい】判別式 $D>0$ だけを考えて $k>${q - p * p}$ と答えてしまうこと。$X>0$ という範囲の条件を忘れないようにしましょう。`,
    ],
  };
});

/* ---------- 外から使う ---------- */
export const MATH2_TYPES = T;
const hashStr = (str) => { let x = 5381; for (const ch of str) x = (Math.imul(x, 33) + ch.codePointAt(0)) | 0; return "h" + (x >>> 0).toString(36) + str.length; };
const cache = new Map();
export function makeProblem2(id, seed) {
  const key = `${id}:${seed}`;
  if (cache.has(key)) return cache.get(key);
  const tpl = T.find((x) => x.id === id);
  if (!tpl) return null;
  for (let k = 0; k < 400; k++) {
    const r = rng((seed + k * 7919) >>> 0);
    const t = { rand: r, ri: (a, b) => a + Math.floor(r() * (b - a + 1)), pick: (arr) => arr[Math.floor(r() * arr.length)] };
    const F = new Form();
    try {
      const out = tpl.gen(t, F);
      const p = { id, seed, lv: tpl.lv, title: tpl.title, ...out, labels: Object.keys(F.ans), key: F.ans, opts: {}, sig: hashStr(out.q + out.form) };
      cache.set(key, p);
      return p;
    } catch (e) { if (!(e instanceof Retry)) throw e; }
  }
  throw new Error("問題を作れませんでした: " + id);
}
