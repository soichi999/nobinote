// 毎日の数学ⅢC：共通テスト・2次試験の基本〜標準の短い問題。問題文・解説はすべてこのアプリ用に自作。
// 数値は seed（種）から決まるので、まちがえた問は別の数値で出せる。作りは math_kit.js を参照。
import { collector, makeCourse, need, gcd, poly, cf1, cfn, xm, par, frT, frS, radT, sgnBox } from "./math_kit.js";

const FIELDS = {
  lim: "極限", diff: "微分法", int: "積分法", vec: "ベクトル", curve: "平面上の曲線", cplx: "複素数平面",
};
const LEVELS = {
  1: { name: "基本", note: "教科書の公式をそのまま使う問題" },
  2: { name: "標準", note: "共通テスト・2次試験の小問レベル" },
  3: { name: "発展", note: "2次試験の大問の一部・考え方の組み合わせ" },
};
const { T, add } = collector();

const cx = (a, b) => { let s = a ? `${a}` : ""; if (b) s += (b < 0 ? "-" : a ? "+" : "") + (Math.abs(b) === 1 ? "" : Math.abs(b)) + "i"; return s || "0"; };
// 「＋\dfrac{3}{n}」の形の項
const fT = (c, den) => (c ? `${c < 0 ? "-" : "+"}\\dfrac{${Math.abs(c)}}{${den}}` : "");
// 角（度）を π の式に
const angT = (deg) => { deg = ((deg % 360) + 360) % 360; if (!deg) return "0"; const g = gcd(deg, 180), p = deg / g, q = 180 / g; return q === 1 ? (p === 1 ? "\\pi" : `${p}\\pi`) : `\\dfrac{${p === 1 ? "" : p}\\pi}{${q}}`; };
// a+b√3 の形どうしの計算（[a, b]）。複素数は [実部, 虚部]
const mul3 = ([a, b], [c, d]) => [a * c + 3 * b * d, a * d + b * c];
const add3 = ([a, b], [c, d]) => [a + c, b + d];
const neg3 = ([a, b]) => [-a, -b];
const cmul = ([r1, i1], [r2, i2]) => [add3(mul3(r1, r2), neg3(mul3(i1, i2))), add3(mul3(r1, i2), mul3(i1, r2))];
const cpow = (z, n) => { let w = [[1, 0], [0, 0]]; for (let k = 0; k < n; k++) w = cmul(w, z); return w; };
const v3T = ([a, b]) => (b === 0 ? `${a}` : a === 0 ? radT(b, 3) : `${a}${b < 0 ? "-" : "+"}${radT(Math.abs(b), 3)}`);
const v3F = (F, [a, b]) => (b === 0 ? F.n(a) : F.rad(b, 3));
const vecT = (v) => `(${v.join(",\\ ")})`;
const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);

/* ---------- 極限 ---------- */
add("lim-rational", "lim", "分数式の極限", 1, (t, F) => {
  const a = t.ri(-5, 5), b = t.ri(-6, 6), c = t.ri(-6, 6), d = t.ri(1, 6), e = t.ri(-6, 6); need(a && e && a % d !== 0);
  return {
    q: `$\\displaystyle\\lim_{n\\to\\infty}\\dfrac{${poly([a, b, c], "n")}}{${poly([d, 0, e], "n")}}$ を求めよ。`,
    form: `$${F.fr(a, d)}$`,
    steps: [
      `分母の最高次 $n^2$ で分母・分子を割る：$\\dfrac{${a}${fT(b, "n")}${fT(c, "n^2")}}{${d}${fT(e, "n^2")}}$`,
      `$n\\to\\infty$ で $\\dfrac{1}{n}\\to 0$、$\\dfrac{1}{n^2}\\to 0$ なので、極限は $\\dfrac{${a}}{${d}}${frT(a, d) === `\\dfrac{${a}}{${d}}` ? "" : `=${frT(a, d)}`}$`,
    ],
    point: `$\\dfrac{\\infty}{\\infty}$ の形は、分母の最高次の項で分母・分子を割る。次数が同じなら、極限は最高次の係数の比。`,
  };
});

const RS = [[1, 2], [-1, 2], [1, 3], [2, 3], [-1, 3], [-2, 3], [1, 4], [3, 4], [-1, 4], [2, 5], [-3, 5]];
add("lim-geoseries", "lim", "無限等比級数", 1, (t, F) => {
  const [p, q] = t.pick(RS), a = t.ri(1, 9);
  return {
    q: `無限等比級数 $${a}${frS(a * p, q)}${frS(a * p * p, q * q)}+\\cdots$ の和を求めよ。`,
    form: `$${F.fr(a * q, q - p)}$`,
    steps: [
      `初項 $${a}$、公比 $r=${frT(p, q)}$。$|r|<1$ なので収束する`,
      `和は $\\dfrac{a}{1-r}=\\dfrac{${a}}{1${frS(-p, q)}}=\\dfrac{${a}}{${frT(q - p, q)}}=${frT(a * q, q - p)}$`,
    ],
    point: `無限等比級数は $|r|<1$ のとき収束し、和は $\\dfrac{a}{1-r}$。公比は「2項目 ÷ 初項」で求める。`,
  };
});

add("lim-sin", "lim", "三角関数の極限", 1, (t, F) => {
  const a = t.ri(2, 6), b = t.ri(2, 6), k = t.ri(0, 2); need(a !== b || k === 2);
  const ax = `${a}x`, bx = `${b}x`;
  const v = k === 2 ? [a * a, 2] : [a, b];
  const q = [`\\dfrac{\\sin ${ax}}{${bx}}`, `\\dfrac{\\sin ${ax}}{\\sin ${bx}}`, `\\dfrac{1-\\cos ${ax}}{x^2}`][k];
  const steps = [
    [`$\\dfrac{\\sin ${ax}}{${bx}}=\\dfrac{\\sin ${ax}}{${ax}}\\cdot\\dfrac{${a}}{${b}}$`, `$\\dfrac{\\sin ${ax}}{${ax}}\\to 1$ なので、極限は $${frT(a, b)}$`],
    [`$\\dfrac{\\sin ${ax}}{\\sin ${bx}}=\\dfrac{\\sin ${ax}}{${ax}}\\cdot\\dfrac{${bx}}{\\sin ${bx}}\\cdot\\dfrac{${a}}{${b}}$`, `前の2つはどちらも $1$ に近づくので、極限は $${frT(a, b)}$`],
    [`分母・分子に $1+\\cos ${ax}$ を掛ける：$\\dfrac{\\sin^2 ${ax}}{x^2(1+\\cos ${ax})}=\\left(\\dfrac{\\sin ${ax}}{${ax}}\\right)^2\\cdot\\dfrac{${a * a}}{1+\\cos ${ax}}$`, `$x\\to 0$ で $1^2\\cdot\\dfrac{${a * a}}{2}=${frT(a * a, 2)}$`],
  ][k];
  return {
    q: `$\\displaystyle\\lim_{x\\to 0}${q}$ を求めよ。`,
    form: `$${F.fr(v[0], v[1])}$`,
    steps,
    point: `$\\displaystyle\\lim_{\\theta\\to 0}\\dfrac{\\sin\\theta}{\\theta}=1$ が使える形（sin の中と分母を同じにする）に変形する。$1-\\cos$ は $1+\\cos$ を掛ける。`,
  };
});

add("lim-root", "lim", "根号を含む極限", 2, (t, F) => {
  const a = t.ri(-6, 6), b = t.ri(-5, 5), c = t.ri(-6, 6), two = t.ri(0, 1) === 1; need(a && (two ? c !== a && c : b));
  const A = two ? a - c : a;
  const q = two ? `\\sqrt{${poly([1, a, 0], "n")}}-\\sqrt{${poly([1, c, 0], "n")}}` : `\\sqrt{${poly([1, a, b], "n")}}-n`;
  return {
    q: `$\\displaystyle\\lim_{n\\to\\infty}\\left(${q}\\right)$ を求めよ。`,
    form: `$${F.fr(A, 2)}$`,
    steps: two ? [
      `分子の有理化：$\\dfrac{(n^2${cfn(a, "n")})-(n^2${cfn(c, "n")})}{\\sqrt{${poly([1, a, 0], "n")}}+\\sqrt{${poly([1, c, 0], "n")}}}=\\dfrac{${A}n}{\\sqrt{${poly([1, a, 0], "n")}}+\\sqrt{${poly([1, c, 0], "n")}}}$`,
      `分母・分子を $n$ で割る：$\\dfrac{${A}}{\\sqrt{1${fT(a, "n")}}+\\sqrt{1${fT(c, "n")}}}\\to\\dfrac{${A}}{2}${frT(A, 2) === `\\dfrac{${A}}{2}` ? "" : `=${frT(A, 2)}`}$`,
    ] : [
      `分子の有理化：$\\dfrac{(n^2${cfn(a, "n")}${cfn(b, "")})-n^2}{\\sqrt{${poly([1, a, b], "n")}}+n}=\\dfrac{${poly([a, b], "n")}}{\\sqrt{${poly([1, a, b], "n")}}+n}$`,
      `分母・分子を $n$ で割る：$\\dfrac{${a}${fT(b, "n")}}{\\sqrt{1${fT(a, "n")}${fT(b, "n^2")}}+1}\\to\\dfrac{${a}}{2}${frT(a, 2) === `\\dfrac{${a}}{2}` ? "" : `=${frT(a, 2)}`}$`,
    ],
    point: `$\\infty-\\infty$ の形で根号があれば、分子の有理化（$\\sqrt{A}+\\sqrt{B}$ を掛けて割る）。そのあと $n$ で割る。`,
  };
});

add("lim-def", "lim", "微分係数の定義", 2, (t, F) => {
  const c = t.ri(-4, 4), a = t.pick([-2, -1, 1, 2]), p = t.ri(1, 3), q = t.ri(1, 3);
  const fa = 3 * a * a + c, v = (p + q) * fa; need(v !== 0);
  const ph = p === 1 ? "h" : `${p}h`, qh = q === 1 ? "h" : `${q}h`;
  return {
    q: `$f(x)=${poly([1, 0, c, 0])}$ のとき、$\\displaystyle\\lim_{h\\to 0}\\dfrac{f(${a}+${ph})-f(${a}-${qh})}{h}$ を求めよ。`,
    form: `$${F.n(v)}$`,
    steps: [
      `$f(${a})$ をはさんで分ける：$\\dfrac{f(${a}+${ph})-f(${a})}{h}+\\dfrac{f(${a})-f(${a}-${qh})}{h}$`,
      `それぞれ $${p}\\cdot\\dfrac{f(${a}+${ph})-f(${a})}{${ph}}\\to ${p}f'(${a})$、$${q}\\cdot\\dfrac{f(${a}-${qh})-f(${a})}{-${qh}}\\to ${q}f'(${a})$`,
      `$f'(x)=${poly([3, 0, c])}$、$f'(${a})=${fa}$。極限は $${p + q}\\times ${par(fa)}=${v}$`,
    ],
    point: `$\\displaystyle\\lim_{h\\to 0}\\dfrac{f(a+h)-f(a)}{h}=f'(a)$ の形を作る。$h$ の係数に合わせて分母を調整するのがコツ。`,
  };
});

add("lim-recur", "lim", "漸化式と極限", 3, (t, F) => {
  const [p, q] = t.pick([[1, 2], [1, 3], [-1, 2], [2, 3], [1, 4], [-1, 3]]), s = t.ri(-5, 6), a1 = t.ri(-3, 5);
  need(s !== 0 && a1 * (q - p) !== s * q);
  const a3n = p * p * a1 + p * q * s + q * q * s;
  return {
    q: `$a_1=${a1}$、$a_{n+1}=${frT(p, q)}a_n${cfn(s, "")}$ で定められる数列 $\\{a_n\\}$ について、$a_3$ と $\\displaystyle\\lim_{n\\to\\infty}a_n$ を求めよ。`,
    form: `$a_3=${F.fr(a3n, q * q)}$、$\\displaystyle\\lim_{n\\to\\infty}a_n=${F.fr(s * q, q - p)}$`,
    steps: [
      `$a_2=${frT(p, q)}\\cdot ${par(a1)}${cfn(s, "")}=${frT(p * a1 + q * s, q)}$、$a_3=${frT(p, q)}\\cdot\\left(${frT(p * a1 + q * s, q)}\\right)${cfn(s, "")}=${frT(a3n, q * q)}$`,
      `$\\alpha=${frT(p, q)}\\alpha${cfn(s, "")}$ を解くと $\\alpha=${frT(s * q, q - p)}$。$a_{n+1}-\\alpha=${frT(p, q)}(a_n-\\alpha)$`,
      `$a_n-\\alpha=(a_1-\\alpha)\\left(${frT(p, q)}\\right)^{n-1}\\to 0$（公比の絶対値が $1$ より小さい）。よって $a_n\\to ${frT(s * q, q - p)}$`,
    ],
    point: `$a_{n+1}=ra_n+s$ で $|r|<1$ なら、$a_n$ は $\\alpha=r\\alpha+s$ の解 $\\alpha$ に収束する。$a_n-\\alpha$ が等比数列になるから。`,
  };
});

/* ---------- 微分法 ---------- */
add("diff-chain", "diff", "合成関数の微分", 1, (t, F) => {
  const a = t.ri(1, 3), b = t.ri(-3, 3), n = t.ri(3, 5), x0 = t.ri(-2, 2);
  const u = a * x0 + b, v = n * a * u ** (n - 1); need(u !== 0 && b !== 0 && Math.abs(v) <= 3000);
  return {
    q: `$f(x)=(${poly([a, b])})^{${n}}$ のとき、$f'(${x0})$ の値を求めよ。`,
    form: `$${F.n(v)}$`,
    steps: [
      `合成関数の微分：$f'(x)=${n}(${poly([a, b])})^{${n - 1}}\\cdot(${poly([a, b])})'=${n * a}(${poly([a, b])})^{${n - 1}}$`,
      `$x=${x0}$ を代入：$${n * a}\\times ${par(u)}^{${n - 1}}=${v}$`,
    ],
    point: `$\\{g(x)\\}^n$ の微分は $n\\{g(x)\\}^{n-1}\\cdot g'(x)$。中身の微分 $g'(x)$ を掛け忘れない。`,
  };
});

add("diff-exp", "diff", "積の微分（指数関数）", 1, (t, F) => {
  const a = t.pick([2, 3, -2, -3]), b = t.ri(-4, 4); need(b !== 0);
  return {
    q: `$f(x)=(${poly([1, 0, b])})e^{${a}x}$ を微分せよ。`,
    form: `$f'(x)=(${F.n(a)}x^2+2x${sgnBox(F, a * b)})e^{${a}x}$`,
    steps: [
      `積の微分：$f'(x)=(${poly([1, 0, b])})'e^{${a}x}+(${poly([1, 0, b])})(e^{${a}x})'$`,
      `$=2x\\,e^{${a}x}+(${poly([1, 0, b])})\\cdot ${a}e^{${a}x}$`,
      `$e^{${a}x}$ でくくる：$f'(x)=(${poly([a, 2, a * b])})e^{${a}x}$`,
    ],
    point: `$(fg)'=f'g+fg'$。$(e^{ax})'=ae^{ax}$。最後は $e^{ax}$ でくくって整理する。`,
  };
});

add("diff-max", "diff", "最大値（指数関数を含む）", 2, (t, F) => {
  const n = t.ri(1, 3), a = t.ri(1, 2); need(!(n === 1 && a === 1));
  const xn = n === 1 ? "x" : `x^{${n}}`, ea = a === 1 ? "" : a;
  return {
    q: `関数 $f(x)=${xn}e^{-${ea}x}\\ (x\\ge 0)$ の最大値と、そのときの $x$ の値を求めよ。`,
    form: `$x=${F.fr(n, a)}$ のとき最大値 $${F.fr(n ** n, a ** n)}e^{-${n}}$`,
    steps: [
      `$f'(x)=${n === 1 ? "" : n === 2 ? "2x" : `${n}x^{${n - 1}}`}e^{-${ea}x}-${ea}${xn}e^{-${ea}x}=${n === 1 ? "" : n === 2 ? "x" : `x^{${n - 1}}`}(${n}-${ea}x)e^{-${ea}x}$`,
      `$x>0$ で、$x<${frT(n, a)}$ なら $f'(x)>0$、$x>${frT(n, a)}$ なら $f'(x)<0$。$x=${frT(n, a)}$ で最大`,
      `最大値 $f\\left(${frT(n, a)}\\right)=\\left(${frT(n, a)}\\right)^{${n}}e^{-${n}}=${frT(n ** n, a ** n)}e^{-${n}}$`,
    ],
    point: `$x^ne^{-ax}$ は「増える $x^n$」と「減る $e^{-ax}$」の積。微分して $f'=0$ の前後の符号（増減表）で最大を決める。`,
  };
});

add("diff-tan-origin", "diff", "原点を通る接線", 2, (t, F) => {
  const a = t.pick([2, 3, 4]), lg = t.ri(0, 1) === 1;
  return lg ? {
    q: `曲線 $y=\\log ${a}x$ の接線のうち、原点を通るものについて、接点の $x$ 座標と接線の方程式を求めよ。`,
    form: `接点の $x$ 座標 $\\dfrac{e}{${F.n(a)}}$、接線 $y=\\dfrac{${F.n(a)}}{e}x$`,
    steps: [
      `接点を $(t,\\ \\log ${a}t)$ とする。$y'=\\dfrac{1}{x}$ なので接線は $y-\\log ${a}t=\\dfrac{1}{t}(x-t)$`,
      `原点を通る：$-\\log ${a}t=-1$、$${a}t=e$、$t=\\dfrac{e}{${a}}$`,
      `傾きは $\\dfrac{1}{t}=\\dfrac{${a}}{e}$。接線は $y=\\dfrac{${a}}{e}x$`,
    ],
    point: `「点を通る接線」は、接点を $t$ とおいて接線の式を作り、その点の座標を代入して $t$ を求める。`,
  } : {
    q: `曲線 $y=e^{${a}x}$ の接線のうち、原点を通るものについて、接点の $x$ 座標と接線の方程式を求めよ。`,
    form: `接点の $x$ 座標 $${F.fr(1, a)}$、接線 $y=${F.n(a)}ex$`,
    steps: [
      `接点を $(t,\\ e^{${a}t})$ とする。$y'=${a}e^{${a}x}$ なので接線は $y-e^{${a}t}=${a}e^{${a}t}(x-t)$`,
      `原点を通る：$-e^{${a}t}=-${a}te^{${a}t}$、$e^{${a}t}>0$ で割って $t=\\dfrac{1}{${a}}$`,
      `傾きは $${a}e^{1}=${a}e$。接線は $y=${a}ex$`,
    ],
    point: `「点を通る接線」は、接点を $t$ とおいて接線の式を作り、その点の座標を代入して $t$ を求める。`,
  };
});

add("diff-solid", "diff", "球に内接する立体の最大", 3, (t, F) => {
  const R = t.pick([3, 6, 9]), cyl = t.ri(0, 1) === 1;
  return cyl ? {
    q: `半径 $${R}$ の球に内接する直円柱のうち、体積が最大になるものの高さと体積を求めよ。`,
    form: `高さ $${F.rad(2 * R, 3, 3)}$、体積 $${F.rad(4 * R ** 3, 3, 9)}\\pi$`,
    steps: [
      `高さ $h$、底面の半径 $r$ とすると $r^2+\\left(\\dfrac{h}{2}\\right)^2=${R * R}$。体積 $V=\\pi r^2h=\\pi\\left(${R * R}h-\\dfrac{h^3}{4}\\right)\\ (0<h<${2 * R})$`,
      `$V'=\\pi\\left(${R * R}-\\dfrac{3}{4}h^2\\right)=0$ より $h^2=${4 * R * R / 3}$、$h=${radT(2 * R, 3, 3)}$（前後で $V'$ は正から負）`,
      `$r^2=${R * R}-${R * R / 3}=${2 * R * R / 3}$、$V=\\pi\\cdot ${2 * R * R / 3}\\cdot ${radT(2 * R, 3, 3)}=${radT(4 * R ** 3, 3, 9)}\\pi$`,
    ],
    point: `立体の最大・最小は、1つの文字（高さなど）で体積を表し、その範囲で微分する。球なら「中心からの距離」と三平方の定理。`,
  } : {
    q: `半径 $${R}$ の球に内接する直円錐のうち、体積が最大になるものの高さと体積を求めよ。`,
    form: `高さ $${F.n(4 * R / 3)}$、体積 $${F.fr(32 * R ** 3, 81)}\\pi$`,
    steps: [
      `球の中心から底面までの距離を $x\\ (0\\le x<${R})$ とすると、高さ $${R}+x$、底面の半径の2乗 $${R * R}-x^2$`,
      `$V=\\dfrac{\\pi}{3}(${R * R}-x^2)(${R}+x)$、$V'=\\dfrac{\\pi}{3}(${R}+x)(${R}-3x)=0$ より $x=${R / 3}$`,
      `高さ $${R}+${R / 3}=${4 * R / 3}$、$V=\\dfrac{\\pi}{3}\\cdot ${R * R - R * R / 9}\\cdot ${4 * R / 3}=${frT(32 * R ** 3, 81)}\\pi$`,
    ],
    point: `立体の最大・最小は、1つの文字で体積を表して微分する。円錐の頂点は球の表面、底面は中心の反対側にくる。`,
  };
});

/* ---------- 積分法 ---------- */
add("int-sub", "int", "置換積分", 1, (t, F) => {
  const k = t.ri(1, 3), m = t.ri(1, 3), up = k === 1 ? "e" : `e^{${k}}`, lm = m === 1 ? "\\log x" : `(\\log x)^{${m}}`;
  return {
    q: `$\\displaystyle\\int_{1}^{${up}}\\dfrac{${lm}}{x}\\,dx$ を求めよ。`,
    form: `$${F.fr(k ** (m + 1), m + 1)}$`,
    steps: [
      `$t=\\log x$ とおくと $dt=\\dfrac{1}{x}dx$。$x:1\\to ${up}$ のとき $t:0\\to ${k}$`,
      `$\\displaystyle\\int_0^{${k}}t^{${m}}\\,dt=\\left[\\dfrac{t^{${m + 1}}}{${m + 1}}\\right]_0^{${k}}=${frT(k ** (m + 1), m + 1)}$`,
    ],
    point: `$\\dfrac{1}{x}$ は $\\log x$ の微分。「中身の微分」が掛かっていれば、その中身を $t$ とおく。積分区間も $t$ に直す。`,
  };
});

add("int-parts", "int", "部分積分", 1, (t, F) => {
  const n = t.ri(1, 4), xn = n === 1 ? "x" : `x^{${n}}`;
  return {
    q: `$\\displaystyle\\int_{1}^{e}${xn}\\log x\\,dx$ を求めよ。`,
    form: `$\\dfrac{${n === 1 ? "" : F.n(n)}e^{${n + 1}}+${F.n(1)}}{${F.n((n + 1) ** 2)}}$`,
    steps: [
      `部分積分：$\\displaystyle\\int ${xn}\\log x\\,dx=\\dfrac{x^{${n + 1}}}{${n + 1}}\\log x-\\int\\dfrac{x^{${n + 1}}}{${n + 1}}\\cdot\\dfrac{1}{x}dx$`,
      `$=\\left[\\dfrac{x^{${n + 1}}}{${n + 1}}\\log x\\right]_1^e-\\dfrac{1}{${n + 1}}\\left[\\dfrac{x^{${n + 1}}}{${n + 1}}\\right]_1^e=\\dfrac{e^{${n + 1}}}{${n + 1}}-\\dfrac{e^{${n + 1}}-1}{${(n + 1) ** 2}}$`,
      `通分して $\\dfrac{${n === 1 ? "" : n}e^{${n + 1}}+1}{${(n + 1) ** 2}}$`,
    ],
    point: `$\\log x$ を含む積の積分は、$\\log x$ を微分する側にする部分積分。$\\int f g'=fg-\\int f'g$。`,
  };
});

add("int-volume", "int", "回転体の体積", 2, (t, F) => {
  const kind = t.ri(0, 1), k = t.ri(1, 3), a = t.ri(1, 2);
  if (kind === 0) return {
    q: `放物線 $y=x^2$ と直線 $y=${k === 1 ? "" : k}x$ で囲まれた部分を、$x$ 軸のまわりに1回転してできる立体の体積を求めよ。`,
    form: `$${F.fr(2 * k ** 5, 15)}\\pi$`,
    steps: [
      `交点は $x=0,\\ ${k}$。$0\\le x\\le ${k}$ では $${k === 1 ? "" : k}x\\ge x^2\\ge 0$`,
      `外側の円から内側の円を引く：$V=\\pi\\displaystyle\\int_0^{${k}}\\{(${k === 1 ? "" : k}x)^2-(x^2)^2\\}dx=\\pi\\left[\\dfrac{${k * k === 1 ? "" : k * k}x^3}{3}-\\dfrac{x^5}{5}\\right]_0^{${k}}$`,
      `$=\\pi\\left(${frT(k ** 5, 3)}-${frT(k ** 5, 5)}\\right)=${frT(2 * k ** 5, 15)}\\pi$`,
    ],
    point: `$x$ 軸まわりの回転体は $V=\\pi\\int y^2dx$。2つのグラフにはさまれた部分なら「外側の2乗 − 内側の2乗」。`,
  };
  const fx = `${a === 1 ? "" : a}x(${k}-x)`;
  return {
    q: `曲線 $y=${fx}$ と $x$ 軸で囲まれた部分を、$x$ 軸のまわりに1回転してできる立体の体積を求めよ。`,
    form: `$${F.fr(a * a * k ** 5, 30)}\\pi$`,
    steps: [
      `$x$ 軸との交点は $x=0,\\ ${k}$。$V=\\pi\\displaystyle\\int_0^{${k}}${a === 1 ? "" : a * a}x^2(${k}-x)^2dx$`,
      `$x^2(${k}-x)^2=${poly([1, -2 * k, k * k, 0, 0])}$ を積分：$\\left[\\dfrac{x^5}{5}-\\dfrac{${2 * k}x^4}{4}+\\dfrac{${k * k}x^3}{3}\\right]_0^{${k}}=${frT(k ** 5, 30)}$`,
      `$V=${a === 1 ? "" : `${a * a}\\times `}${frT(k ** 5, 30)}\\pi=${frT(a * a * k ** 5, 30)}\\pi$`,
    ],
    point: `$x$ 軸まわりの回転体は $V=\\pi\\int y^2dx$。$\\int_0^k x^2(k-x)^2dx=\\dfrac{k^5}{30}$ も覚えておくと速い。`,
  };
});

add("int-area-exp", "int", "指数関数で囲む面積", 2, (t, F) => {
  const k = t.ri(2, 7);
  return {
    q: `2つの曲線 $y=e^x$、$y=e^{-x}$ と直線 $x=\\log ${k}$ で囲まれた部分の面積を求めよ。`,
    form: `$${F.fr((k - 1) ** 2, k)}$`,
    steps: [
      `2曲線の交点は $x=0$。$0\\le x\\le\\log ${k}$ では $e^x\\ge e^{-x}$`,
      `$S=\\displaystyle\\int_0^{\\log ${k}}(e^x-e^{-x})dx=\\left[e^x+e^{-x}\\right]_0^{\\log ${k}}$`,
      `$=\\left(${k}+\\dfrac{1}{${k}}\\right)-2=${frT((k - 1) ** 2, k)}$`,
    ],
    point: `$e^{\\log k}=k$、$e^{-\\log k}=\\dfrac{1}{k}$。面積は「上の式 − 下の式」を交点から積分する。`,
  };
});

add("int-kubun", "int", "区分求積法", 2, (t, F) => {
  const c = t.ri(0, 2), m = t.ri(1, 3);
  const N = (c + 1) ** (m + 1) - c ** (m + 1), D = m + 1;
  const inner = `${c ? `${c}+` : ""}\\dfrac{k}{n}`, pw = m === 1 ? "" : `^{${m}}`;
  return {
    q: `$\\displaystyle\\lim_{n\\to\\infty}\\dfrac{1}{n}\\sum_{k=1}^{n}${m === 1 && !c ? inner : `\\left(${inner}\\right)${pw}`}$ を求めよ。`,
    form: `$${F.fr(N, D)}$`,
    steps: [
      `区分求積法：$\\displaystyle\\lim_{n\\to\\infty}\\dfrac{1}{n}\\sum_{k=1}^{n}f\\left(\\dfrac{k}{n}\\right)=\\int_0^1 f(x)\\,dx$。ここでは $f(x)=${c ? `(${c}+x)` : "x"}${pw}$`,
      `$\\displaystyle\\int_0^1 ${c ? `(${c}+x)` : "x"}${pw}\\,dx=\\left[\\dfrac{${c ? `(${c}+x)` : "x"}^{${m + 1}}}{${m + 1}}\\right]_0^1=\\dfrac{${(c + 1) ** (m + 1)}-${c ** (m + 1)}}{${m + 1}}=${frT(N, D)}$`,
    ],
    point: `$\\dfrac{1}{n}\\sum f\\left(\\dfrac{k}{n}\\right)$ は、幅 $\\dfrac{1}{n}$ の長方形の面積の和。$n\\to\\infty$ で $\\int_0^1 f(x)dx$ になる。`,
  };
});

add("int-eq", "int", "定積分を含む関数", 3, (t, F) => {
  const p = t.ri(1, 6), v2 = t.ri(0, 1) === 1, q = v2 ? t.pick([-1, 1, 3, 4]) : t.pick([-1, -2, 2, 3]);
  // C＝定積分の値（分数）、K＝q·C
  const [Cn, Cd] = v2 ? [2 * p, 3 * (2 - q)] : [p, 2 * (1 - q)];
  const Kn = q * Cn, Kd = Cd; need(Kn !== 0);
  const qq = (q < 0 ? "-" : "+") + (Math.abs(q) === 1 ? "" : Math.abs(q));
  return {
    q: `関数 $f(x)$ が $f(x)=${p === 1 ? "" : p}x${qq}\\displaystyle\\int_0^1 ${v2 ? "t\\," : ""}f(t)\\,dt$ を満たすとき、$f(x)$ を求めよ。`,
    form: `$f(x)=${p === 1 ? "" : p}x${(Kn * Kd < 0) ? "-" : "+"}${F.fr(Math.abs(Kn), Math.abs(Kd))}$`,
    steps: [
      `定積分は定数なので $C=\\displaystyle\\int_0^1 ${v2 ? "t\\," : ""}f(t)\\,dt$ とおくと $f(x)=${p === 1 ? "" : p}x${cfn(q, "C")}$`,
      v2 ? `$C=\\displaystyle\\int_0^1 t(${p === 1 ? "" : p}t${cfn(q, "C")})dt=${frT(p, 3)}${q < 0 ? "-" : "+"}${Math.abs(q) === 1 ? "" : `${Math.abs(q)}\\cdot`}\\dfrac{C}{2}$` : `$C=\\displaystyle\\int_0^1(${p === 1 ? "" : p}t${cfn(q, "C")})dt=${frT(p, 2)}${cfn(q, "C")}$`,
      `これを解いて $C=${frT(Cn, Cd)}$。よって $f(x)=${p === 1 ? "" : p}x${frS(Kn, Kd)}$`,
    ],
    point: `$\\int_0^1 f(t)dt$ のように上端・下端が定数の定積分は「ただの数」。$C$ とおいて、$f$ を代入して $C$ の方程式を作る。`,
  };
});

/* ---------- ベクトル ---------- */
add("vec-dot", "vec", "内積と大きさ", 1, (t, F) => {
  const p = t.ri(1, 4), q = t.ri(1, 4), d = t.ri(-(p * q - 1), p * q - 1), s = t.ri(1, 3), u = t.pick([1, 2, -1, -2]);
  const V = s * s * p * p + 2 * s * u * d + u * u * q * q; need(V > 0 && !(s === 1 && u === 1 && d === 0));
  const comb = `${s === 1 ? "" : s}\\vec{a}${u < 0 ? "-" : "+"}${Math.abs(u) === 1 ? "" : Math.abs(u)}\\vec{b}`;
  return {
    q: `$|\\vec{a}|=${p}$、$|\\vec{b}|=${q}$、$\\vec{a}\\cdot\\vec{b}=${d}$ のとき、$|${comb}|$ を求めよ。`,
    form: `$${F.rad(1, V)}$`,
    steps: [
      `2乗して展開：$|${comb}|^2=${s * s === 1 ? "" : s * s}|\\vec{a}|^2${cfn(2 * s * u, "\\vec{a}\\cdot\\vec{b}")}+${u * u === 1 ? "" : u * u}|\\vec{b}|^2$`,
      `$=${s * s * p * p}${cfn(2 * s * u * d, "")}+${u * u * q * q}=${V}$`,
      `$|${comb}|=\\sqrt{${V}}${radT(1, V) === `\\sqrt{${V}}` ? "" : `=${radT(1, V)}`}$`,
    ],
    point: `ベクトルの大きさは2乗して内積で展開する：$|\\vec{a}+\\vec{b}|^2=|\\vec{a}|^2+2\\vec{a}\\cdot\\vec{b}+|\\vec{b}|^2$。最後に √ をとる。`,
  };
});

add("vec-divide", "vec", "内分点・外分点", 1, (t, F) => {
  const A = [t.ri(-5, 5), t.ri(-5, 5)], B = [t.ri(-5, 5), t.ri(-5, 5)], m = t.ri(1, 4), n = t.ri(1, 4), ext = t.ri(0, 2) === 0;
  need(gcd(m, n) === 1 && (A[0] !== B[0] || A[1] !== B[1]) && (!ext || m !== n));
  const den = ext ? m - n : m + n, nn = ext ? -n : n;
  const X = nn * A[0] + m * B[0], Y = nn * A[1] + m * B[1];
  return {
    q: `2点 $\\mathrm{A}(${A[0]},\\ ${A[1]})$、$\\mathrm{B}(${B[0]},\\ ${B[1]})$ について、線分 AB を $${m}:${n}$ に${ext ? "外分" : "内分"}する点の座標を求めよ。`,
    form: `$(${F.fr(X, den)},\\ ${F.fr(Y, den)})$`,
    steps: [
      ext ? `外分点は $\\dfrac{-n\\mathrm{A}+m\\mathrm{B}}{m-n}$（$m:n$ に外分）` : `内分点は $\\dfrac{n\\mathrm{A}+m\\mathrm{B}}{m+n}$（$m:n$ に内分）`,
      `$x$ 座標：$\\dfrac{${nn}\\cdot ${par(A[0])}+${m}\\cdot ${par(B[0])}}{${den}}=${frT(X, den)}$、$y$ 座標：$\\dfrac{${nn}\\cdot ${par(A[1])}+${m}\\cdot ${par(B[1])}}{${den}}=${frT(Y, den)}$`,
    ],
    point: `$m:n$ に内分する点は $\\dfrac{n\\vec{a}+m\\vec{b}}{m+n}$（掛ける数が「たすきがけ」）。外分は $n$ を $-n$ にする。`,
  };
});

add("vec-area", "vec", "空間の三角形の面積", 2, (t, F) => {
  const a = [t.ri(-3, 3), t.ri(-3, 3), t.ri(-3, 3)], b = [t.ri(-3, 3), t.ri(-3, 3), t.ri(-3, 3)];
  const aa = dot(a, a), bb = dot(b, b), ab = dot(a, b), G = aa * bb - ab * ab; need(G > 0 && aa && bb);
  return {
    q: `$\\mathrm{O}(0,\\ 0,\\ 0)$、$\\mathrm{A}${vecT(a)}$、$\\mathrm{B}${vecT(b)}$ のとき、三角形 OAB の面積を求めよ。`,
    form: `$${F.rad(1, G, 2)}$`,
    steps: [
      `$|\\overrightarrow{\\mathrm{OA}}|^2=${aa}$、$|\\overrightarrow{\\mathrm{OB}}|^2=${bb}$、$\\overrightarrow{\\mathrm{OA}}\\cdot\\overrightarrow{\\mathrm{OB}}=${ab}$`,
      `面積 $S=\\dfrac{1}{2}\\sqrt{|\\overrightarrow{\\mathrm{OA}}|^2|\\overrightarrow{\\mathrm{OB}}|^2-(\\overrightarrow{\\mathrm{OA}}\\cdot\\overrightarrow{\\mathrm{OB}})^2}=\\dfrac{1}{2}\\sqrt{${aa}\\cdot ${bb}-${par(ab)}^2}=\\dfrac{1}{2}\\sqrt{${G}}$`,
      `$S=${radT(1, G, 2)}$`,
    ],
    point: `三角形の面積は $\\dfrac{1}{2}\\sqrt{|\\vec{a}|^2|\\vec{b}|^2-(\\vec{a}\\cdot\\vec{b})^2}$。空間でも平面でも使える。`,
  };
});

const RATIOS = [[1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [3, 4]];
add("vec-intersect", "vec", "2直線の交点の位置ベクトル", 2, (t, F) => {
  const [s1, s2] = t.pick(RATIOS), [u1, u2] = t.pick(RATIOS);
  const cp = s1, cq = s1 + s2, dp = u1, dq = u1 + u2, den = cq * dq - cp * dp;
  const xn = cp * (dq - dp), yn = dp * (cq - cp), tn = den - xn, sn = cq * (dq - dp);
  return {
    q: `三角形 OAB で、辺 OA を $${s1}:${s2}$ に内分する点を C、辺 OB を $${u1}:${u2}$ に内分する点を D とし、線分 AD と BC の交点を P とする。$\\overrightarrow{\\mathrm{OA}}=\\vec{a}$、$\\overrightarrow{\\mathrm{OB}}=\\vec{b}$ として、$\\overrightarrow{\\mathrm{OP}}$ を $\\vec{a},\\ \\vec{b}$ で表せ。`,
    form: `$\\overrightarrow{\\mathrm{OP}}=${F.fr(xn, den)}\\vec{a}+${F.fr(yn, den)}\\vec{b}$`,
    steps: [
      `P は BC 上：$\\overrightarrow{\\mathrm{OP}}=s\\overrightarrow{\\mathrm{OC}}+(1-s)\\vec{b}=${frT(cp, cq)}s\\,\\vec{a}+(1-s)\\vec{b}$`,
      `P は AD 上：$\\overrightarrow{\\mathrm{OP}}=(1-t)\\vec{a}+t\\overrightarrow{\\mathrm{OD}}=(1-t)\\vec{a}+${frT(dp, dq)}t\\,\\vec{b}$`,
      `$\\vec{a},\\ \\vec{b}$ は1次独立なので係数を比べる：$${frT(cp, cq)}s=1-t$、$1-s=${frT(dp, dq)}t$。解くと $s=${frT(sn, den)}$、$t=${frT(tn, den)}$`,
      `$\\overrightarrow{\\mathrm{OP}}=${frT(xn, den)}\\vec{a}+${frT(yn, den)}\\vec{b}$`,
    ],
    point: `交点は「2通りの表し方」を作って係数比較。$\\vec{a},\\ \\vec{b}$ が1次独立（平行でなく $\\vec{0}$ でない）ことを書くのを忘れない。`,
  };
});

add("vec-line-dist", "vec", "直線上の点と最小距離", 3, (t, F) => {
  const A = [t.ri(-3, 3), t.ri(-3, 3), t.ri(-3, 3)], d = [t.ri(-2, 2), t.ri(-2, 2), t.ri(-2, 2)];
  const D = dot(d, d), Ad = dot(A, d), AA = dot(A, A), G = AA * D - Ad * Ad;
  need(D >= 2 && Ad !== 0 && G > 0);
  return {
    q: `点 $\\mathrm{A}${vecT(A)}$ を通り、方向ベクトル $\\vec{d}=${vecT(d)}$ の直線上の点 P を $\\overrightarrow{\\mathrm{OP}}=\\overrightarrow{\\mathrm{OA}}+t\\vec{d}$ と表す。$|\\overrightarrow{\\mathrm{OP}}|$ が最小になる $t$ と、その最小値を求めよ。`,
    form: `$t=${F.fr(-Ad, D)}$、最小値 $${F.rad(1, G * D, D)}$`,
    steps: [
      `$|\\overrightarrow{\\mathrm{OP}}|^2=|\\vec{d}|^2t^2+2(\\overrightarrow{\\mathrm{OA}}\\cdot\\vec{d})t+|\\overrightarrow{\\mathrm{OA}}|^2=${poly([D, 2 * Ad, AA], "t")}$`,
      `平方完成すると、最小になるのは $t=-\\dfrac{\\overrightarrow{\\mathrm{OA}}\\cdot\\vec{d}}{|\\vec{d}|^2}=${frT(-Ad, D)}$`,
      `最小値の2乗は $${AA}-${frT(Ad * Ad, D)}=${frT(G, D)}$。よって最小値 $${radT(1, G * D, D)}$`,
    ],
    point: `$|\\overrightarrow{\\mathrm{OP}}|^2$ は $t$ の2次関数。最小になるとき $\\overrightarrow{\\mathrm{OP}}\\perp\\vec{d}$（内積 0）になっていることも確かめられる。`,
  };
});

/* ---------- 平面上の曲線 ---------- */
const ELL = [[5, 4, 3], [5, 3, 4], [13, 12, 5], [13, 5, 12], [10, 8, 6], [10, 6, 8], [17, 15, 8], [17, 8, 15]];
add("curve-ellipse", "curve", "楕円の焦点", 1, (t, F) => {
  const [A, B, C] = t.pick(ELL), hor = t.ri(0, 1) === 1;
  const eq = hor ? `\\dfrac{x^2}{${A * A}}+\\dfrac{y^2}{${B * B}}=1` : `\\dfrac{x^2}{${B * B}}+\\dfrac{y^2}{${A * A}}=1`;
  return {
    q: `楕円 $${eq}$ の焦点の座標と、長軸の長さを求めよ。`,
    form: `焦点 $(${hor ? `\\pm ${F.n(C)},\\ 0` : `0,\\ \\pm ${F.n(C)}`})$、長軸の長さ $${F.n(2 * A)}$`,
    steps: [
      `分母の大きい方 $${A * A}$ が ${hor ? "$x$" : "$y$"} の側なので、長軸は ${hor ? "$x$" : "$y$"} 軸上`,
      `焦点までの距離 $c=\\sqrt{${A * A}-${B * B}}=${C}$。焦点は $(${hor ? `\\pm ${C},\\ 0` : `0,\\ \\pm ${C}`})$`,
      `長軸の長さは $2\\times ${A}=${2 * A}$（楕円上の点から2焦点までの距離の和に等しい）`,
    ],
    point: `楕円は「分母の大きい方」が長軸の向き。焦点は $c=\\sqrt{(\\text{大})-(\\text{小})}$。双曲線（$c=\\sqrt{a^2+b^2}$）と混同しない。`,
  };
});

add("curve-parabola", "curve", "放物線の焦点と準線", 1, (t, F) => {
  const k = t.pick([-12, -10, -8, -6, -5, -3, -2, 2, 3, 5, 6, 8, 10, 12]), xy = t.ri(0, 1) === 1;
  return {
    q: `放物線 $${xy ? `y^2=${k}x` : `x^2=${k}y`}$ の焦点の座標と準線の方程式を求めよ。`,
    form: xy ? `焦点 $(${F.fr(k, 4)},\\ 0)$、準線 $x=${F.fr(-k, 4)}$` : `焦点 $(0,\\ ${F.fr(k, 4)})$、準線 $y=${F.fr(-k, 4)}$`,
    steps: [
      `${xy ? "$y^2=4px$" : "$x^2=4py$"} と比べると $4p=${k}$、$p=${frT(k, 4)}$`,
      `焦点 ${xy ? `$(p,\\ 0)=(${frT(k, 4)},\\ 0)$` : `$(0,\\ p)=(0,\\ ${frT(k, 4)})$`}、準線 ${xy ? `$x=-p=${frT(-k, 4)}$` : `$y=-p=${frT(-k, 4)}$`}`,
    ],
    point: `$y^2=4px$ の焦点は $(p,\\ 0)$、準線は $x=-p$。まず「$4p$」の形に合わせて $p$ を読む。`,
  };
});

const HYP = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]];
add("curve-hyper", "curve", "双曲線の焦点と漸近線", 2, (t, F) => {
  const [A, B, C] = t.pick(HYP);
  return {
    q: `双曲線 $\\dfrac{x^2}{${A * A}}-\\dfrac{y^2}{${B * B}}=1$ の焦点の座標と、漸近線のうち傾きが正のものの方程式を求めよ。`,
    form: `焦点 $(\\pm ${F.n(C)},\\ 0)$、漸近線 $y=${F.fr(B, A)}x$`,
    steps: [
      `$a=${A}$、$b=${B}$。焦点までの距離 $c=\\sqrt{a^2+b^2}=\\sqrt{${A * A}+${B * B}}=${C}$`,
      `漸近線は $\\dfrac{x}{${A}}=\\pm\\dfrac{y}{${B}}$、つまり $y=\\pm${frT(B, A)}x$`,
    ],
    point: `双曲線 $\\dfrac{x^2}{a^2}-\\dfrac{y^2}{b^2}=1$ の焦点は $(\\pm\\sqrt{a^2+b^2},\\ 0)$、漸近線は右辺を $0$ にした $y=\\pm\\dfrac{b}{a}x$。`,
  };
});

add("curve-polar", "curve", "極方程式と円", 2, (t, F) => {
  const a = t.ri(-3, 3), b = t.ri(-3, 3); need(a && b);
  return {
    q: `極方程式 $r=${cf1(2 * a, "\\cos\\theta")}${cfn(2 * b, "\\sin\\theta")}$ が表す円の中心の直交座標と半径を求めよ。`,
    form: `中心 $(${F.n(a)},\\ ${F.n(b)})$、半径 $${F.rad(1, a * a + b * b)}$`,
    steps: [
      `両辺に $r$ を掛ける：$r^2=${cf1(2 * a, "r\\cos\\theta")}${cfn(2 * b, "r\\sin\\theta")}$`,
      `$r^2=x^2+y^2$、$r\\cos\\theta=x$、$r\\sin\\theta=y$ より $x^2+y^2=${cf1(2 * a, "x")}${cfn(2 * b, "y")}$`,
      `平方完成：$${xm(a)}^2+${xm(b, "y")}^2=${a * a + b * b}$`,
    ],
    point: `極方程式は $r$ を掛けて $r\\cos\\theta=x$、$r\\sin\\theta=y$、$r^2=x^2+y^2$ に置きかえると直交座標の式になる。`,
  };
});

add("curve-ellmax", "curve", "楕円上の点と最大値", 2, (t, F) => {
  const a = t.ri(2, 5), b = t.ri(1, 4), p = t.ri(1, 3), q = t.ri(1, 3); need(a !== b);
  const V = p * p * a * a + q * q * b * b;
  return {
    q: `点 $(x,\\ y)$ が楕円 $\\dfrac{x^2}{${a * a}}+\\dfrac{y^2}{${b * b}}=1$ 上を動くとき、$${cf1(p, "x")}+${cf1(q, "y")}$ の最大値を求めよ。`,
    form: `$${F.rad(1, V)}$`,
    steps: [
      `媒介変数表示：$x=${a}\\cos\\theta$、$y=${b === 1 ? "" : b}\\sin\\theta$`,
      `$${cf1(p, "x")}+${cf1(q, "y")}=${p * a}\\cos\\theta+${q * b === 1 ? "" : q * b}\\sin\\theta$`,
      `合成すると最大値は $\\sqrt{${p * a}^2+${q * b}^2}=\\sqrt{${V}}${radT(1, V) === `\\sqrt{${V}}` ? "" : `=${radT(1, V)}`}$`,
    ],
    point: `楕円上の点は $(a\\cos\\theta,\\ b\\sin\\theta)$ とおける。1次式の最大・最小は三角関数の合成で $\\sqrt{(\\ )^2+(\\ )^2}$。`,
  };
});

add("curve-cycloid", "curve", "サイクロイドの長さと面積", 3, (t, F) => {
  const a = t.ri(1, 4), aT = a === 1 ? "" : a;
  return {
    q: `サイクロイド $x=${aT}(\\theta-\\sin\\theta)$、$y=${aT}(1-\\cos\\theta)\\ (0\\le\\theta\\le 2\\pi)$ の長さと、この曲線と $x$ 軸で囲まれた部分の面積を求めよ。`,
    form: `長さ $${F.n(8 * a)}$、面積 $${F.n(3 * a * a)}\\pi$`,
    steps: [
      `$\\dfrac{dx}{d\\theta}=${aT}(1-\\cos\\theta)$、$\\dfrac{dy}{d\\theta}=${aT}\\sin\\theta$。速さは $${aT}\\sqrt{2-2\\cos\\theta}=${2 * a}\\sin\\dfrac{\\theta}{2}$（$\\ge 0$）`,
      `長さ $=\\displaystyle\\int_0^{2\\pi}${2 * a}\\sin\\dfrac{\\theta}{2}d\\theta=\\left[-${4 * a}\\cos\\dfrac{\\theta}{2}\\right]_0^{2\\pi}=${8 * a}$`,
      `面積 $=\\displaystyle\\int y\\,dx=\\int_0^{2\\pi}${a * a === 1 ? "" : a * a}(1-\\cos\\theta)^2d\\theta$`,
      `$(1-\\cos\\theta)^2=1-2\\cos\\theta+\\dfrac{1+\\cos 2\\theta}{2}$ で、$0$ から $2\\pi$ まで積分すると $\\cos$ の項は $0$。面積 $=${a * a === 1 ? "" : a * a}\\times\\dfrac{3}{2}\\times 2\\pi=${3 * a * a}\\pi$`,
    ],
    point: `媒介変数の曲線の長さは $\\int\\sqrt{(dx/d\\theta)^2+(dy/d\\theta)^2}\\,d\\theta$、面積は $\\int y\\,dx$ を $\\theta$ の積分に直す。半角の公式 $1-\\cos\\theta=2\\sin^2\\dfrac{\\theta}{2}$ がカギ。`,
  };
});

/* ---------- 複素数平面 ---------- */
add("cplx-abs", "cplx", "複素数の絶対値", 1, (t, F) => {
  const a = t.ri(-4, 4), b = t.ri(-4, 4), c = t.ri(-3, 3), d = t.ri(-3, 3); need(a && b && c && d);
  const N = (a * a + b * b) * (c * c + d * d), D = c * c + d * d;
  return {
    q: `$z=\\dfrac{${cx(a, b)}}{${cx(c, d)}}$ のとき、$|z|$ を求めよ。`,
    form: `$${F.rad(1, N, D)}$`,
    steps: [
      `商の絶対値は絶対値の商：$|z|=\\dfrac{|${cx(a, b)}|}{|${cx(c, d)}|}$`,
      `$=\\dfrac{\\sqrt{${a * a}+${b * b}}}{\\sqrt{${c * c}+${d * d}}}=\\sqrt{\\dfrac{${a * a + b * b}}{${D}}}=${radT(1, N, D)}$`,
    ],
    point: `$|z_1z_2|=|z_1||z_2|$、$\\left|\\dfrac{z_1}{z_2}\\right|=\\dfrac{|z_1|}{|z_2|}$。割り算をしなくても絶対値は求まる。`,
  };
});

add("cplx-sqrt", "cplx", "複素数の平方根", 1, (t, F) => {
  const p = t.ri(1, 4), q = t.pick([-4, -3, -2, -1, 1, 2, 3, 4]);
  const a = p * p - q * q, b = 2 * p * q;
  return {
    q: `方程式 $z^2=${cx(a, b)}$ を解け。`,
    form: `$z=\\pm(${F.n(p)}${q < 0 ? "-" : "+"}${F.n(Math.abs(q))}i)$`,
    steps: [
      `$z=x+yi$（$x,\\ y$ は実数）とおくと $z^2=x^2-y^2+2xyi$。$x^2-y^2=${a}$、$2xy=${b}$`,
      `絶対値も比べる：$x^2+y^2=|z|^2=\\sqrt{${a * a}+${b * b}}=${p * p + q * q}$`,
      `$x^2=${p * p}$、$y^2=${q * q}$。$xy=${b / 2}$ ${q > 0 ? "（同符号）" : "（異符号）"}なので $z=\\pm(${cx(p, q)})$`,
    ],
    point: `$z=x+yi$ とおいて実部と虚部を比べる。$|z|^2=|z^2|$ を使うと $x^2+y^2$ がすぐ出て、計算が楽になる。`,
  };
});

const BASES = [
  { z: [[1, 0], [1, 0]], tex: "1+i", r: "\\sqrt{2}", th: 45, n: [2, 10] },
  { z: [[1, 0], [-1, 0]], tex: "1-i", r: "\\sqrt{2}", th: -45, n: [2, 10] },
  { z: [[1, 0], [0, 1]], tex: "1+\\sqrt{3}i", r: "2", th: 60, n: [2, 6] },
  { z: [[0, 1], [1, 0]], tex: "\\sqrt{3}+i", r: "2", th: 30, n: [2, 6] },
  { z: [[0, 1], [-1, 0]], tex: "\\sqrt{3}-i", r: "2", th: -30, n: [2, 6] },
];
const rPowT = (b, n) => (b.r === "2" ? `2^{${n}}` : `(\\sqrt{2})^{${n}}`);
const angRaw = (deg) => { const g = gcd(deg, 180), p = deg / g, q = 180 / g; return q === 1 ? (p === 1 ? "\\pi" : `${p}\\pi`) : `\\dfrac{${p === 1 ? "" : p}\\pi}{${q}}`; };
const thT = (deg) => (deg < 0 ? `-${angRaw(-deg)}` : angRaw(deg));
add("cplx-polar", "cplx", "ド・モアブルの定理", 2, (t, F) => {
  const b = t.pick(BASES), n = t.ri(...b.n);
  const [re, im] = cpow(b.z, n);
  need(re[0] * re[1] === 0 && im[0] * im[1] === 0 && (re[0] || re[1]) && (im[0] || im[1]));
  const imNeg = im[0] < 0 || im[1] < 0, imAbs = [Math.abs(im[0]), Math.abs(im[1])];
  return {
    q: `$(${b.tex})^{${n}}$ を計算し、$a+bi$ の形で表せ。`,
    form: `$${v3F(F, re)}${imNeg ? "-" : "+"}${v3F(F, imAbs)}i$`,
    steps: [
      `極形式：$${b.tex}=${b.r}\\left\\{\\cos\\left(${thT(b.th)}\\right)+i\\sin\\left(${thT(b.th)}\\right)\\right\\}$`,
      `ド・モアブルの定理：$(${b.tex})^{${n}}=${rPowT(b, n)}\\left\\{\\cos\\left(${thT(b.th * n)}\\right)+i\\sin\\left(${thT(b.th * n)}\\right)\\right\\}$`,
      `${thT(b.th * n) === angT(b.th * n) ? "" : `$${thT(b.th * n)}$ は $${angT(b.th * n)}$ と同じ向き。`}cos と sin の値を入れて $${v3T(re)}${imNeg ? "-" : "+"}${v3T(imAbs)}i$`,
    ],
    point: `累乗は極形式にしてド・モアブル：$\\{r(\\cos\\theta+i\\sin\\theta)\\}^n=r^n(\\cos n\\theta+i\\sin n\\theta)$。角は $2\\pi$ ずつ減らして考える。`,
  };
});

const ROT = [
  { m: [0, 1], s: "$\\dfrac{\\pi}{2}$ だけ回転した" },
  { m: [0, -1], s: "$-\\dfrac{\\pi}{2}$ だけ回転した" },
  { m: [1, 1], s: "$\\dfrac{\\pi}{4}$ だけ回転し、中心からの距離を $\\sqrt{2}$ 倍した" },
  { m: [1, -1], s: "$-\\dfrac{\\pi}{4}$ だけ回転し、中心からの距離を $\\sqrt{2}$ 倍した" },
];
const ROT_M = ["i", "-i", "(1+i)", "(1-i)"];
add("cplx-rot", "cplx", "点の回転", 2, (t, F) => {
  const k = t.ri(0, 3), { m, s } = ROT[k];
  const z = [t.ri(-4, 5), t.ri(-4, 5)], c = [t.ri(-3, 3), t.ri(-3, 3)];
  const dx = z[0] - c[0], dy = z[1] - c[1]; need(dx && dy && (c[0] || c[1]));
  const pr = dx * m[0] - dy * m[1], pi = dx * m[1] + dy * m[0], w = [c[0] + pr, c[1] + pi]; need(w[0] && w[1]);
  return {
    q: `複素数平面上で、点 $z=${cx(...z)}$ を、点 $c=${cx(...c)}$ を中心として${s}点を $w$ とする。$w$ を求めよ。`,
    form: `$w=${F.n(w[0])}${w[1] < 0 ? "-" : "+"}${F.n(Math.abs(w[1]))}i$`,
    steps: [
      `中心 $c$ を原点に移して考える：$w-c=${ROT_M[k]}(z-c)$`,
      `$z-c=${cx(dx, dy)}$ なので $w-c=${ROT_M[k]}(${cx(dx, dy)})=${cx(pr, pi)}$`,
      `$w=(${cx(pr, pi)})+(${cx(...c)})=${cx(...w)}$`,
    ],
    point: `点 $c$ のまわりの回転は「$c$ を引く → 掛ける → $c$ を足す」。$\\theta$ 回転して $r$ 倍は $r(\\cos\\theta+i\\sin\\theta)$ を掛ける。`,
  };
});

add("cplx-sum", "cplx", "共役な複素数の累乗の和", 3, (t, F) => {
  const k = t.ri(0, 1), base = k === 0 ? [[[1, 0], [1, 0]], "1+i", "1-i", "\\sqrt{2}", 45] : [[[1, 0], [0, 1]], "1+\\sqrt{3}i", "1-\\sqrt{3}i", "2", 60];
  const n = k === 0 ? t.ri(3, 16) : t.ri(3, 10);
  const [re] = cpow(base[0], n); need(re[1] === 0 && re[0] !== 0);
  const v = 2 * re[0];
  return {
    q: `$(${base[1]})^{${n}}+(${base[2]})^{${n}}$ の値を求めよ。`,
    form: `$${F.n(v)}$`,
    steps: [
      `2つは互いに共役なので、和は $(${base[1]})^{${n}}$ の実部の2倍`,
      `$${base[1]}=${base[3]}\\left(\\cos ${angT(base[4])}+i\\sin ${angT(base[4])}\\right)$ より、実部は $${k === 0 ? `(\\sqrt{2})^{${n}}` : `2^{${n}}`}\\cos ${angT(base[4] * n) === "0" ? "0" : angT(base[4] * n)}=${re[0]}$`,
      `和は $2\\times ${par(re[0])}=${v}$`,
    ],
    point: `$\\overline{z^n}=(\\bar{z})^n$ なので $z^n+\\bar{z}^n=2\\,\\mathrm{Re}(z^n)$。極形式で実部（cos の部分）だけを計算すればよい。`,
  };
});

export const COURSE = makeCourse({ key: "math-3c", name: "数学ⅢC", short: "数学ⅢC", fields: FIELDS, levels: LEVELS, types: T });
