// 日々トレ（juken_app/app/lib）からコピー。直すときは元を直して tools/hibi/sync.mjs を動かす
// 数学の応用パターン（数と式・関数・三角関数・図形・ベクトル・数列・微分・積分・確率・整数・複素数平面）。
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

/* ================= 数と式 ================= */
add("x7-symroot", "num", "Ⅱ", 3, "解と係数の関係と対称式", (t, F) => {
  const s = t.ri(-5, 5), p = t.pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
  need(s !== 0);
  const A = s ** 3 - 3 * p * s, S2 = s * s - 2 * p, B = fr(S2, p);
  return {
    q: `2次方程式 $${P([[1, "x^2"], [-s, "x"], [p, ""]])}=0$ の2つの解を $\\alpha,\\ \\beta$ とする。$\\alpha^3+\\beta^3$ と $\\dfrac{\\beta}{\\alpha}+\\dfrac{\\alpha}{\\beta}$ の値を求めよ。`,
    form: `$\\alpha^3+\\beta^3=${F.n(A)}$、$\\dfrac{\\beta}{\\alpha}+\\dfrac{\\alpha}{\\beta}=${F.f(B)}$`,
    steps: [
      `解と係数の関係より $\\alpha+\\beta=${s}$、$\\alpha\\beta=${p}$`,
      `$\\alpha^3+\\beta^3=(\\alpha+\\beta)^3-3\\alpha\\beta(\\alpha+\\beta)=${pa(s)}^3-3\\cdot${pa(p)}\\cdot${pa(s)}=${A}$`,
      `$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${s * s}-${pa(2 * p)}=${S2}$`,
      `$\\dfrac{\\beta}{\\alpha}+\\dfrac{\\alpha}{\\beta}=\\dfrac{\\alpha^2+\\beta^2}{\\alpha\\beta}=\\dfrac{${S2}}{${pa(p)}}=${ftex(B)}$`,
    ],
    point: "解そのものを求めず、和 $\\alpha+\\beta$ と積 $\\alpha\\beta$ で表す。分数の式は通分して $\\alpha^2+\\beta^2$ の形にする。",
    v: { s, p },
  };
});

add("x7-remsq", "num", "Ⅱ", 4, "2乗の式をふくむ割り算の余り", (t, F) => {
  const a = t.ri(-3, 3), b = t.ri(-3, 3);
  need(a !== b);
  const p = t.pick([-4, -3, -2, -1, 1, 2, 3, 4]), q = t.ri(-6, 6), k = t.pick([-3, -2, -1, 1, 2, 3]);
  const r = k * (b - a) ** 2 + p * b + q;
  const A = k, B = -2 * a * k + p, Cc = k * a * a + q;
  const sqA = a === 0 ? "x^2" : `(${xm(a)})^2`, lb = b === 0 ? "x" : `(${xm(b)})`;
  const rem = P([[p, "x"], [q, ""]]);
  return {
    q: `整式 $P(x)$ を $${sqA}$ で割ると余りが $${rem}$ であり、$${xm(b)}$ で割ると余りが $${r}$ である。$P(x)$ を $${sqA}${lb}$ で割ったときの余りを求めよ。`,
    form: `$${F.n(A)}x^2+(${F.n(B)})x+(${F.n(Cc)})$`,
    steps: [
      `3次式で割った余りは2次以下。$P(x)=${sqA}${lb}Q(x)+R(x)$ とおく`,
      `$P(x)$ を $${sqA}$ で割った余りは、$R(x)$ を $${sqA}$ で割った余りと同じ $${rem}$。よって $R(x)=k${sqA}${jn(rem)}$ とおける`,
      `$P(${b})=${r}$ より $k\\cdot${pa(b - a)}^2+${pa(p)}\\cdot${pa(b)}+${pa(q)}=${r}$、$${P([[(b - a) ** 2, "k"]])}=${r - p * b - q}$ なので $k=${k}$`,
      `$R(x)=${cf(k)}${sqA}${jn(rem)}=${P([[A, "x^2"], [B, "x"], [Cc, ""]])}$`,
    ],
    point: "余りを $ax^2+bx+c$ とおくより、「$(x-a)^2$ で割った余り」をそのまま使って $k(x-a)^2+px+q$ とおくと文字が1つですむ。",
    detail: [
      `方針：割る式が3次なので余りは2次以下。ただし文字を3つおくと連立が重くなるので、わかっている「$${sqA}$ で割った余り」を形に組みこみ、未知数を1つにする。`,
      `理由：$P(x)=${sqA}${lb}Q(x)+R(x)$ の右辺の第1項は $${sqA}$ で割り切れる。だから $P(x)$ と $R(x)$ は、$${sqA}$ で割った余りが同じになる。`,
      `$R(x)$ は2次以下なので、$${sqA}$ で割ると商は定数 $k$。よって $R(x)=k${sqA}${jn(rem)}$ と書ける。`,
      `残りの条件：剰余の定理より $P(${b})=${r}$。第1項は $x=${b}$ で $0$ になるので $R(${b})=${r}$。`,
      `代入：$k\\cdot${pa(b - a)}^2+${pa(p)}\\cdot${pa(b)}+${pa(q)}=${r}$ → $${P([[(b - a) ** 2, "k"], [p * b + q, ""]])}=${r}$ → $k=${k}$。`,
      `展開：$${cf(k)}${sqA}${jn(rem)}=${P([[A, "x^2"], [B, "x"], [Cc, ""]])}$。`,
      `確かめ：$x=${b}$ を代入すると $${A}\\cdot${pa(b)}^2+${pa(B)}\\cdot${pa(b)}${sg(Cc)}=${A * b * b + B * b + Cc}$ で、余り $${r}$ と一致する。`,
      `よくあるまちがい：$${sqA}$ で割った余りの条件を「$P(${a})=${p * a + q}$」の1本だけにしてしまう。2乗で割った余りは、値と傾き（微分）の2つの情報をもっている。`,
    ],
    v: { a, b, p, q, r },
  };
});

/* ================= 関数とグラフ ================= */
add("x7-logquad", "func", "Ⅱ", 3, "対数をおきかえた2次関数の最大・最小", (t, F) => {
  const B = t.pick([2, 3]), m = t.ri(1, 2), n = t.ri(1, B === 2 ? 3 : 2);
  const a = t.ri(-m + 1, n - 1), c = t.ri(-5, 5);
  need(a !== 0 && a + m !== n - a);
  const f = (x) => x * x - 2 * a * x + c;
  const far = a + m > n - a ? -m : n, M = f(far), mn = c - a * a;
  const xM = far < 0 ? fr(1, B ** m) : fi(B ** n), xm0 = a < 0 ? fr(1, B ** -a) : fi(B ** a);
  const L = `\\log_{${B}} x`;
  return {
    q: `$\\dfrac{1}{${B ** m}}\\le x\\le ${B ** n}$ のとき、関数 $y=(${L})^2${-2 * a > 0 ? "+" : "-"}${Math.abs(2 * a)}${L}${sg(c)}$ の最大値と最小値、およびそのときの $x$ の値を求めよ。`,
    form: `最大値 $${F.n(M)}$（$x=${F.f(xM)}$）、最小値 $${F.n(mn)}$（$x=${F.f(xm0)}$）`,
    steps: [
      `$t=${L}$ とおくと、$\\dfrac{1}{${B ** m}}\\le x\\le ${B ** n}$ より $${-m}\\le t\\le ${n}$`,
      `$y=t^2${sv(-2 * a, "t")}${sg(c)}=(${xm(a, "t")})^2${sg(mn)}$`,
      `軸 $t=${a}$ は範囲内なので、最小値は $t=${a}$ のとき $${mn}$。このとき $x=${a === 1 ? "" : `${pw(B, a)}=`}${ftex(xm0)}$`,
      `軸から遠いはしは $t=${far}$ なので、最大値は $${M}$。このとき $x=${far === 1 ? "" : `${pw(B, far)}=`}${ftex(xM)}$`,
    ],
    point: "おきかえたら、まず新しい文字 $t$ の範囲を出す。答えは $t$ ではなく $x$ にもどして書く。",
    v: { B, m, n, a, c },
  };
});

add("x7-rootsrange", "func", "Ⅰ", 4, "2次方程式の解の配置", (t, F) => {
  const kind = t.pick(["both", "above"]);
  const p = t.ri(1, 4), s = t.ri(p + 1, p + 4), q = t.ri(s + 1, s + 4);
  const g = (x) => fr(x * x + s * s, 2 * x);
  const gp = g(p), gq = g(q);
  const hi = kind === "both" ? (fcmp(gp, gq) < 0 ? gp : gq) : gp, lo = fi(s);
  const where = kind === "both" ? `$${p}<x<${q}$ の範囲に` : `ともに $${p}$ より大きい`;
  const cond = kind === "both"
    ? [`判別式 $\\dfrac{D}{4}=a^2-${s * s}>0$`, `軸 $x=a$ について $${p}<a<${q}$`, `$f(${p})=${p * p + s * s}-${2 * p}a>0$`, `$f(${q})=${q * q + s * s}-${2 * q}a>0$`]
    : [`判別式 $\\dfrac{D}{4}=a^2-${s * s}>0$`, `軸 $x=a$ について $a>${p}$`, `$f(${p})=${p * p + s * s}-${2 * p}a>0$`];
  return {
    q: `$x$ の2次方程式 $x^2-2ax+${s * s}=0$ が${where}異なる2つの実数解をもつような、定数 $a$ の値の範囲を求めよ。`,
    form: `$${F.f(lo)}<a<${F.f(hi)}$`,
    steps: [
      `$f(x)=x^2-2ax+${s * s}$ とおく。グラフが下に凸なので、次の条件を全部満たせばよい`,
      ...cond,
      `判別式から $a<${-s}$ または $a>${s}$、軸の条件と合わせて $a>${s}$`,
      kind === "both" ? `$f(${p})>0$ から $a<${ftex(gp)}$、$f(${q})>0$ から $a<${ftex(gq)}$` : `$f(${p})>0$ から $a<${ftex(gp)}$`,
      `共通部分は $${s}<a<${ftex(hi)}$`,
    ],
    point: "解の配置は「判別式・軸・はしの値」の3つで考える。グラフをかいて、どれが必要か確かめる。",
    detail: [
      `方針：解を直接求めず、$y=f(x)=x^2-2ax+${s * s}$ のグラフが $x$ 軸と${kind === "both" ? `$${p}<x<${q}$ の中で` : `$x>${p}$ の部分で`}2回交わる条件を、グラフの形から立てる。`,
      `理由：下に凸の放物線が${kind === "both" ? "区間の中で" : "ある値より右で"}2回 $x$ 軸と交わるには、①頂点が $x$ 軸より下（判別式が正）、②軸が${kind === "both" ? "区間の中" : `$x=${p}$ より右`}、③${kind === "both" ? "両はし" : "はし $x=" + p + "$"}で $f$ が正、が必要で、これがそろえば十分。`,
      `①：$\\dfrac{D}{4}=a^2-${s * s}>0$ より $a<${-s}$ または $a>${s}$。`,
      `②：軸は $x=a$ なので ${kind === "both" ? `$${p}<a<${q}$` : `$a>${p}$`}。①と合わせると $a>${s}$（$${s}>${p}$ に注意）。`,
      `③：$f(${p})=${p * p}-${2 * p}a+${s * s}>0$ より $a<\\dfrac{${p * p + s * s}}{${2 * p}}=${ftex(gp)}$。${kind === "both" ? `$f(${q})=${q * q}-${2 * q}a+${s * s}>0$ より $a<\\dfrac{${q * q + s * s}}{${2 * q}}=${ftex(gq)}$。` : ""}`,
      `まとめ：$${s}<a<${ftex(hi)}$。`,
      `確かめ：たとえば $a$ をこの範囲の中の値にすると、2つの解 $a\\pm\\sqrt{a^2-${s * s}}$ はどちらも${kind === "both" ? "区間の中" : `$${p}$ より大きい`}。はしの $a=${s}$ では重解になり「異なる2つ」にならない。`,
      `よくあるまちがい：判別式だけで $a>${s}$ として終わる。または、はしの値 $f(${p})>0$ を忘れ、片方の解が $${p}$ 以下になる場合をふくめてしまう。`,
    ],
    v: { kind, p, q, s },
  };
});

/* ================= 三角関数 ================= */
add("x7-sinpcos", "trig", "Ⅱ", 4, "sinθ+cosθ のおきかえ", (t, F) => {
  const h = t.ri(1, 3), m = t.pick([1, -1]) * t.ri(1, Math.floor(2 * Math.SQRT2 * h)), c = t.ri(-4, 4);
  need(h + c !== 0);
  const mn = fr(4 * h * (c - h) - m * m, 4 * h), am = Math.abs(m);
  const y = `${2 * h}\\sin\\theta\\cos\\theta${m > 0 ? "+" : "-"}${am === 1 ? "" : am}(\\sin\\theta+\\cos\\theta)${sg(c)}`;
  const t0 = fr(-m, 2 * h);
  return {
    q: `$0\\le\\theta<2\\pi$ のとき、関数 $y=${y}$ の最大値と最小値を求めよ。`,
    form: `最大値 $${F.n(h + c)}+${F.n(am)}\\sqrt{2}$、最小値 $${F.f(mn)}$`,
    steps: [
      `$t=\\sin\\theta+\\cos\\theta=\\sqrt{2}\\sin\\left(\\theta+\\dfrac{\\pi}{4}\\right)$ とおくと $-\\sqrt{2}\\le t\\le\\sqrt{2}$`,
      `$t^2=1+2\\sin\\theta\\cos\\theta$ より $${2 * h}\\sin\\theta\\cos\\theta=${h}(t^2-1)$`,
      `$y=${P([[h, "t^2"], [m, "t"], [c - h, ""]])}=${h === 1 ? "" : h}\\left(t${t0[0] < 0 ? "-" : "+"}${ftex([Math.abs(t0[0]), t0[1]])}\\right)^2${mn[0] ? (mn[0] < 0 ? "-" : "+") + ftex([Math.abs(mn[0]), mn[1]]) : ""}$`,
      `軸 $t=${ftex(t0)}$ は範囲内なので最小値 $${ftex(mn)}$`,
      `軸から遠いはし $t=${m > 0 ? "" : "-"}\\sqrt{2}$ で最大：$${h}\\cdot2${m > 0 ? "+" : "-"}${am}\\cdot(${m > 0 ? "" : "-"}\\sqrt{2})${sg(c - h)}=${h + c}+${am}\\sqrt{2}$`,
    ],
    point: "$\\sin\\theta+\\cos\\theta=t$ とおくと $\\sin\\theta\\cos\\theta=\\dfrac{t^2-1}{2}$。$t$ の範囲は合成で $-\\sqrt2\\le t\\le\\sqrt2$。",
    detail: [
      `方針：$\\sin\\theta\\cos\\theta$ と $\\sin\\theta+\\cos\\theta$ が両方ある式は、$t=\\sin\\theta+\\cos\\theta$ とおくと $t$ の2次関数になる。`,
      `理由：$t^2=\\sin^2\\theta+2\\sin\\theta\\cos\\theta+\\cos^2\\theta=1+2\\sin\\theta\\cos\\theta$ なので、$\\sin\\theta\\cos\\theta=\\dfrac{t^2-1}{2}$ と $t$ だけで書ける。`,
      `$t$ の範囲：合成して $t=\\sqrt{2}\\sin\\left(\\theta+\\dfrac{\\pi}{4}\\right)$。$\\theta$ が1周するので $-\\sqrt{2}\\le t\\le\\sqrt{2}$。`,
      `代入：$y=${h}(t^2-1)${m > 0 ? "+" : "-"}${am === 1 ? "" : am}t${sg(c)}=${P([[h, "t^2"], [m, "t"], [c - h, ""]])}$。`,
      `平方完成：軸は $t=${ftex(t0)}$。$|${ftex(t0)}|\\le\\sqrt{2}$ なので軸は範囲内で、最小値は $${ftex(mn)}$。`,
      `最大値：下に凸なので軸から遠いはし $t=${m > 0 ? "" : "-"}\\sqrt{2}$ で最大。$${h}\\cdot2+${am}\\sqrt{2}${sg(c - h)}=${h + c}+${am}\\sqrt{2}$。`,
      `確かめ：$t=${m > 0 ? "" : "-"}\\sqrt2$ は $\\theta=${m > 0 ? "\\dfrac{\\pi}{4}" : "\\dfrac{5}{4}\\pi"}$ のときで、このとき $\\sin\\theta\\cos\\theta=\\dfrac12$。もとの式に入れても同じ値になる。`,
      `よくあるまちがい：$t$ の範囲を $-1\\le t\\le1$ や $-2\\le t\\le2$ としてしまう。また $\\sin\\theta\\cos\\theta=t^2-1$（$\\dfrac12$ を忘れる）。`,
    ],
    v: { h, m, c },
  };
});

add("x7-trigineq", "trig", "Ⅱ", 4, "2次式になる三角不等式", (t, F) => {
  const fn = t.pick(["cos", "sin"]), u = fn === "cos" ? "sin" : "cos";
  const c2 = fn === "cos" ? t.pick([-1, 0, 1]) : t.pick([0, 1]); // c2 = 2c
  const d = t.pick([2, 3, -2, -3]);
  const wantLess = fn === "cos";
  const fLess = (d > 1) !== wantLess; // f(t)<0 が目的の不等式か
  const B1 = -(c2 + 2 * d), C1 = c2 * d;
  const th1 = fn === "cos" ? { "-1": 120, 0: 90, 1: 60 }[c2] : { 0: 0, 1: 30 }[c2];
  const lo = th1, hi = fn === "cos" ? 360 - th1 : 180 - th1;
  const fT = `\\${fn}\\theta`, uT = `\\${u}\\theta`;
  const shown = `${P([[2, `\\${u}^2\\theta`], [-B1, fT], [-(C1 + 2), ""]])}${fLess ? ">" : "<"}0`;
  const orig = `${P([[2, `\\${fn}^2\\theta`], [B1, fT], [C1, ""]])}${fLess ? "<" : ">"}0`;
  const fac = `${c2 ? `(2${fT}${sg(-c2)})` : `2${fT}`}(${fT}${sg(-d)})`;
  const cT = ftex(fr(c2, 2));
  const res = wantLess ? `${fT}<${cT}` : `${fT}>${cT}`;
  return {
    q: `$0^\\circ\\le\\theta<360^\\circ$ のとき、不等式 $${shown}$ を解け。`,
    form: `$${F.n(lo)}^\\circ<\\theta<${F.n(hi)}^\\circ$`,
    steps: [
      `$\\${u}^2\\theta=1-\\${fn}^2\\theta$ を代入して $${fT}$ だけの式にする：$${orig}$`,
      `因数分解：$${fac}${fLess ? "<" : ">"}0$`,
      `$-1\\le${fT}\\le1$ より $${fT}${sg(-d)}${d > 0 ? "<" : ">"}0$。よって $${res}$`,
      `単位円で読むと $${lo}^\\circ<\\theta<${hi}^\\circ$`,
    ],
    point: "$\\sin^2\\theta+\\cos^2\\theta=1$ で1種類の三角関数にそろえ、2次不等式として解く。範囲 $-1\\le t\\le1$ で符号が決まる因数に注意。",
    detail: [
      `方針：$\\sin$ と $\\cos$ がまざっているので、2乗の項を $\\sin^2\\theta+\\cos^2\\theta=1$ で書きかえ、$${fT}$ だけの2次不等式にする。`,
      `書きかえ：$2\\${u}^2\\theta=2-2\\${fn}^2\\theta$ を代入して整理し、両辺に $-1$ を掛ける（向きが変わる）と $${orig}$。`,
      `因数分解：$${fac}${fLess ? "<" : ">"}0$。`,
      `理由：$-1\\le${fT}\\le1$ なので、$${fT}${sg(-d)}$ はつねに${d > 0 ? "負" : "正"}。この因数で割ると${(d > 0) ? "向きが変わり" : "向きはそのままで"}、$${c2 ? `2${fT}${sg(-c2)}` : `2${fT}`}${wantLess ? "<" : ">"}0$。`,
      `つまり $${res}$。単位円で $${fn === "cos" ? "x" : "y"}$ 座標が $${cT}$ ${wantLess ? "より小さい" : "より大きい"}部分を読むと、$${lo}^\\circ<\\theta<${hi}^\\circ$。`,
      `確かめ：$\\theta=${(lo + hi) / 2}^\\circ$ をもとの不等式に入れると成り立ち、$\\theta=${lo}^\\circ$ では左辺が $0$ になって成り立たない（等号なし）。`,
      `よくあるまちがい：$-1$ を掛けたときに不等号の向きを変え忘れる。また、$${fT}=${d}$ のような範囲外の値を答えに入れてしまう。`,
    ],
    v: { fn, B1, C1, fLess },
  };
});

/* ================= 図形 ================= */
const E120 = [[3, 5, 7], [7, 8, 13], [5, 16, 19], [11, 24, 31], [7, 33, 37]];
add("x7-bisect120", "fig", "Ⅰ", 4, "120°の三角形と角の二等分線", (t, F) => {
  const [b0, c0, a0] = t.pick(E120), k = t.pick([1, 1, 2]);
  need(a0 * k <= 40);
  let b = b0 * k, c = c0 * k;
  if (t.ri(0, 1)) [b, c] = [c, b];
  const a = a0 * k, AD = fr(b * c, b + c), BD = fr(a * c, b + c);
  return {
    q: `$\\triangle\\mathrm{ABC}$ において $\\mathrm{AB}=${c}$、$\\mathrm{AC}=${b}$、$\\angle\\mathrm{BAC}=120^\\circ$ とする。$\\angle\\mathrm{BAC}$ の二等分線と辺 $\\mathrm{BC}$ の交点を $\\mathrm{D}$ とするとき、$\\mathrm{BC}$、$\\mathrm{AD}$、$\\mathrm{BD}$ の長さを求めよ。`,
    form: `$\\mathrm{BC}=${F.n(a)}$、$\\mathrm{AD}=${F.f(AD)}$、$\\mathrm{BD}=${F.f(BD)}$`,
    steps: [
      `余弦定理：$\\mathrm{BC}^2=${c}^2+${b}^2-2\\cdot${c}\\cdot${b}\\cos120^\\circ=${c * c + b * b + b * c}$ より $\\mathrm{BC}=${a}$`,
      `面積で考える：$\\triangle\\mathrm{ABC}=\\triangle\\mathrm{ABD}+\\triangle\\mathrm{ADC}$`,
      `$\\dfrac12\\cdot${c}\\cdot${b}\\sin120^\\circ=\\dfrac12\\cdot${c}\\cdot\\mathrm{AD}\\sin60^\\circ+\\dfrac12\\cdot${b}\\cdot\\mathrm{AD}\\sin60^\\circ$ より $\\mathrm{AD}=\\dfrac{${b * c}}{${b + c}}${AD[1] === b + c ? "" : `=${ftex(AD)}`}$`,
      `角の二等分線の性質：$\\mathrm{BD}:\\mathrm{DC}=\\mathrm{AB}:\\mathrm{AC}=${c}:${b}$ なので $\\mathrm{BD}=${a}\\cdot\\dfrac{${c}}{${b + c}}=${ftex(BD)}$`,
    ],
    point: "二等分線の長さは「面積を2つに分ける」式で出す。$120^\\circ$ を二等分すると $60^\\circ$ で、$\\sin120^\\circ=\\sin60^\\circ$ が消える。",
    detail: [
      `方針：$\\mathrm{BC}$ は余弦定理、$\\mathrm{AD}$ は面積の分割、$\\mathrm{BD}$ は角の二等分線の比で、それぞれ1本の式で出す。`,
      `$\\mathrm{BC}$：$\\cos120^\\circ=-\\dfrac12$ なので $\\mathrm{BC}^2=${c * c}+${b * b}+${b * c}=${a * a}$、$\\mathrm{BC}=${a}$。`,
      `$\\mathrm{AD}$ の理由：$\\mathrm{AD}$ は $\\triangle\\mathrm{ABC}$ を2つの三角形に分け、どちらも $\\mathrm{A}$ の角が $60^\\circ$。面積の和が全体に等しい。`,
      `式：$\\dfrac12\\cdot${c * b}\\cdot\\dfrac{\\sqrt3}{2}=\\dfrac12(${c}+${b})\\mathrm{AD}\\cdot\\dfrac{\\sqrt3}{2}$。両辺の $\\dfrac{\\sqrt3}{4}$ を消して $${b * c}=${b + c}\\,\\mathrm{AD}$、$\\mathrm{AD}=${ftex(AD)}$。`,
      `$\\mathrm{BD}$：二等分線は向かいの辺を $\\mathrm{AB}:\\mathrm{AC}=${c}:${b}$ に分ける。$\\mathrm{BD}=${a}\\times\\dfrac{${c}}{${b + c}}=${ftex(BD)}$。`,
      `確かめ：$\\mathrm{DC}=${a}-${ftex(BD)}=${ftex(fsub(fi(a), BD))}$ で、$\\mathrm{BD}:\\mathrm{DC}=${c}:${b}$ になっている。`,
      `よくあるまちがい：$\\cos120^\\circ$ を $+\\dfrac12$ として $\\mathrm{BC}^2=${c * c + b * b - b * c}$ にしてしまう。また、$\\mathrm{BD}:\\mathrm{DC}$ の比を $\\mathrm{AC}:\\mathrm{AB}$ と逆にする。`,
    ],
    v: { b, c },
  };
});

add("x7-cyclic", "fig", "Ⅰ", 4, "円に内接する四角形", (t, F) => {
  const a = t.ri(2, 8), b = t.ri(2, 8), c = t.ri(2, 8), d = t.ri(2, 8);
  const num = a * a + b * b - c * c - d * d, den = 2 * (a * b + c * d);
  need(num !== 0 && Math.abs(num) < den && a * b !== c * d);
  const cosB = fr(num, den), AC2 = fsub(fi(a * a + b * b), fmul(fi(2 * a * b), cosB)), ratio = fr(a * b, c * d);
  return {
    q: `円に内接する四角形 $\\mathrm{ABCD}$ において、$\\mathrm{AB}=${a}$、$\\mathrm{BC}=${b}$、$\\mathrm{CD}=${c}$、$\\mathrm{DA}=${d}$ である。$\\cos\\angle\\mathrm{ABC}$、$\\mathrm{AC}^2$ の値と、$\\triangle\\mathrm{ABC}$ の面積が $\\triangle\\mathrm{ACD}$ の面積の何倍かを求めよ。`,
    form: `$\\cos\\angle\\mathrm{ABC}=${F.f(cosB)}$、$\\mathrm{AC}^2=${F.f(AC2)}$、$${F.f(ratio)}$ 倍`,
    steps: [
      `円に内接するので $\\angle\\mathrm{ABC}+\\angle\\mathrm{CDA}=180^\\circ$、$\\cos\\angle\\mathrm{CDA}=-\\cos\\angle\\mathrm{ABC}$`,
      `$\\cos\\angle\\mathrm{ABC}=x$ として、2つの三角形で余弦定理：$${a * a + b * b}-${2 * a * b}x=${c * c + d * d}+${2 * c * d}x$`,
      `$${den}x=${num}$ より $x=${ftex(cosB)}$、$\\mathrm{AC}^2=${a * a + b * b}-${2 * a * b}\\cdot${fpa(cosB)}=${ftex(AC2)}$`,
      `$\\sin\\angle\\mathrm{CDA}=\\sin\\angle\\mathrm{ABC}$ なので、面積の比は $\\dfrac12\\cdot${a}\\cdot${b}:\\dfrac12\\cdot${c}\\cdot${d}=${a * b}:${c * d}$。$${ftex(ratio)}$ 倍`,
    ],
    point: "内接四角形は向かい合う角の和が $180^\\circ$。$\\cos$ は符号が逆、$\\sin$ は等しい。",
    detail: [
      `方針：対角線 $\\mathrm{AC}$ を2つの三角形で共有させ、余弦定理を2回使って $\\mathrm{AC}^2$ を等しいとおく。`,
      `理由：円に内接する四角形の向かい合う角は和が $180^\\circ$。だから $\\cos\\angle\\mathrm{CDA}=\\cos(180^\\circ-\\angle\\mathrm{ABC})=-\\cos\\angle\\mathrm{ABC}$ となり、未知数が $\\cos\\angle\\mathrm{ABC}$ の1つだけになる。`,
      `$\\triangle\\mathrm{ABC}$：$\\mathrm{AC}^2=${a}^2+${b}^2-2\\cdot${a}\\cdot${b}x=${a * a + b * b}-${2 * a * b}x$。`,
      `$\\triangle\\mathrm{ACD}$：$\\mathrm{AC}^2=${c}^2+${d}^2+2\\cdot${c}\\cdot${d}x=${c * c + d * d}+${2 * c * d}x$。`,
      `等しいとおいて $${den}x=${num}$、$x=${ftex(cosB)}$。代入して $\\mathrm{AC}^2=${ftex(AC2)}$。`,
      `面積：$\\triangle\\mathrm{ABC}=\\dfrac12\\cdot${a * b}\\sin B$、$\\triangle\\mathrm{ACD}=\\dfrac12\\cdot${c * d}\\sin D$、$\\sin D=\\sin B$ なので比は $${a * b}:${c * d}$。`,
      `確かめ：$\\triangle\\mathrm{ACD}$ の式に $x$ を入れても $${c * c + d * d}+${2 * c * d}\\cdot${fpa(cosB)}=${ftex(AC2)}$ で同じになる。`,
      `よくあるまちがい：$\\cos\\angle\\mathrm{CDA}=\\cos\\angle\\mathrm{ABC}$ と符号をそのままにしてしまう。面積比で $\\sin$ の値をわざわざ求めて計算をふやす。`,
    ],
    v: { a, b, c, d },
  };
});

/* ================= ベクトル ================= */
add("x7-vecinter", "vec", "C", 4, "2直線の交点の位置ベクトル", (t, F) => {
  const m1 = t.ri(1, 4), n1 = t.ri(1, 4), m2 = t.ri(1, 4), n2 = t.ri(1, 4);
  need(gcd(m1, n1) === 1 && gcd(m2, n2) === 1);
  const p = fr(m1, m1 + n1), q = fr(m2, m2 + n2);
  const s = fdiv(fsub(fi(1), p), fsub(fi(1), fmul(p, q)));
  const x = fsub(fi(1), s), y = fmul(s, q);
  const g = gcd(s[0], s[1] - s[0]), r1 = s[0] / g, r2 = (s[1] - s[0]) / g;
  const tt = fsub(fi(1), y);
  return {
    q: `$\\triangle\\mathrm{OAB}$ において、辺 $\\mathrm{OA}$ を $${m1}:${n1}$ に内分する点を $\\mathrm{C}$、辺 $\\mathrm{OB}$ を $${m2}:${n2}$ に内分する点を $\\mathrm{D}$ とし、線分 $\\mathrm{AD}$ と $\\mathrm{BC}$ の交点を $\\mathrm{P}$ とする。$\\overrightarrow{\\mathrm{OA}}=\\vec{a}$、$\\overrightarrow{\\mathrm{OB}}=\\vec{b}$ とするとき、$\\overrightarrow{\\mathrm{OP}}$ を $\\vec{a},\\ \\vec{b}$ で表し、$\\mathrm{AP}:\\mathrm{PD}$ を求めよ。`,
    form: `$\\overrightarrow{\\mathrm{OP}}=${F.f(x)}\\vec{a}+${F.f(y)}\\vec{b}$、$\\mathrm{AP}:\\mathrm{PD}=${F.n(r1)}:${F.n(r2)}$`,
    steps: [
      `$\\mathrm{AP}:\\mathrm{PD}=s:(1-s)$ とすると $\\overrightarrow{\\mathrm{OP}}=(1-s)\\vec{a}+s\\cdot${ftex(q)}\\vec{b}$`,
      `$\\mathrm{BP}:\\mathrm{PC}=t:(1-t)$ とすると $\\overrightarrow{\\mathrm{OP}}=t\\cdot${ftex(p)}\\vec{a}+(1-t)\\vec{b}$`,
      `$\\vec{a},\\ \\vec{b}$ は1次独立なので $1-s=${ftex(p)}t$、$${ftex(q)}s=1-t$`,
      `解くと $s=${ftex(s)}$、$t=${ftex(tt)}$。よって $\\overrightarrow{\\mathrm{OP}}=${ftex(x)}\\vec{a}+${ftex(y)}\\vec{b}$、$\\mathrm{AP}:\\mathrm{PD}=${r1}:${r2}$`,
    ],
    point: "交点は「2通りに表して係数比較」。$\\vec a,\\ \\vec b$ が1次独立（平行でなく $\\vec 0$ でない）であることを書いてから比べる。",
    detail: [
      `方針：P は AD 上にも BC 上にもある。それぞれの線分上の点として $\\overrightarrow{\\mathrm{OP}}$ を2通りに表し、$\\vec a,\\ \\vec b$ の係数を比べる。`,
      `まず $\\overrightarrow{\\mathrm{OC}}=${ftex(p)}\\vec{a}$、$\\overrightarrow{\\mathrm{OD}}=${ftex(q)}\\vec{b}$。`,
      `AD 上：$\\overrightarrow{\\mathrm{OP}}=(1-s)\\overrightarrow{\\mathrm{OA}}+s\\overrightarrow{\\mathrm{OD}}=(1-s)\\vec{a}+${ftex(q)}s\\vec{b}$。BC 上：$\\overrightarrow{\\mathrm{OP}}=${ftex(p)}t\\vec{a}+(1-t)\\vec{b}$。`,
      `理由：$\\vec a,\\ \\vec b$ は平行でなく $\\vec 0$ でもないので、$x\\vec a+y\\vec b$ の表し方は1通り。だから係数どうしが等しい。`,
      `連立：$1-s=${ftex(p)}t$、$${ftex(q)}s=1-t$。2つ目から $t=1-${ftex(q)}s$ を1つ目に代入すると $1-s=${ftex(p)}-${ftex(fmul(p, q))}s$、$s=${ftex(s)}$。`,
      `答え：$\\overrightarrow{\\mathrm{OP}}=${ftex(x)}\\vec{a}+${ftex(y)}\\vec{b}$。$\\mathrm{AP}:\\mathrm{PD}=s:(1-s)=${r1}:${r2}$。`,
      `確かめ：$t=${ftex(tt)}$ を BC の式に入れると $${ftex(p)}\\cdot${ftex(tt)}=${ftex(x)}$、$1-${ftex(tt)}=${ftex(y)}$ で一致する。`,
      `よくあるまちがい：$\\mathrm{AP}:\\mathrm{PD}=s:(1-s)$ のとき、$\\overrightarrow{\\mathrm{OP}}=s\\vec a+\\cdots$ と係数を逆につけてしまう（A に近いほど $\\vec a$ の係数が大きい）。`,
    ],
    v: { p, q },
  };
});

add("x7-spacefoot", "vec", "C", 5, "空間で原点から平面に下ろした垂線の足", (t, F) => {
  const pv = t.ri(-3, 3), qv = t.ri(-3, 3), rv = t.pick([-3, -2, -1, 1, 2, 3]);
  const N = pv * pv + qv * qv + rv * rv;
  need(N <= 22 && (pv !== 0 || qv !== 0));
  const A = [t.ri(-3, 3), t.ri(-3, 3), t.ri(-3, 3)];
  const d = pv * A[0] + qv * A[1] + rv * A[2];
  need(d !== 0);
  const u = [0, rv, -qv], w = [-rv, 0, pv];
  const Bp = A.map((x, i) => x + u[i]), Cp = A.map((x, i) => x + w[i]);
  need([...Bp, ...Cp].every((x) => Math.abs(x) <= 6));
  const H = [pv, qv, rv].map((x) => fr(d * x, N));
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const uu = dot(u, u), uw = dot(u, w), ww = dot(w, w), r1 = -dot(A, u), r2 = -dot(A, w), det = uu * ww - uw * uw;
  const s = fr(r1 * ww - r2 * uw, det), tt = fr(uu * r2 - uw * r1, det);
  const pt = (X) => `(${X.join(",\\ ")})`;
  const vt = (X) => `(${X.join(",\\ ")})`;
  return {
    q: `座標空間に3点 $\\mathrm{A}${pt(A)}$、$\\mathrm{B}${pt(Bp)}$、$\\mathrm{C}${pt(Cp)}$ がある。原点 $\\mathrm{O}$ から平面 $\\mathrm{ABC}$ に下ろした垂線と平面の交点を $\\mathrm{H}$ とするとき、$\\mathrm{H}$ の座標を求めよ。`,
    form: `$\\mathrm{H}\\left(${F.f(H[0])},\\ ${F.f(H[1])},\\ ${F.f(H[2])}\\right)$`,
    steps: [
      `$\\overrightarrow{\\mathrm{AB}}=${vt(u)}$、$\\overrightarrow{\\mathrm{AC}}=${vt(w)}$。H は平面上なので $\\overrightarrow{\\mathrm{OH}}=\\overrightarrow{\\mathrm{OA}}+s\\overrightarrow{\\mathrm{AB}}+t\\overrightarrow{\\mathrm{AC}}$`,
      `$\\overrightarrow{\\mathrm{OH}}\\perp\\overrightarrow{\\mathrm{AB}}$：$${P([[dot(A, u), ""], [uu, "s"], [uw, "t"]])}=0$`,
      `$\\overrightarrow{\\mathrm{OH}}\\perp\\overrightarrow{\\mathrm{AC}}$：$${P([[dot(A, w), ""], [uw, "s"], [ww, "t"]])}=0$`,
      `解くと $s=${ftex(s)}$、$t=${ftex(tt)}$。よって $\\mathrm{H}\\left(${H.map(ftex).join(",\\ ")}\\right)$`,
    ],
    point: "垂線の足は「平面上にある（$s,\\ t$ で表す）」と「平面の2つの向きに垂直（内積 $0$）」の2つで決まる。",
    detail: [
      `方針：H の条件は2つ。①平面 ABC 上にある、②$\\overrightarrow{\\mathrm{OH}}$ が平面に垂直。①は $\\overrightarrow{\\mathrm{OH}}=\\overrightarrow{\\mathrm{OA}}+s\\overrightarrow{\\mathrm{AB}}+t\\overrightarrow{\\mathrm{AC}}$、②は平面の中の2つのベクトルとの内積が $0$。`,
      `理由：平面に垂直なベクトルは、平面上の平行でない2本のベクトル $\\overrightarrow{\\mathrm{AB}},\\ \\overrightarrow{\\mathrm{AC}}$ の両方に垂直。逆にこの2本に垂直なら平面のどの向きにも垂直になる。`,
      `成分：$\\overrightarrow{\\mathrm{AB}}=${vt(u)}$、$\\overrightarrow{\\mathrm{AC}}=${vt(w)}$。$|\\overrightarrow{\\mathrm{AB}}|^2=${uu}$、$\\overrightarrow{\\mathrm{AB}}\\cdot\\overrightarrow{\\mathrm{AC}}=${uw}$、$|\\overrightarrow{\\mathrm{AC}}|^2=${ww}$、$\\overrightarrow{\\mathrm{OA}}\\cdot\\overrightarrow{\\mathrm{AB}}=${dot(A, u)}$、$\\overrightarrow{\\mathrm{OA}}\\cdot\\overrightarrow{\\mathrm{AC}}=${dot(A, w)}$。`,
      `連立：$${P([[uu, "s"], [uw, "t"]])}=${-dot(A, u)}$、$${P([[uw, "s"], [ww, "t"]])}=${-dot(A, w)}$。解いて $s=${ftex(s)}$、$t=${ftex(tt)}$。`,
      `座標：$\\mathrm{H}=\\mathrm{A}+s\\overrightarrow{\\mathrm{AB}}+t\\overrightarrow{\\mathrm{AC}}=\\left(${H.map(ftex).join(",\\ ")}\\right)$。`,
      `別の見方：$\\vec n=${vt([pv, qv, rv])}$ は $\\overrightarrow{\\mathrm{AB}},\\ \\overrightarrow{\\mathrm{AC}}$ の両方と内積 $0$ なので平面の法線。平面は $${P([[pv, "x"], [qv, "y"], [rv, "z"]])}=${d}$、$\\mathrm{H}=k\\vec n$ を代入して $${N}k=${d}$、$k=${ftex(fr(d, N))}$。同じ答えになる。`,
      `確かめ：$\\overrightarrow{\\mathrm{OH}}\\cdot\\overrightarrow{\\mathrm{AB}}=0$、$\\overrightarrow{\\mathrm{OH}}\\cdot\\overrightarrow{\\mathrm{AC}}=0$ を成分で計算すると、どちらも $0$ になる。`,
      `よくあるまちがい：$\\overrightarrow{\\mathrm{OH}}\\perp\\overrightarrow{\\mathrm{OA}}$ としてしまう（$\\mathrm{OA}$ は平面の中の向きではない）。垂直にするのは平面内の $\\overrightarrow{\\mathrm{AB}},\\ \\overrightarrow{\\mathrm{AC}}$。`,
    ],
    v: { A, Bp, Cp },
  };
});

/* ================= 数列 ================= */
add("x7-arithmax", "seq", "B", 3, "等差数列の和の最大", (t, F) => {
  const a1 = t.ri(20, 60), d = -t.ri(2, 7);
  need(a1 % d !== 0);
  const p = t.ri(2, 6), q = t.ri(8, 14);
  const ap = a1 + (p - 1) * d, aq = a1 + (q - 1) * d;
  const N = Math.floor(a1 / -d) + 1, aN = a1 + (N - 1) * d, S = (N * (a1 + aN)) / 2;
  return {
    q: `等差数列 $\\{a_n\\}$ において $a_{${p}}=${ap}$、$a_{${q}}=${aq}$ である。初項と公差を求めよ。また、初項から第 $n$ 項までの和 $S_n$ が最大となる $n$ と、その最大値を求めよ。`,
    form: `初項 $${F.n(a1)}$、公差 $${F.n(d)}$、$n=${F.n(N)}$ のとき最大値 $${F.n(S)}$`,
    steps: [
      `$a_{${q}}-a_{${p}}=${q - p}d$ より $${q - p}d=${aq - ap}$、$d=${d}$。$a_1=a_{${p}}-${cf(p - 1)}d=${a1}$`,
      `$a_n=${a1}${sg(d)}(n-1)=${P([[d, "n"], [a1 - d, ""]])}$`,
      `$a_n>0$ ⇔ $n<${ftex(fr(a1 - d, -d))}$。$a_{${N}}=${aN}>0$、$a_{${N + 1}}=${aN + d}<0$`,
      `正の項をすべて足したところで最大：$S_{${N}}=\\dfrac{${N}(${a1}+${aN})}{2}=${S}$`,
    ],
    point: "公差が負の等差数列の和は、項が正のあいだ増え、負になると減る。最後の正の項までの和が最大。",
    v: { ap, aq, p, q },
  };
});

add("x7-recfrac", "seq", "B", 4, "分数の形の漸化式", (t, F) => {
  const d = t.pick([2, 3]), c = t.pick(d === 2 ? [-4, -3, -2, -1, 1, 2, 3, 4] : [-4, -2, 2, 4]);
  const m = t.ri(1, 5), be = -c / (d - 1), A = m - be;
  need(A !== 0);
  for (let n = 1; n <= 30; n++) need(A * d ** (n - 1) + be !== 0);
  const N = t.pick([4, 5]), bN = A * d ** (N - 1) + be, aN = fr(1, bN);
  const a1 = m === 1 ? "1" : `\\dfrac{1}{${m}}`;
  return {
    q: `$a_1=${a1}$、$a_{n+1}=\\dfrac{a_n}{${P([[c, "a_n"], [d, ""]])}}$ で定められる数列 $\\{a_n\\}$ について、$\\dfrac{1}{a_n}$ を $n$ の式で表し、$a_{${N}}$ を求めよ。`,
    form: `$\\dfrac{1}{a_n}=${F.n(A)}\\cdot${d}^{n-1}+(${F.n(be)})$、$a_{${N}}=${F.f(aN)}$`,
    steps: [
      `$b_n=\\dfrac{1}{a_n}$ とおく。漸化式の逆数をとると $b_{n+1}=\\dfrac{${P([[c, "a_n"], [d, ""]])}}{a_n}=${d}b_n${sg(c)}$`,
      `$\\beta=${d}\\beta${sg(c)}$ を解くと $\\beta=${be}$。$b_{n+1}${sg(-be)}=${d}(b_n${sg(-be)})$`,
      `$b_1${sg(-be)}=${A}$ なので $b_n${sg(-be)}=${A}\\cdot${d}^{n-1}$、$b_n=${A}\\cdot${d}^{n-1}${sg(be)}$`,
      `$b_{${N}}=${A}\\cdot${d ** (N - 1)}${sg(be)}=${bN}$ より $a_{${N}}=${ftex(aN)}$`,
    ],
    point: "$a_{n+1}=\\dfrac{a_n}{pa_n+q}$ の形は逆数をとると $b_{n+1}=qb_n+p$ になり、等比数列にもちこめる。",
    detail: [
      `方針：右辺が分数で、分子が $a_n$ だけの形。逆数 $b_n=\\dfrac{1}{a_n}$ をとると1次の漸化式になる。`,
      `理由：$\\dfrac{1}{a_{n+1}}=\\dfrac{${P([[c, "a_n"], [d, ""]])}}{a_n}=${c}+\\dfrac{${d}}{a_n}$。$a_n$ が分母にくるので、逆数にすると $a_n$ が1か所にまとまる。（$a_n\\ne0$ はすべての $n$ で成り立つ。）`,
      `$b_{n+1}=${d}b_n${sg(c)}$。特性方程式 $\\beta=${d}\\beta${sg(c)}$ より $\\beta=${be}$。引き算して $b_{n+1}-${pa(be)}=${d}\\{b_n-${pa(be)}\\}$。`,
      `$\\{b_n-${pa(be)}\\}$ は初項 $b_1-${pa(be)}=${m}-${pa(be)}=${A}$、公比 $${d}$ の等比数列。`,
      `一般項：$b_n=${A}\\cdot${d}^{n-1}${sg(be)}$。$n=${N}$ を入れて $b_{${N}}=${A}\\cdot${d ** (N - 1)}${sg(be)}=${bN}$、$a_{${N}}=${ftex(aN)}$。`,
      `確かめ：漸化式で直接 $a_2$ を計算すると $a_2=\\dfrac{${a1}}{${c}\\cdot${a1}+${d}}=${ftex(fr(1, d * m + c))}$。式からも $b_2=${A * d + be}$ で一致する。`,
      `よくあるまちがい：$b_{n+1}=${d}b_n${sg(c)}$ の係数を逆にして $b_{n+1}=${c}b_n+${d}$ としてしまう。また、最後に $a_{${N}}$ でなく $b_{${N}}$ を答える。`,
    ],
    v: { m, c, d, N },
  };
});

/* ================= 微分 ================= */
add("x7-cubick", "diff", "Ⅱ", 4, "3次方程式の実数解の個数と定数", (t, F) => {
  const s = t.ri(-2, 2), h = t.ri(1, 2), al = s - h, be = s + h;
  const f = (x) => x ** 3 - 3 * s * x * x + 3 * (s * s - h * h) * x;
  const hi = f(al), lo = f(be), cnt = hi - lo - 1;
  const fx = P([[1, "x^3"], [-3 * s, "x^2"], [3 * (s * s - h * h), "x"]]);
  return {
    q: `$x$ の方程式 $${fx}=k$ が異なる3つの実数解をもつような定数 $k$ の値の範囲を求めよ。また、そのような整数 $k$ はいくつあるか。`,
    form: `$${F.n(lo)}<k<${F.n(hi)}$、整数 $k$ は $${F.n(cnt)}$ 個`,
    steps: [
      `$f(x)=${fx}$ とおくと $f'(x)=${P([[3, "x^2"], [-6 * s, "x"], [3 * (s * s - h * h), ""]])}=3${px(al)}${px(be)}$`,
      `$x=${al}$ で極大値 $f(${al})=${hi}$、$x=${be}$ で極小値 $f(${be})=${lo}$`,
      `$y=f(x)$ と直線 $y=k$ が3点で交わる条件は $${lo}<k<${hi}$`,
      `整数は $${lo + 1}$ から $${hi - 1}$ までの $${cnt}$ 個`,
    ],
    point: "「$f(x)=k$ の解の個数」は、$y=f(x)$ と横の直線 $y=k$ の交点の個数。定数を分離してグラフで読む。",
    detail: [
      `方針：定数 $k$ を右辺に分けてあるので、$y=f(x)$ のグラフと横線 $y=k$ の交点を数える。グラフは増減表でかく。`,
      `微分：$f'(x)=${P([[3, "x^2"], [-6 * s, "x"], [3 * (s * s - h * h), ""]])}=3${px(al)}${px(be)}$。$x=${al},\\ ${be}$ で符号が変わる。`,
      `増減：$x<${al}$ で増加、$${al}<x<${be}$ で減少、$x>${be}$ で増加。極大 $f(${al})=${hi}$、極小 $f(${be})=${lo}$。`,
      `理由：3次関数は極大と極小のあいだの高さの横線とだけ3回交わる。ちょうど極値の高さでは接して2個、外では1個。`,
      `よって $${lo}<k<${hi}$。整数 $k$ は $${hi}-${pa(lo)}-1=${cnt}$ 個。`,
      `確かめ：$k=${hi}$ のとき $f(x)${sg(-hi)}=${sqx(al)}${px(3 * s - 2 * al)}$ となり重解をもつので、はしはふくまない。`,
      `よくあるまちがい：極大値と極小値を逆にして範囲の向きをまちがえる。整数の個数で、はしの $${lo}$ と $${hi}$ を数えてしまう。`,
    ],
    v: { s, h },
  };
});

add("x7-lnmax", "diff", "Ⅲ", 4, "対数・指数をふくむ関数の最大値", (t, F) => {
  const kind = t.pick(["log", "exp"]);
  if (kind === "log") {
    const m = t.ri(1, 3), k = t.ri(1, 4), v = fr(m, k);
    const fx = `\\dfrac{${m === 1 ? "" : m}\\log x}{${pw("x", k)}}`;
    const xF = `e^{\\frac{1}{${F.n(k)}}}`; // 枠は表示の順につける
    const valF = v[1] === 1 ? `\\dfrac{${F.n(v[0])}}{e}` : `\\dfrac{${F.n(v[0])}}{${F.n(v[1])}e}`;
    return {
      q: `$x>0$ における関数 $f(x)=${fx}$ の最大値と、そのときの $x$ の値を求めよ。ただし対数は自然対数とする。`,
      form: `$x=${xF}$ のとき最大値 $${valF}$`,
      steps: [
        `$f'(x)=\\dfrac{${m === 1 ? "" : m}\\left(\\frac{1}{x}\\cdot ${pw("x", k)}-\\log x\\cdot ${k === 1 ? "1" : `${k}${pw("x", k - 1)}`}\\right)}{x^{${2 * k}}}=\\dfrac{${m === 1 ? "" : m}(1-${k === 1 ? "" : k}\\log x)}{x^{${k + 1}}}$`,
      `$f'(x)=0$ ⇔ $\\log x=\\dfrac{1}{${k}}$ ⇔ $x=e^{\\frac{1}{${k}}}$。その前で正、後で負なので最大`,
        `最大値 $f\\left(e^{\\frac{1}{${k}}}\\right)=\\dfrac{${m}\\cdot\\frac{1}{${k}}}{e}=${v[1] === 1 ? `\\dfrac{${v[0]}}{e}` : `\\dfrac{${v[0]}}{${v[1]}e}`}$`,
      ],
      point: "商の微分 $\\left(\\dfrac{u}{v}\\right)'=\\dfrac{u'v-uv'}{v^2}$。分母は正なので、符号は分子だけで決まる。",
      detail: [
        `方針：微分して増減表をかく。分母 $x^{${2 * k}}$ はいつも正なので、$f'(x)$ の符号は分子 $1-${k === 1 ? "" : k}\\log x$ で決まる。`,
        `微分：$u=${m === 1 ? "" : m}\\log x,\\ v=${pw("x", k)}$ として商の微分。整理すると $f'(x)=\\dfrac{${m === 1 ? "" : m}(1-${k === 1 ? "" : k}\\log x)}{x^{${k + 1}}}$。`,
        `理由：$\\log x$ は増加関数なので、$1-${k === 1 ? "" : k}\\log x$ は $x=e^{\\frac1{${k}}}$ の前で正、後で負。$f$ は増加から減少に変わる。`,
        `値：$\\log e^{\\frac1{${k}}}=\\dfrac1{${k}}$、$\\left(e^{\\frac1{${k}}}\\right)^{${k}}=e$ なので $f=\\dfrac{${m}\\cdot\\frac1{${k}}}{e}=${v[1] === 1 ? `\\dfrac{${v[0]}}{e}` : `\\dfrac{${v[0]}}{${v[1]}e}`}$。`,
        `確かめ：$x\\to+0$ で $f(x)\\to-\\infty$、$x\\to\\infty$ で $f(x)\\to0$。最大値は正の値なので、ほかに大きい所はない。`,
        `よくあるまちがい：商の微分の分子を $uv'-u'v$ と逆の順にして、符号が反対の $f'(x)$ にしてしまう。$x=e^{\\frac1{${k}}}$ でなく $x=\\dfrac1{${k}}$ と答える。`,
      ],
      v: { kind, m, k },
    };
  }
  const m = t.ri(1, 3), a = t.ri(1, 2), v = fr(m ** m, a ** m), xs = fr(m, a);
  const fx = `${pw("x", m)}e^{-${a === 1 ? "" : a}x}`;
  const xF = F.f(xs); // 枠は表示の順につける
  const valF = v[1] === 1 ? `\\dfrac{${F.n(v[0])}}{e^{${F.n(m)}}}` : `\\dfrac{${F.n(v[0])}}{${F.n(v[1])}e^{${F.n(m)}}}`;
  const valT = v[1] === 1 ? `\\dfrac{${v[0]}}{e^{${m}}}` : `\\dfrac{${v[0]}}{${v[1]}e^{${m}}}`;
  return {
    q: `$x\\ge0$ における関数 $f(x)=${fx}$ の最大値と、そのときの $x$ の値を求めよ。`,
    form: `$x=${xF}$ のとき最大値 $${valF}$`,
    steps: [
      `$f'(x)=${m === 1 ? "" : `${m}${pw("x", m - 1)}`}e^{-${a === 1 ? "" : a}x}-${a === 1 ? "" : a}${pw("x", m)}e^{-${a === 1 ? "" : a}x}=${m === 1 ? "" : pw("x", m - 1)}(${m}-${a === 1 ? "" : a}x)e^{-${a === 1 ? "" : a}x}$`,
      `$x=${ftex(xs)}$ の前で正、後で負なので、ここで最大`,
      `最大値 $f\\left(${ftex(xs)}\\right)=\\left(${ftex(xs)}\\right)^{${m}}e^{-${m}}=${valT}$`,
    ],
    point: "積の微分 $(uv)'=u'v+uv'$ をして、共通の $e^{-ax}$ でくくる。$e^{-ax}>0$ なので符号は残りの部分で決まる。",
    detail: [
      `方針：積の微分をして $e^{-${a === 1 ? "" : a}x}$ でくくり、符号の変わる所をさがす。`,
      `微分：$(${pw("x", m)})'=${m === 1 ? "1" : `${m}${pw("x", m - 1)}`}$、$(e^{-${a === 1 ? "" : a}x})'=-${a === 1 ? "" : a}e^{-${a === 1 ? "" : a}x}$。まとめて $f'(x)=${m === 1 ? "" : pw("x", m - 1)}(${m}-${a === 1 ? "" : a}x)e^{-${a === 1 ? "" : a}x}$。`,
      `理由：$x>0$ では $${m === 1 ? "e^{-ax}" : "x^{m-1}e^{-ax}"}>0$ なので、$f'(x)$ の符号は $${m}-${a === 1 ? "" : a}x$ と同じ。$x=${ftex(xs)}$ で正から負に変わる。`,
      `値：$f\\left(${ftex(xs)}\\right)=\\left(${ftex(xs)}\\right)^{${m}}e^{-${m}}=${valT}$（指数は $${a}\\times${ftex(xs)}=${m}$）。`,
      `確かめ：$f(0)=0$、$x\\to\\infty$ で $f(x)\\to0$。最大値は正なので、$x=${ftex(xs)}$ がたしかに最大。`,
      `よくあるまちがい：$(e^{-${a === 1 ? "" : a}x})'=e^{-${a === 1 ? "" : a}x}$ と、合成関数の微分の $-${a}$ を落とす。`,
    ],
    v: { kind, m, a },
  };
});

/* ================= 積分 ================= */
add("x7-tanarea", "integ", "Ⅱ", 4, "3次関数と接線で囲まれた面積", (t, F) => {
  const p = t.ri(-3, 3), q = t.ri(-4, 4), r = t.ri(-3, 3), a = t.ri(-2, 2);
  const b = -p - 2 * a;
  const f = (x) => x ** 3 + p * x * x + q * x + r;
  const m = 3 * a * a + 2 * p * a + q, n0 = f(a) - m * a;
  need(b !== a && m !== 0);
  const S = fr((b - a) ** 4, 12), fx = P([[1, "x^3"], [p, "x^2"], [q, "x"], [r, ""]]);
  const lo = Math.min(a, b), hi = Math.max(a, b);
  return {
    q: `曲線 $C:\\ y=${fx}$ 上の点 $(${a},\\ ${f(a)})$ における接線を $\\ell$ とする。$\\ell$ の方程式と、$C$ と $\\ell$ の接点以外の共有点の $x$ 座標を求めよ。また、$C$ と $\\ell$ で囲まれた部分の面積を求めよ。`,
    form: `$\\ell:\\ y=${F.n(m)}x+(${F.n(n0)})$、$x=${F.n(b)}$、面積 $${F.f(S)}$`,
    steps: [
      `$y'=${P([[3, "x^2"], [2 * p, "x"], [q, ""]])}$、$x=${a}$ で傾き $${m}$。$\\ell:\\ y=${m}(${xm(a)})${sg(f(a))}=${P([[m, "x"], [n0, ""]])}$`,
      `$${fx}-(${P([[m, "x"], [n0, ""]])})=${sqx(a)}${px(b)}$（接点 $x=${a}$ は重解）`,
      `面積 $=\\left|\\displaystyle\\int_{${lo}}^{${hi}}${sqx(a)}${px(b)}\\,dx\\right|=\\dfrac{(${hi}-${pa(lo)})^4}{12}=${ftex(S)}$`,
    ],
    point: "曲線と接線の差は「接点で重解」になる。$\\displaystyle\\int_\\alpha^\\beta(x-\\alpha)^2(x-\\beta)\\,dx=-\\dfrac{(\\beta-\\alpha)^4}{12}$ を使うと速い。",
    detail: [
      `方針：接線を出し、$f(x)-(\\text{接線})$ を因数分解する。接点は重解になるので、残りの1つの解がもう1つの共有点。`,
      `接線：$f'(${a})=${m}$、$f(${a})=${f(a)}$ より $y=${m}(${xm(a)})${sg(f(a))}=${P([[m, "x"], [n0, ""]])}$。`,
      `理由：差 $g(x)=f(x)-(${P([[m, "x"], [n0, ""]])})$ は $g(${a})=0$、$g'(${a})=0$ なので $(${xm(a)})^2$ で割り切れる。$x^3$ の係数が $1$ で、3つの解の和は $-(${p})$ なので、残りの解は $${-p}-2\\cdot${pa(a)}=${b}$。`,
      `$g(x)=${sqx(a)}${px(b)}$。$${lo}\\le x\\le${hi}$ で符号は一定。`,
      `面積：$\\left|\\displaystyle\\int_{${lo}}^{${hi}}g(x)\\,dx\\right|=\\dfrac{|${b}-${pa(a)}|^4}{12}=\\dfrac{${(b - a) ** 4}}{12}=${ftex(S)}$。`,
      `確かめ：$g(x)$ を展開すると $${P([[1, "x^3"], [p, "x^2"], [q - m, "x"], [r - n0, ""]])}$ になり、$f(x)-(${P([[m, "x"], [n0, ""]])})$ と一致する。`,
      `よくあるまちがい：もう1つの共有点を、接点と対称な点などと勘でおく。解の和の関係 $2\\alpha+\\beta=-(x^2$ の係数$)$ で決める。`,
    ],
    v: { p, q, r, a },
  };
});

add("x7-volrot", "integ", "Ⅲ", 4, "回転体の体積", (t, F) => {
  const kind = t.pick(["cap", "line", "root"]);
  let q, val, steps, fx, gx, lo = 0, hi;
  if (kind === "cap") {
    const k = t.ri(1, 2), a = t.ri(1, 3);
    fx = P([[k * a, "x"], [-k, "x^2"]]); hi = a; val = fr(k * k * a ** 5, 30);
    q = `曲線 $y=${fx}$ と $x$ 軸で囲まれた部分を、$x$ 軸のまわりに1回転してできる立体の体積 $V$ を求めよ。`;
    steps = [
      `$x$ 軸との交点は $x=0,\\ ${a}$`,
      `$V=\\pi\\displaystyle\\int_0^{${a}}(${fx})^2dx=${k * k === 1 ? "" : k * k}\\pi\\int_0^{${a}}(${P([[a * a, "x^2"], [-2 * a, "x^3"], [1, "x^4"]])})dx$`,
      `$=${k * k === 1 ? "" : k * k}\\pi\\left(\\dfrac{${a ** 5}}{3}-\\dfrac{${2 * a ** 5}}{4}+\\dfrac{${a ** 5}}{5}\\right)=${ftex(val)}\\pi$`,
    ];
    gx = null;
  } else if (kind === "line") {
    const c = t.ri(1, 3);
    gx = c === 1 ? "x" : `${c}x`; fx = "x^2"; hi = c; val = fr(2 * c ** 5, 15);
    q = `放物線 $y=x^2$ と直線 $y=${gx}$ で囲まれた部分を、$x$ 軸のまわりに1回転してできる立体の体積 $V$ を求めよ。`;
    steps = [
      `交点は $x=0,\\ ${c}$。$0\\le x\\le${c}$ で $${gx}\\ge x^2\\ge0$`,
      `$V=\\pi\\displaystyle\\int_0^{${c}}\\{(${gx})^2-(x^2)^2\\}dx=\\pi\\int_0^{${c}}(${c * c === 1 ? "" : c * c}x^2-x^4)dx$`,
      `$=\\pi\\left(\\dfrac{${c ** 5}}{3}-\\dfrac{${c ** 5}}{5}\\right)=${ftex(val)}\\pi$`,
    ];
  } else {
    const c = t.ri(1, 3);
    gx = c === 1 ? "x" : `\\dfrac{x}{${c}}`; fx = "\\sqrt{x}"; hi = c * c; val = fr(c ** 4, 6);
    q = `曲線 $y=\\sqrt{x}$ と直線 $y=${gx}$ で囲まれた部分を、$x$ 軸のまわりに1回転してできる立体の体積 $V$ を求めよ。`;
    steps = [
      `交点は $x=0,\\ ${c * c}$。$0\\le x\\le${c * c}$ で $\\sqrt{x}\\ge ${gx}\\ge0$`,
      `$V=\\pi\\displaystyle\\int_0^{${c * c}}\\left\\{x-${c === 1 ? "x^2" : `\\dfrac{x^2}{${c * c}}`}\\right\\}dx$`,
      `$=\\pi\\left(\\dfrac{${c ** 4}}{2}-\\dfrac{${c ** 6}}{${3 * c * c}}\\right)=${ftex(val)}\\pi$`,
    ];
  }
  return {
    q,
    form: `$V=${F.f(val)}\\pi$`,
    steps,
    point: "$x$ 軸まわりの回転体は $V=\\pi\\displaystyle\\int_a^b y^2dx$。2つの曲線の間なら「外側の2乗 − 内側の2乗」（差の2乗ではない）。",
    detail: [
      `方針：$x$ 軸に垂直に切った断面は円（または穴あきの円）。断面積 $\\pi y^2$ を $x$ で積分する。`,
      `範囲：${kind === "cap" ? `$y=0$ とおいて $x=0,\\ ${hi}$。` : `2つの式を等しいとおいて $x=0,\\ ${hi}$。`}この間で${kind === "cap" ? `$y\\ge0$。` : `どちらが上かを確かめる（$x=${hi / 2}$ などで比べる）。`}`,
      `理由：${kind === "cap" ? "断面は半径 $y$ の円なので面積は $\\pi y^2$。" : "断面は外側の半径が上の式、内側の半径が下の式のドーナツ形。面積は $\\pi(\\text{外}^2-\\text{内}^2)$ で、$\\pi(\\text{外}-\\text{内})^2$ ではない。"}`,
      ...steps.slice(1).map((s) => `計算：${s}`),
      `確かめ：${kind === "cap" ? `被積分関数は $0\\le x\\le${hi}$ で $0$ 以上なので、答えが正になっていればよい。` : `差 $(\\text{外}^2-\\text{内}^2)$ が区間の中で $0$ 以上になっている（体積が正）。`}`,
      `よくあるまちがい：${kind === "cap" ? "$\\pi$ を掛け忘れる、または2乗せずに面積を求めてしまう。" : "2つの式の差を先に出してから2乗し、$\\pi\\displaystyle\\int(\\text{上}-\\text{下})^2dx$ としてしまう。"}`,
    ],
    v: { kind, hi, lo },
  };
});

add("x7-partint", "integ", "Ⅲ", 4, "部分積分の定積分", (t, F) => {
  const kind = t.pick(["exp", "log"]);
  if (kind === "exp") {
    const a = t.pick([-3, -2, -1, 1, 2, 3]), b = t.pick([-3, -2, -1, 1, 2, 3]);
    need(a !== b);
    const g = P([[a, "x"], [b, ""]]), G = P([[a, "x"], [b - a, ""]]);
    return {
      q: `定積分 $\\displaystyle\\int_0^1(${g})e^x\\,dx$ を求めよ。`,
      form: `$${F.n(b)}e+(${F.n(a - b)})$`,
      steps: [
        `部分積分：$\\displaystyle\\int(${g})e^xdx=(${g})e^x-\\int ${cf(a)}e^xdx=(${G})e^x+C$`,
        `$\\left[(${G})e^x\\right]_0^1=${cf(b)}e-${pa(b - a)}=${cf(b)}e${sg(a - b)}$`,
      ],
      point: "$\\displaystyle\\int f g'\\,dx=fg-\\int f'g\\,dx$。多項式を $f$（微分する側）、$e^x$ を $g'$（積分する側）にする。",
      detail: [
        `方針：多項式 × $e^x$ は部分積分。多項式を微分すると次数が下がり、$e^x$ は積分しても形が変わらない。`,
        `理由：$f=${g},\\ g'=e^x$ とおくと $f'=${a}$ になり、残りの積分 $\\displaystyle\\int ${cf(a)}e^xdx$ がすぐ計算できる。`,
        `計算：$\\displaystyle\\int(${g})e^xdx=(${g})e^x${sg(-a).replace(/^([+-])1$/, "$1")}e^x+C=(${G})e^x+C$。`,
        `代入：$x=1$ で $${cf(b)}e$、$x=0$ で $${b - a}$。差は $${cf(b)}e${sg(a - b)}$。`,
        `確かめ：$\\{(${G})e^x\\}'=${cf(a)}e^x+(${G})e^x=(${g})e^x$ で、もとの被積分関数にもどる。`,
        `よくあるまちがい：$x=0$ の値を $0$ としてしまう（$e^0=1$ なので $${b - a}$ が残る）。部分積分の引き算の符号をまちがえる。`,
      ],
      v: { kind, a, b },
    };
  }
  const k = t.ri(1, 3), D = (k + 1) ** 2;
  const xk = pw("x", k);
  return {
    q: `定積分 $\\displaystyle\\int_1^e ${xk}\\log x\\,dx$ を求めよ。ただし対数は自然対数とする。`,
    form: `$\\dfrac{${F.n(k)}e^{${F.n(k + 1)}}+${F.n(1)}}{${F.n(D)}}$`,
    steps: [
      `部分積分：$\\displaystyle\\int ${xk}\\log x\\,dx=\\dfrac{x^{${k + 1}}}{${k + 1}}\\log x-\\int\\dfrac{x^{${k + 1}}}{${k + 1}}\\cdot\\dfrac1x\\,dx$`,
      `$=\\dfrac{x^{${k + 1}}}{${k + 1}}\\log x-\\dfrac{x^{${k + 1}}}{${D}}+C$`,
      `$\\left[\\ \\right]_1^e=\\dfrac{e^{${k + 1}}}{${k + 1}}-\\dfrac{e^{${k + 1}}}{${D}}+\\dfrac{1}{${D}}=\\dfrac{${cf(k)}e^{${k + 1}}+1}{${D}}$`,
    ],
    point: "$\\log x$ をふくむ積は、$\\log x$ を微分する側にする（微分すると $\\dfrac1x$ で消える）。",
    detail: [
      `方針：$\\log x$ は積分しにくいが微分すると $\\dfrac1x$ になる。だから $\\log x$ を微分する側、$${xk}$ を積分する側にして部分積分する。`,
      `理由：$f=\\log x,\\ g'=${xk}$ とおくと $f'=\\dfrac1x,\\ g=\\dfrac{x^{${k + 1}}}{${k + 1}}$。残る積分は $\\dfrac{${xk}}{${k + 1}}$ で、すぐ計算できる。`,
      `不定積分：$\\dfrac{x^{${k + 1}}}{${k + 1}}\\log x-\\dfrac{x^{${k + 1}}}{${D}}+C$。`,
      `代入：$x=e$ で $\\dfrac{e^{${k + 1}}}{${k + 1}}-\\dfrac{e^{${k + 1}}}{${D}}=\\dfrac{${cf(k)}e^{${k + 1}}}{${D}}$、$x=1$ で $0-\\dfrac{1}{${D}}$（$\\log1=0$）。`,
      `差をとって $\\dfrac{${cf(k)}e^{${k + 1}}+1}{${D}}$。`,
      `確かめ：不定積分を微分すると $${xk}\\log x+\\dfrac{${xk}}{${k + 1}}-\\dfrac{${xk}}{${k + 1}}=${xk}\\log x$ でもとにもどる。`,
      `よくあるまちがい：$x=1$ での値を全部 $0$ としてしまう。$\\log1=0$ でも、$-\\dfrac{x^{${k + 1}}}{${D}}$ の項は $-\\dfrac{1}{${D}}$ が残る。`,
    ],
    v: { kind, k },
  };
});

add("x7-funceq", "integ", "Ⅱ", 5, "定積分をふくむ関数の決定", (t, F) => {
  const p = t.pick([-6, -4, -3, -2, 2, 3, 4, 6]), m = t.pick([-3, -2, -1, 1, 2, 3]), n = t.pick([-3, -2, -1, 1, 2, 3]);
  const e11 = fr(2 - m, 2), e12 = fi(-n), r1 = fr(p, 3), e21 = fr(-m, 3), e22 = fr(2 - n, 2), r2 = fr(p, 4);
  const det = fsub(fmul(e11, e22), fmul(e12, e21));
  need(det[0] !== 0);
  const A = fdiv(fsub(fmul(r1, e22), fmul(e12, r2)), det), B = fdiv(fsub(fmul(e11, r2), fmul(e21, r1)), det);
  const al = fmul(fi(m), A), be = fmul(fi(n), B);
  need(al[1] <= 30 && be[1] <= 30 && Math.abs(al[0]) <= 300 && Math.abs(be[0]) <= 300);
  const pT = p === 1 ? "" : p === -1 ? "-" : `${p}`;
  const mT = `${m > 0 ? "+" : "-"}${Math.abs(m) === 1 ? "" : Math.abs(m)}`, nT = `${n > 0 ? "+" : "-"}${Math.abs(n) === 1 ? "" : Math.abs(n)}`;
  const eq1 = `A=${FT([[r1, ""], [fr(m, 2), "A"], [fi(n), "B"]])}`, eq2 = `B=${FT([[r2, ""], [fr(m, 3), "A"], [fr(n, 2), "B"]])}`;
  return {
    q: `関数 $f(x)$ が $f(x)=${pT}x^2${mT}x\\displaystyle\\int_0^1f(t)\\,dt${nT}\\int_0^1tf(t)\\,dt$ を満たすとき、$f(x)$ を求めよ。`,
    form: `$f(x)=${pT}x^2+\\left(${F.f(al)}\\right)x+\\left(${F.f(be)}\\right)$`,
    steps: [
      `定積分は定数なので $A=\\displaystyle\\int_0^1f(t)\\,dt$、$B=\\displaystyle\\int_0^1tf(t)\\,dt$ とおく。$f(x)=${P([[p, "x^2"]])}${mT}Ax${nT}B$`,
      `$A=\\displaystyle\\int_0^1(${P([[p, "t^2"]])}${mT}At${nT}B)\\,dt$ より $${eq1}$`,
      `$B=\\displaystyle\\int_0^1(${P([[p, "t^3"]])}${mT}At^2${nT}Bt)\\,dt$ より $${eq2}$`,
      `連立して $A=${ftex(A)}$、$B=${ftex(B)}$。$f(x)=${FT([[fi(p), "x^2"], [al, "x"], [be, ""]])}$`,
    ],
    point: "$\\displaystyle\\int_0^1f(t)\\,dt$ のように上端・下端が定数の定積分は、ただの数。文字でおいて、その定義の式を計算する。",
    detail: [
      `方針：式の中の2つの定積分は、積分すると数になる（$x$ をふくまない）。それぞれ $A,\\ B$ とおけば $f(x)$ は2次式とわかり、$A,\\ B$ の連立方程式になる。`,
      `理由：$\\displaystyle\\int_0^1f(t)\\,dt$ は $t$ について $0$ から $1$ まで積分するので、結果に $x$ は残らない。だから $f(x)=${P([[p, "x^2"]])}${mT}Ax${nT}B$ と書ける。`,
      `1本目：$\\displaystyle\\int_0^1t^2dt=\\dfrac13,\\ \\int_0^1t\\,dt=\\dfrac12,\\ \\int_0^1dt=1$ を使って $${eq1}$。`,
      `2本目：$tf(t)=${P([[p, "t^3"]])}${mT}At^2${nT}Bt$ を積分し、$\\displaystyle\\int_0^1t^3dt=\\dfrac14,\\ \\int_0^1t^2dt=\\dfrac13,\\ \\int_0^1t\\,dt=\\dfrac12$ より $${eq2}$。`,
      `整理：$${FT([[e11, "A"], [e12, "B"]])}=${ftex(r1)}$、$${FT([[e21, "A"], [e22, "B"]])}=${ftex(r2)}$。解くと $A=${ftex(A)}$、$B=${ftex(B)}$。`,
      `答え：$x$ の係数は $${m}A=${ftex(al)}$、定数項は $${n}B=${ftex(be)}$。$f(x)=${FT([[fi(p), "x^2"], [al, "x"], [be, ""]])}$。`,
      `確かめ：この $f(x)$ で $\\displaystyle\\int_0^1f(t)\\,dt$ を計算すると $${ftex(A)}$ になり、$A$ と一致する。`,
      `よくあるまちがい：$\\displaystyle\\int_0^1tf(t)\\,dt$ を計算するとき、$t$ を掛け忘れて $A$ と同じ式にしてしまう。また、$x\\displaystyle\\int_0^1f(t)\\,dt$ の $x$ まで積分に入れてしまう。`,
    ],
    v: { p, m, n },
  };
});

/* ================= 確率 ================= */
add("x7-bayes", "prob", "A", 3, "2つの袋と条件付き確率", (t, F) => {
  const j = t.ri(1, 5), r1 = t.ri(1, 6), w1 = t.ri(1, 6), r2 = t.ri(1, 6), w2 = t.ri(1, 6);
  need(r1 * (r2 + w2) !== r2 * (r1 + w1));
  const pA = fr(j, 6), pB = fr(6 - j, 6);
  const PAr = fmul(pA, fr(r1, r1 + w1)), PBr = fmul(pB, fr(r2, r2 + w2));
  const Pr = fadd(PAr, PBr), post = fdiv(PAr, Pr);
  return {
    q: `袋 A には赤玉 $${r1}$ 個と白玉 $${w1}$ 個、袋 B には赤玉 $${r2}$ 個と白玉 $${w2}$ 個が入っている。さいころを1回投げ、$${j}$ 以下の目が出たら袋 A から、それ以外なら袋 B から玉を1個取り出す。取り出した玉が赤玉である確率と、取り出した玉が赤玉であったとき、それが袋 A の玉である条件付き確率を求めよ。`,
    form: `赤玉の確率 $${F.f(Pr)}$、条件付き確率 $${F.f(post)}$`,
    steps: [
      `A から赤：$${ftex(pA)}\\times\\dfrac{${r1}}{${r1 + w1}}=${ftex(PAr)}$`,
      `B から赤：$${ftex(pB)}\\times\\dfrac{${r2}}{${r2 + w2}}=${ftex(PBr)}$`,
      `赤玉の確率：$${ftex(PAr)}+${ftex(PBr)}=${ftex(Pr)}$`,
      `条件付き確率：$\\dfrac{P(\\text{A かつ赤})}{P(\\text{赤})}=${ftex(PAr)}\\div${ftex(Pr)}=${ftex(post)}$`,
    ],
    point: "「赤だったとき」は、赤になる場合全体を分母にする。分子はその中で A から出た場合。",
    v: { j, r1, w1, r2, w2 },
  };
});

add("x7-maxdist", "prob", "A", 4, "くり返し引いたときの最大値の分布", (t, F) => {
  const n = t.pick([2, 3]), N = n === 2 ? t.ri(4, 8) : t.ri(4, 6), k = t.ri(2, N);
  const Pk = fr(k ** n - (k - 1) ** n, N ** n);
  let s = 0;
  for (let j = 1; j <= N; j++) s += j * (j ** n - (j - 1) ** n);
  const E = fr(s, N ** n);
  return {
    q: `$1$ から $${N}$ までの数字が1つずつ書かれた $${N}$ 枚のカードがある。1枚引いて数字を記録し、もとにもどす。これを $${n}$ 回くり返し、記録した数字の最大値を $X$ とする。$P(X=${k})$ と $X$ の期待値 $E(X)$ を求めよ。`,
    form: `$P(X=${k})=${F.f(Pk)}$、$E(X)=${F.f(E)}$`,
    steps: [
      `$P(X\\le j)=\\left(\\dfrac{j}{${N}}\\right)^{${n}}$（${n} 回とも $j$ 以下）`,
      `$P(X=${k})=P(X\\le${k})-P(X\\le${k - 1})=\\dfrac{${k}^{${n}}-${k - 1}^{${n}}}{${N ** n}}=${ftex(Pk)}$`,
      `$E(X)=\\displaystyle\\sum_{j=1}^{${N}}j\\cdot\\dfrac{j^{${n}}-(j-1)^{${n}}}{${N ** n}}=\\dfrac{${s}}{${N ** n}}=${ftex(E)}$`,
    ],
    point: "「最大値がちょうど $k$」は「全部 $k$ 以下」から「全部 $k-1$ 以下」を引く。直接数えるより速くて落としがない。",
    detail: [
      `方針：「最大値が $k$」を直接数えると場合分けが多い。「最大値が $k$ 以下」＝「全部 $k$ 以下」なら1つの式で書けるので、その差を使う。`,
      `理由：$X\\le k$ の中から $X\\le k-1$ を取りのぞくと、最大値がちょうど $k$ の場合だけが残る。`,
      `$P(X\\le j)=\\left(\\dfrac{j}{${N}}\\right)^{${n}}$。1回ごとに $j$ 以下の確率は $\\dfrac{j}{${N}}$ で、${n} 回は独立。`,
      `$P(X=${k})=\\dfrac{${k ** n}-${(k - 1) ** n}}{${N ** n}}=${ftex(Pk)}$。`,
      `期待値：$j=1$ から $${N}$ までの $j\\cdot P(X=j)$ を足す。分子は $${Array.from({ length: N }, (_, i) => `${i + 1}\\cdot${(i + 1) ** n - i ** n}`).join("+")}=${s}$。`,
      `よって $E(X)=\\dfrac{${s}}{${N ** n}}=${ftex(E)}$。`,
      `確かめ：$P(X=1)+\\cdots+P(X=${N})=\\dfrac{${N}^{${n}}-0}{${N ** n}}=1$ になる（差の和が消える）。$E(X)$ は $1$ と $${N}$ の間で、真ん中より大きい（最大値なので）。`,
      `よくあるまちがい：$P(X=${k})=\\left(\\dfrac{1}{${N}}\\right)^{${n}}$ や $\\dfrac{${n}}{${N}}$ のように、「${k} が1回は出る」ことだけを考えて、ほかの回が $${k}$ 以下であることを忘れる。`,
    ],
    v: { n, N, k },
  };
});

add("x7-markov", "prob", "B", 4, "確率の漸化式", (t, F) => {
  const u = t.ri(1, 5), v = t.ri(1, 5);
  need(u + v !== 6);
  const y = fr(v, 6), r = fr(6 - u - v, 6), c = fr(v, u + v), K = fr(u, u + v);
  return {
    q: `点 P は部屋 A か部屋 B のどちらかにいる。さいころを1回投げるごとに、P が A にいるときは $${u}$ 以下の目が出たら B に移り（それ以外は A にとどまる）、P が B にいるときは $${v}$ 以下の目が出たら A に移る（それ以外は B にとどまる）。はじめ P は A にいる。さいころを $n$ 回投げたあと P が A にいる確率を $p_n$ とするとき、$p_{n+1}$ を $p_n$ で表し、$p_n$ を求めよ。`,
    form: `$p_{n+1}=${F.f(r)}p_n+${F.f(y)}$、$p_n=${F.f(c)}+${F.f(K)}\\left(${F.f(r)}\\right)^n$`,
    steps: [
      `$n+1$ 回後に A にいるのは「A にいて移らない」か「B にいて A に移る」`,
      `$p_{n+1}=\\dfrac{${6 - u}}{6}p_n+\\dfrac{${v}}{6}(1-p_n)=${FT([[r, "p_n"], [y, ""]])}$`,
      `$\\alpha=${ftex(r)}\\alpha+${ftex(y)}$ より $\\alpha=${ftex(c)}$。$p_{n+1}-${ftex(c)}=${fpa(r)}\\left(p_n-${ftex(c)}\\right)$`,
      `$p_0=1$ より $p_n-${ftex(c)}=${ftex(K)}\\left(${ftex(r)}\\right)^n$`,
    ],
    point: "確率の漸化式は「1回前の状態で場合分け」して立てる。$p_n$ と $1-p_n$ の2つの場合を必ず両方入れる。",
    detail: [
      `方針：$n+1$ 回目のあとに A にいる場合を、$n$ 回目のあとにどこにいたかで2つに分けて、$p_{n+1}$ を $p_n$ で表す。`,
      `理由：$n$ 回目のあと P は A（確率 $p_n$）か B（確率 $1-p_n$）のどちらか一方にいる。この2つは同時に起こらないので確率を足せる。`,
      `A にとどまる確率は $\\dfrac{${6 - u}}{6}$、B から A へ移る確率は $\\dfrac{${v}}{6}$。$p_{n+1}=\\dfrac{${6 - u}}{6}p_n+\\dfrac{${v}}{6}(1-p_n)=${FT([[r, "p_n"], [y, ""]])}$。`,
      `特性方程式 $\\alpha=${ftex(r)}\\alpha+${ftex(y)}$ を解くと $\\alpha=${ftex(c)}$。両式を引いて $p_{n+1}-${ftex(c)}=${fpa(r)}\\left(p_n-${ftex(c)}\\right)$。`,
      `$p_0=1$（はじめは A）なので、$p_n-${ftex(c)}$ は初項 $1-${ftex(c)}=${ftex(K)}$、公比 $${ftex(r)}$ の等比数列。$p_n=${ftex(c)}+${ftex(K)}\\left(${ftex(r)}\\right)^n$。`,
      `確かめ：$n=1$ で $${ftex(c)}+${ftex(K)}\\cdot${fpa(r)}=${ftex(fadd(c, fmul(K, r)))}$。直接考えると1回目に A にとどまる確率 $\\dfrac{${6 - u}}{6}=${ftex(fr(6 - u, 6))}$ で一致する。`,
      `よくあるまちがい：$p_{n+1}=\\dfrac{${6 - u}}{6}p_n+\\dfrac{${v}}{6}p_n$ のように、B にいる確率を $1-p_n$ にし忘れる。また、初項を $p_1$ にするか $p_0$ にするかで指数が1ずれる。`,
    ],
    v: { u, v },
  };
});

add("x7-walk", "prob", "A", 5, "数直線上の移動と鏡像の原理", (t, F) => {
  const pk = t.pick(["half", "half", "third", "twothird"]);
  const n = t.ri(5, pk === "half" ? 10 : 8), k = t.ri(0, n - 2);
  need((n + k) % 2 === 0);
  const j = (n + k) / 2, cnt = C(n, j) - C(n, j + 1);
  need(cnt > 0 && C(n, j + 1) > 0);
  const p = pk === "half" ? fr(1, 2) : pk === "third" ? fr(1, 3) : fr(2, 3);
  const prob = fmul(fi(cnt), fr(p[0] ** j * (p[1] - p[0]) ** (n - j), p[1] ** n));
  const how = pk === "half" ? "硬貨を1回投げ、表なら正の向きに $1$、裏なら負の向きに $1$ 動く" : pk === "third" ? "さいころを1回投げ、$1,\\ 2$ の目なら正の向きに $1$、それ以外なら負の向きに $1$ 動く" : "さいころを1回投げ、$1$ から $4$ の目なら正の向きに $1$、それ以外なら負の向きに $1$ 動く";
  const pt = ftex(p), qt = ftex(fr(p[1] - p[0], p[1]));
  return {
    q: `数直線上の原点に点 P がある。${how}。これを $${n}$ 回行ったとき、P が座標 $${k}$ の点にあり、しかも途中で一度も座標 $-1$ の点に達しない確率を求めよ。また、そのような動き方は何通りあるか。`,
    form: `$${F.n(cnt)}$ 通り、確率 $${F.f(prob)}$`,
    steps: [
      `座標 $${k}$ に着くには、正の向きが $${j}$ 回、負の向きが $${n - j}$ 回。動き方は全部で $_{${n}}\\mathrm{C}_{${j}}=${C(n, j)}$ 通り`,
      `途中で $-1$ に達する動き方は、最初に $-1$ に達した後を折り返すと、$-2$ から $${k}$ へ行く動き方と1対1。正の向き $${j + 1}$ 回で $_{${n}}\\mathrm{C}_{${j + 1}}=${C(n, j + 1)}$ 通り`,
      `条件を満たす動き方：$${C(n, j)}-${C(n, j + 1)}=${cnt}$ 通り`,
      `1通りの確率は $\\left(${pt}\\right)^{${j}}\\left(${qt}\\right)^{${n - j}}$ なので、求める確率は $${ftex(prob)}$`,
    ],
    point: "「一度も〜に達しない」は全体から「達する」を引く。達する道は、最初に達した点から先を折り返して数える（鏡像の原理）。",
    detail: [
      `方針：まず「${n} 回後に $${k}$ にいる動き方」を全部数え、そこから「途中で $-1$ に達するもの」を引く。引くほうは折り返しで数えやすい形に変える。`,
      `全体：正の向きを $a$ 回、負の向きを $b$ 回とすると $a+b=${n}$、$a-b=${k}$ より $a=${j}$、$b=${n - j}$。並べ方は $_{${n}}\\mathrm{C}_{${j}}=${C(n, j)}$ 通り。`,
      `理由（折り返し）：$-1$ に達する道で、最初に $-1$ に着くまでの部分を $x=-1$ について折り返すと、原点の鏡像 $-2$ から出発して $${k}$ に着く道になる。逆も1つずつ対応する。`,
      `$-2$ から $${k}$ へは $${k + 2}$ 進むので、正の向き $${j + 1}$ 回・負の向き $${n - j - 1}$ 回。$_{${n}}\\mathrm{C}_{${j + 1}}=${C(n, j + 1)}$ 通り。`,
      `条件を満たす動き方：$${C(n, j)}-${C(n, j + 1)}=${cnt}$ 通り。`,
      `確率：どの動き方も正 $${j}$ 回・負 $${n - j}$ 回なので、確率はどれも $\\left(${pt}\\right)^{${j}}\\left(${qt}\\right)^{${n - j}}$。$${cnt}$ 倍して $${ftex(prob)}$。`,
      `確かめ：小さい回数（たとえば $2$ 回で $0$ に着く）で考えると、全体 $2$ 通りのうち「負→正」は $-1$ に達するので $1$ 通り。式でも $_2\\mathrm{C}_1-{}_2\\mathrm{C}_2=1$ で合う。`,
      `よくあるまちがい：「$-1$ に達しない」を「最後に $0$ 以上」とだけ考え、$_{${n}}\\mathrm{C}_{${j}}$ をそのまま答える。また、折り返しの出発点を $-1$ にしてしまう（正しくは $-2$）。`,
    ],
    v: { n, k, p },
  };
});

/* ================= 整数 ================= */
add("x7-diocount", "intg", "A", 4, "1次不定方程式の自然数解の個数", (t, F) => {
  const a = t.ri(2, 9), b = t.ri(2, 9), c = t.ri(40, 160);
  need(a !== b && gcd(a, b) === 1);
  const sols = [];
  for (let x = 1; a * x < c; x++) if ((c - a * x) % b === 0 && c - a * x > 0) sols.push([x, (c - a * x) / b]);
  need(sols.length >= 2 && sols.length <= 12);
  const [x0, y0] = sols[0], cnt = sols.length, xl = sols[cnt - 1][0];
  return {
    q: `方程式 $${a}x+${b}y=${c}$ を満たす正の整数の組 $(x,\\ y)$ は何組あるか。また、そのうち $x$ が最小のものを求めよ。`,
    form: `$${F.n(cnt)}$ 組、$(x,\\ y)=(${F.n(x0)},\\ ${F.n(y0)})$`,
    steps: [
      `1組の解をさがす：$x=${x0}$ のとき $${b}y=${c - a * x0}$、$y=${y0}$`,
      `$${a}(x-${x0})=-${b}(y-${y0})$。$${a}$ と $${b}$ は互いに素なので $x-${x0}=${b}k$、$y-${y0}=-${a}k$（$k$ は整数）`,
      `$x=${x0}+${b}k\\ge1$、$y=${y0}-${a}k\\ge1$ より $0\\le k\\le${cnt - 1}$`,
      `よって $${cnt}$ 組。$x$ が最小なのは $k=0$ の $(${x0},\\ ${y0})$`,
    ],
    point: "1組見つけて引き算し、「互いに素なら割り切れる」で一般解を出す。正の条件で $k$ の範囲をしぼる。",
    detail: [
      `方針：まず1組の整数解を見つけ、もとの式と引き算して一般解 $x=x_0+${b}k,\\ y=y_0-${a}k$ を作る。正の整数という条件で $k$ の範囲を決めて数える。`,
      `1組：$${b}y=${c}-${a}x$ が $${b}$ の倍数になる $x$ をさがすと、正で最小の $x=${x0}$（$y=${y0}$）。`,
      `引き算：$${a}x+${b}y=${c}$ と $${a}\\cdot${x0}+${b}\\cdot${y0}=${c}$ を引いて $${a}(x-${x0})=-${b}(y-${y0})$。`,
      `理由：$${a}$ と $${b}$ は互いに素なので、左辺が $${b}$ の倍数になるには $x-${x0}$ が $${b}$ の倍数でなければならない。$x-${x0}=${b}k$ とおくと $y-${y0}=-${a}k$。`,
      `範囲：$x=${x0}+${b}k\\ge1$ から $k\\ge0$、$y=${y0}-${a}k\\ge1$ から $k\\le${ftex(fr(y0 - 1, a))}$。整数 $k$ は $0$ から $${cnt - 1}$ の $${cnt}$ 個。`,
      `答え：$${cnt}$ 組。$x$ が最小なのは $(${x0},\\ ${y0})$、最大なのは $(${xl},\\ ${sols[cnt - 1][1]})$。`,
      `確かめ：$${a}\\cdot${x0}+${b}\\cdot${y0}=${c}$、$${a}\\cdot${xl}+${b}\\cdot${sols[cnt - 1][1]}=${c}$ で、どちらも成り立つ。`,
      `よくあるまちがい：$y\\ge1$ でなく $y\\ge0$ で数えて1組多くなる。一般解の $x$ と $y$ の係数を入れかえて $x=x_0+${a}k$ としてしまう。`,
    ],
    v: { a, b, c },
  };
});

/* ================= 複素数平面 ================= */
const CN = [
  { tex: "1+i", deg: 45, m2: 2 }, { tex: "1-i", deg: -45, m2: 2 }, { tex: "-1+i", deg: 135, m2: 2 },
  { tex: "1+\\sqrt{3}i", deg: 60, m2: 4 }, { tex: "\\sqrt{3}+i", deg: 30, m2: 4 }, { tex: "-1+\\sqrt{3}i", deg: 120, m2: 4 },
  { tex: "\\sqrt{3}-i", deg: -30, m2: 4 }, { tex: "1-\\sqrt{3}i", deg: -60, m2: 4 }, { tex: "-\\sqrt{3}+i", deg: 150, m2: 4 },
];
const modT = (m2) => (m2 === 1 ? "1" : m2 === 2 ? "\\sqrt{2}" : m2 === 4 ? "2" : "?");
add("x7-cplxpow", "cplx", "C", 3, "極形式と累乗が正の実数になる条件", (t, F) => {
  const u = t.pick(CN), w = t.ri(0, 2) ? t.pick(CN) : null;
  need(!w || w !== u);
  const phi = w ? u.deg - w.deg : u.deg, ph = ((phi % 360) + 360) % 360;
  need(ph !== 0);
  const n = 360 / gcd(ph, 360);
  need(n <= 12);
  const M2 = w ? fr(u.m2, w.m2) : fi(u.m2);
  let val;
  if (n % 2) { need(M2[0] === M2[1]); val = fi(1); } else val = [M2[0] ** (n / 2), M2[1] ** (n / 2)];
  const zt = w ? `\\dfrac{${u.tex}}{${w.tex}}` : u.tex;
  const polar = (c) => `${modT(c.m2)}\\left(\\cos${pit(fr(c.deg, 180))}+i\\sin${pit(fr(c.deg, 180))}\\right)`;
  const modz = M2[0] === M2[1] ? "1" : M2[0] === 2 && M2[1] === 1 ? "\\sqrt{2}" : M2[0] === 1 && M2[1] === 2 ? "\\dfrac{1}{\\sqrt{2}}" : modT(M2[0]);
  return {
    q: `$z=${zt}$ とする。$z^n$ が正の実数となる最小の自然数 $n$ と、そのときの $z^n$ の値を求めよ。`,
    form: `$n=${F.n(n)}$、$z^n=${F.f(val)}$`,
    steps: [
      w ? `$${u.tex}=${polar(u)}$、$${w.tex}=${polar(w)}$` : `$z=${polar(u)}$`,
      w ? `割り算は「絶対値は割る・偏角は引く」：$|z|=${modz}$、$\\arg z=${pit(fr(phi, 180))}$` : `$|z|=${modz}$、$\\arg z=${pit(fr(phi, 180))}$`,
      `ド・モアブルの定理より $\\arg z^n=n\\times${phi < 0 ? `\\left(${pit(fr(phi, 180))}\\right)` : pit(fr(phi, 180))}$。これが $2\\pi$ の倍数になる最小の $n$ は $${n}$`,
      `$z^n=|z|^{${n}}=${ftex(val)}$`,
    ],
    point: "累乗は極形式で。$z^n$ が正の実数 ⇔ 偏角の $n$ 倍が $2\\pi$ の整数倍。",
    v: { u: u.tex, w: w ? w.tex : null },
  };
});

add("x7-cplxinv", "cplx", "C", 4, "w=1/z による円の像", (t, F) => {
  const a = t.ri(-3, 3), b = t.pick([-3, -2, -1, 1, 2, 3]), r = t.ri(1, 4);
  const D = a * a + b * b - r * r;
  need(D !== 0);
  const cx = fr(a, D), cy = fr(-b, D), R = fr(r, Math.abs(D));
  const g = ctex(a, b), gb = ctex(a, -b);
  return {
    q: `複素数 $z$ が $|z-(${g})|=${r}$ を満たしながら動くとき、$w=\\dfrac{1}{z}$ が表す点は円をえがく。その円の中心を表す複素数と半径を求めよ。`,
    form: `中心 $${F.f(cx)}+\\left(${F.f(cy)}\\right)i$、半径 $${F.f(R)}$`,
    steps: [
      `$z=\\dfrac1w$ を代入：$\\left|\\dfrac1w-(${g})\\right|=${r}$ → $|1-(${g})w|=${r}|w|$`,
      `両辺を2乗：$\\{1-(${g})w\\}\\{1-(${gb})\\overline{w}\\}=${cf(r * r)}w\\overline{w}$`,
      `整理：$${cf(D)}w\\overline{w}-(${g})w-(${gb})\\overline{w}+1=0$`,
      `$\\left|w-(${cft(cx, cy)})\\right|^2=${ftex(fr(r * r, D * D))}$。中心 $${cft(cx, cy)}$、半径 $${ftex(R)}$`,
    ],
    point: "$w$ の満たす式を作るには $z$ を $w$ で表して代入する。$|\\alpha|^2=\\alpha\\overline{\\alpha}$ で2乗をはずす。",
    detail: [
      `方針：$z$ の条件はわかっているので、$z=\\dfrac1w$ を代入して $w$ の条件にする。絶対値の式は2乗して $\\alpha\\overline\\alpha$ の形にすると計算できる。`,
      `代入：$\\left|\\dfrac{1-(${g})w}{w}\\right|=${r}$ より $|1-(${g})w|=${r}|w|$（$w\\ne0$）。`,
      `2乗：$|\\alpha|^2=\\alpha\\overline\\alpha$ を使い、$\\{1-(${g})w\\}\\{1-(${gb})\\overline w\\}=${cf(r * r)}w\\overline w$。`,
      `展開：$1-(${g})w-(${gb})\\overline w+${cf(a * a + b * b)}w\\overline w=${cf(r * r)}w\\overline w$、つまり $${cf(D)}w\\overline w-(${g})w-(${gb})\\overline w+1=0$。`,
      `理由：$w\\overline w-\\overline\\gamma\\,\\overline w-\\gamma w$ の形は $|w-\\delta|^2$ に直せる。$${D}$ で割って $\\left|w-(${cft(cx, cy)})\\right|^2=\\dfrac{${a * a + b * b}}{${D * D}}-\\dfrac{1}{${D}}=\\dfrac{${r * r}}{${D * D}}$。`,
      `答え：中心 $${cft(cx, cy)}$、半径 $\\dfrac{${r}}{${Math.abs(D)}}=${ftex(R)}$。`,
      `確かめ：$z=${ctex(a + r, b)}$（円上の点）のとき $w=\\dfrac{1}{${ctex(a + r, b)}}$。この点と中心の距離を計算すると半径 $${ftex(R)}$ になる。`,
      `よくあるまちがい：中心を $\\dfrac{1}{${g}}$（もとの中心の逆数）としてしまう。円の中心は円の中心に移らない。また、共役の $\\overline{\\gamma}=${gb}$ の符号をまちがえる。`,
    ],
    v: { a, b, r },
  };
});

add("x7-rootprod", "cplx", "C", 5, "1のn乗根の積と和", (t, F) => {
  const kind = t.pick(["prod", "prod1", "sum"]), n = t.ri(3, 8);
  const list = (f) => (n - 1 <= 3 ? Array.from({ length: n - 1 }, (_, i) => f(i + 1)).join("") : `${f(1)}${f(2)}\\cdots${f(n - 1)}`);
  const listS = (f) => (n - 1 <= 3 ? Array.from({ length: n - 1 }, (_, i) => f(i + 1)).join("+") : `${f(1)}+${f(2)}+\\cdots+${f(n - 1)}`);
  const al = (k) => (k === 1 ? "\\alpha" : `\\alpha^{${k}}`);
  const head = `$\\alpha=\\cos\\dfrac{2\\pi}{${n}}+i\\sin\\dfrac{2\\pi}{${n}}$ とする。`;
  const common = [
    `方針：$\\alpha^0,\\ \\alpha,\\ \\dots,\\ \\alpha^{${n - 1}}$ は $z^{${n}}=1$ の ${n} 個の解すべて。だから $z^{${n}}-1=(z-1)(z-\\alpha)\\cdots(z-\\alpha^{${n - 1}})$ と因数分解できる。`,
    `理由：ド・モアブルの定理より $(\\alpha^k)^{${n}}=(\\alpha^{${n}})^k=1$。$k=0,\\dots,${n - 1}$ の $\\alpha^k$ は偏角がすべてちがうので異なる ${n} 個の解で、${n} 次方程式の解はこれで全部。`,
  ];
  if (kind === "sum") {
    const val = fr(n - 1, 2);
    return {
      q: `${head}$${listS((k) => `\\dfrac{1}{1-${al(k)}}`)}$ の値を求めよ。`,
      form: `$${F.f(val)}$`,
      steps: [
        `$\\alpha^{${n}}=1$ より $\\alpha^{${n}-k}=\\dfrac{1}{\\alpha^k}$。$k$ と $${n}-k$ の項を組にする`,
        `$\\dfrac{1}{1-\\beta}+\\dfrac{1}{1-\\frac{1}{\\beta}}=\\dfrac{1}{1-\\beta}-\\dfrac{\\beta}{1-\\beta}=1$（$\\beta=\\alpha^k$）`,
        `$${n - 1}$ 個の項を2つずつ組にすると、和は $\\dfrac{${n - 1}}{2}=${ftex(val)}$`,
      ],
      point: "1の $n$ 乗根は $\\alpha^k$ と $\\alpha^{n-k}=\\dfrac{1}{\\alpha^k}$ が組になる。組にすると式がきれいに消える。",
      detail: [
        `方針：項を1つずつ計算せず、$\\alpha^k$ と $\\alpha^{${n}-k}$ の項を組にして和を出す。`,
        `理由：$\\alpha^{${n}}=1$ なので $\\alpha^{${n}-k}=\\alpha^{${n}}\\cdot\\alpha^{-k}=\\dfrac{1}{\\alpha^k}$。どちらも $1$ ではないので分母は $0$ にならない。`,
        `組の和：$\\beta=\\alpha^k$ として $\\dfrac{1}{1-\\frac1\\beta}=\\dfrac{\\beta}{\\beta-1}=-\\dfrac{\\beta}{1-\\beta}$。足すと $\\dfrac{1-\\beta}{1-\\beta}=1$。`,
        `数える：$k=1,\\dots,${n - 1}$ の項を $k$ と $${n}-k$ で組にする。${n % 2 === 0 ? `$k=${n / 2}$ は自分自身と組になり（$\\alpha^{${n / 2}}=-1$）、その項は $\\dfrac{1}{2}$。` : "どの項も相手がいる。"}`,
        `合計：組の和 $1$ が $\\dfrac{${n - 1}}{2}$ 組分なので、和は $${ftex(val)}$。`,
        `確かめ：$n=3$ なら $\\dfrac{1}{1-\\omega}+\\dfrac{1}{1-\\omega^2}=\\dfrac{2-\\omega-\\omega^2}{1-\\omega-\\omega^2+1}=\\dfrac{3}{3}=1$（$\\omega+\\omega^2=-1$）で、$\\dfrac{3-1}{2}=1$ と合う。`,
        `よくあるまちがい：分母を有理化しようとして $\\cos,\\ \\sin$ の計算に入り、終わらなくなる。また、$k=0$ の項（分母が $0$）を入れてしまう。`,
      ],
      v: { kind, n },
    };
  }
  const a = kind === "prod1" ? 1 : t.pick([2, 3, -2]);
  const val = a === 1 ? n : (a ** n - 1) / (a - 1);
  const polyT = n === 3 ? "1+z+z^2" : n === 4 ? "1+z+z^2+z^3" : `1+z+z^2+\\cdots+z^{${n - 1}}`;
  const facT = list((k) => `(z-${al(k)})`);
  need(Math.abs(val) <= 5000);
  return {
    q: `${head}$${list((k) => `(${a}-${al(k)})`)}$ の値を求めよ。`,
    form: `$${F.n(val)}$`,
    steps: [
      `$z^{${n}}-1=(z-1)${facT}$`,
      `両辺を $z-1$ で割ると $${polyT}=${facT}$`,
      `$z=${a}$ を代入して $${a === 1 ? `1+1+\\cdots+1=${n}` : `\\dfrac{${pa(a)}^{${n}}-1}{${pa(a)}-1}=${val}`}$`,
    ],
    point: "$z^n-1=\\displaystyle\\prod_{k=0}^{n-1}(z-\\alpha^k)$ が出発点。$z-1$ で割った式に、知りたい値を代入する。",
    detail: [
      ...common,
      `$z-1$ で割る：$${polyT}=${facT}$。これはすべての $z$ で成り立つ恒等式。`,
      `代入：右辺に $z=${a}$ を入れたものが求める積。左辺は $${a === 1 ? `1+1+\\cdots+1=${n}` : `1+${pa(a)}+\\cdots+${pa(a)}^{${n - 1}}=\\dfrac{${pa(a)}^{${n}}-1}{${pa(a)}-1}=\\dfrac{${a ** n - 1}}{${a - 1}}=${val}`}$。`,
      `確かめ：$n=3$、$\\omega=\\alpha$ なら $(${a}-\\omega)(${a}-\\omega^2)=${a * a}-${pa(a)}(\\omega+\\omega^2)+\\omega^3=${a * a}+${pa(a)}+1=${a * a + a + 1}$。式でも $1+${pa(a)}+${pa(a)}^2=${a * a + a + 1}$ で合う。`,
      `よくあるまちがい：${a === 1 ? "$z^{" + n + "}-1$ に $z=1$ を直接代入して $0$ とする（$z-1$ で割ってから代入する）。" : `$z^{${n}}-1$ に直接 $z=${a}$ を入れて $${a ** n - 1}$ とし、$z-1$ の因数（$${a - 1}$）で割り忘れる。`}`,
    ],
    v: { kind, n, a },
  };
});

/* ---------- 外から使う ---------- */
export const MATH4_TYPES = T;
// 既存の単元に追加する型（units.js・add_premium.js の単元 id）
export const MATH4_UNIT_TYPES = {
  "m-quadeq": ["x7-rootsrange"],
  "m-tri": ["x7-bisect120", "x7-cyclic"],
  "m-prob": ["x7-bayes", "x7-maxdist", "x7-walk"],
  "m-int": ["x7-diocount"],
  "m2-expr": ["x7-symroot", "x7-remsq"],
  "m2-trig": ["x7-sinpcos", "x7-trigineq"],
  "m2-explog": ["x7-logquad"],
  "m2-diff": ["x7-cubick"],
  "m2-integ": ["x7-tanarea", "x7-funceq"],
  "m2-seq": ["x7-arithmax", "x7-recfrac", "x7-markov"],
  "m2-vec": ["x7-vecinter", "x7-spacefoot"],
  "m3-diff": ["x7-lnmax"],
  "m3-integ": ["x7-volrot", "x7-partint"],
  "m3-cplx": ["x7-cplxpow", "x7-cplxinv", "x7-rootprod"],
  "pm-quad": ["x7-rootsrange"],
  "pm-trig": ["x7-sinpcos", "x7-trigineq"],
  "pm-calc": ["x7-tanarea"],
  "pm-seq": ["x7-recfrac", "x7-markov"],
  "pm-vec": ["x7-spacefoot"],
  "pm-prob": ["x7-maxdist", "x7-walk"],
  "pm-int": ["x7-diocount"],
  "pm-cplx": ["x7-cplxinv", "x7-rootprod"],
};
const hashStr = (str) => { let x = 5381; for (const ch of str) x = (Math.imul(x, 33) + ch.codePointAt(0)) | 0; return "h" + (x >>> 0).toString(36) + str.length; };
const cache = new Map();
export function makeProblem4(id, seed) {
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
      const p = { id, seed, lv: tpl.lv, title: tpl.title, ...out, labels: Object.keys(F.ans), key: F.ans, opts: F.opts, sig: hashStr(out.q + out.form) };
      if (globalThis.__MATH4_TEST__) globalThis.__MATH4_TEST__.set(key, v); // テスト用（ふだんは何もしない）
      cache.set(key, p);
      return p;
    } catch (e) { if (!(e instanceof Retry)) throw e; }
  }
  throw new Error("問題を作れませんでした: " + id);
}
