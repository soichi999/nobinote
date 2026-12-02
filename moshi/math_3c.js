// 毎日の数学ⅢC：共通テスト・2次試験の基本〜標準の短い問題。問題文・解説はすべてこのアプリ用に自作。
// 数値は seed（種）から決まるので、まちがえた問は別の数値で出せる。作りは math_kit.js を参照。
import { collector, makeCourse, need, gcd, red, poly, cf1, cfn, xm, par, frT, frS, radT, sgnBox } from "./math_kit.js";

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

/* ==================== 追加の問（2026-12-02） ==================== */
// 極座標・偏角用：方向が 30°・45° の倍数の点（x, y の TeX と r）
const trigT = (v) => { const s = v < 0 ? "-" : "", a = Math.round(Math.abs(v) * 1000); return a === 0 ? "0" : a === 1000 ? `${s}1` : s + { 866: "\\dfrac{\\sqrt{3}}{2}", 707: "\\dfrac{\\sqrt{2}}{2}", 500: "\\dfrac{1}{2}" }[a]; };
function polarPt(t) {
  const k = t.ri(1, 3), rad = (d) => d * Math.PI / 180;
  if (t.ri(0, 1)) {
    const deg = t.pick([45, 135, 225, 315]);
    return { x: `${Math.sign(Math.cos(rad(deg))) * k}`, y: `${Math.sign(Math.sin(rad(deg))) * k}`, deg, r: [k, 2], r2: 2 * k * k };
  }
  const deg = t.pick([30, 60, 120, 150, 210, 240, 300, 330]);
  const tex = (v) => (Math.abs(Math.abs(v) - k) < 1e-9 ? `${Math.sign(v) * k}` : (v < 0 ? "-" : "") + radT(k, 3));
  return { x: tex(2 * k * Math.cos(rad(deg))), y: tex(2 * k * Math.sin(rad(deg))), deg, r: [2 * k, 1], r2: 4 * k * k };
}
// x+yi の TeX（x, y は TeX の文字列）
const zT = (x, y) => `${x}${y.startsWith("-") ? "" : "+"}${y === "1" ? "" : y === "-1" ? "-" : y}i`;

/* 極限（追加） */
add("lim-expo", "lim", "指数・対数関数の極限", 1, (t, F) => {
  const a = t.ri(2, 6), b = t.ri(2, 6), lg = t.ri(0, 1) === 1; need(a !== b);
  const top = lg ? `\\log(1+${a}x)` : `e^{${a}x}-1`, base = lg ? "\\dfrac{\\log(1+t)}{t}" : "\\dfrac{e^t-1}{t}";
  return {
    q: `$\\displaystyle\\lim_{x\\to 0}\\dfrac{${top}}{${b}x}$ を求めよ。`,
    form: `$${F.fr(a, b)}$`,
    steps: [
      `$t=${a}x$ とおくと、$x\\to 0$ のとき $t\\to 0$`,
      `$\\dfrac{${top}}{${b}x}=${base}\\cdot\\dfrac{${a}}{${b}}$`,
      `$\\displaystyle\\lim_{t\\to 0}${base}=1$ より、極限は $${frT(a, b)}$`,
    ],
    point: `$\\displaystyle\\lim_{t\\to 0}\\dfrac{e^t-1}{t}=1$、$\\displaystyle\\lim_{t\\to 0}\\dfrac{\\log(1+t)}{t}=1$。中身と分母を同じ $t$ にそろえる。`,
  };
});

add("lim-rn", "lim", "累乗を含む数列の極限", 1, (t, F) => {
  const a = t.ri(3, 5), b = t.ri(2, a - 1), p = t.ri(1, 3), q = t.ri(1, 3);
  const pT = p === 1 ? "" : `${p}\\cdot `, qT = q === 1 ? "" : `${q}\\cdot `, r = frT(b, a);
  return {
    q: `$\\displaystyle\\lim_{n\\to\\infty}\\dfrac{${pT}${a}^{n+1}+${b}^n}{${a}^n+${qT}${b}^n}$ を求めよ。`,
    form: `$${F.n(p * a)}$`,
    steps: [
      `分母・分子を $${a}^n$ で割る：$\\dfrac{${p * a}+\\left(${r}\\right)^n}{1+${q === 1 ? "" : q}\\left(${r}\\right)^n}$`,
      `$0<${r}<1$ なので $\\left(${r}\\right)^n\\to 0$。極限は $${p * a}$`,
    ],
    point: `$r^n$ を含む極限は、いちばん大きい底の $n$ 乗で分母・分子を割る。$|r|<1$ なら $r^n\\to 0$。`,
  };
});

add("lim-subst", "lim", "おきかえて求める極限", 2, (t, F) => {
  const a = t.ri(2, 9), b = t.ri(1, 4), k = t.ri(0, 2);
  const bx = `${b === 1 ? "" : b}x`, bm = b === 1 ? "" : `${b}\\cdot `;
  const ex = [`\\sin\\dfrac{${a}}{x}`, `\\log\\left(1+\\dfrac{${a}}{x}\\right)`, `\\left(e^{\\frac{${a}}{x}}-1\\right)`][k];
  const tt = [`\\dfrac{\\sin ${a}t}{t}`, `\\dfrac{\\log(1+${a}t)}{t}`, `\\dfrac{e^{${a}t}-1}{t}`][k];
  const tt2 = [`\\dfrac{\\sin ${a}t}{${a}t}`, `\\dfrac{\\log(1+${a}t)}{${a}t}`, `\\dfrac{e^{${a}t}-1}{${a}t}`][k];
  return {
    q: `$\\displaystyle\\lim_{x\\to\\infty}${bx}${ex}$ を求めよ。`,
    form: `$${F.n(a * b)}$`,
    steps: [
      `$t=\\dfrac{1}{x}$ とおくと、$x\\to\\infty$ のとき $t\\to +0$`,
      `$${bx}${ex}=${bm}${tt}=${a * b}\\cdot ${tt2}$`,
      `$${tt2}\\to 1$ なので、極限は $${a * b}$`,
    ],
    point: `$x\\to\\infty$ の極限は $t=\\dfrac{1}{x}$ とおくと $t\\to 0$ の基本の極限に直せる。`,
  };
});

add("lim-geocond", "lim", "無限等比級数が収束する条件", 2, (t, F) => {
  const a = t.ri(-3, 3), k = t.ri(2, 5), x0 = t.ri(a - k + 1, a + k - 1); need(x0 !== a);
  const r = poly([1, -a]);
  return {
    q: `無限級数 $\\displaystyle\\sum_{n=0}^{\\infty}\\left(\\dfrac{${r}}{${k}}\\right)^n$ が収束するような $x$ の値の範囲を求めよ。また、$x=${x0}$ のときの和を求めよ。`,
    form: `$${F.n(a - k)}<x<${F.n(a + k)}$、和 $${F.fr(k, k - (x0 - a))}$`,
    steps: [
      `初項 $1$、公比 $r=\\dfrac{${r}}{${k}}$ の無限等比級数。収束する ⇔ $|r|<1$`,
      `$|${r}|<${k}$ より $${a - k}<x<${a + k}$`,
      `$x=${x0}$ のとき $r=${frT(x0 - a, k)}$。和は $\\dfrac{1}{1-r}=${frT(k, k - (x0 - a))}$`,
    ],
    point: `無限等比級数は「初項が $0$」か「$|r|<1$」のとき収束する。ここでは初項が $1$ なので $|r|<1$ だけを考える。`,
  };
});

add("lim-tele", "lim", "部分分数で求める無限級数", 2, (t, F) => {
  const k = t.ri(1, 4), c = t.ri(1, 3);
  let H = [0, 1]; for (let j = 1; j <= k; j++) H = red(H[0] * j + H[1], H[1] * j);
  const [sn, sd] = red(c * H[0], k * H[1]);
  const terms = Array.from({ length: k }, (_, j) => (j === 0 ? "1" : `\\dfrac{1}{${j + 1}}`)).join("+");
  return {
    q: `$\\displaystyle\\sum_{n=1}^{\\infty}\\dfrac{${c}}{n(n+${k})}$ を求めよ。`,
    form: `$${F.fr(sn, sd)}$`,
    steps: [
      `部分分数に分ける：$\\dfrac{${c}}{n(n+${k})}=${frT(c, k)}\\left(\\dfrac{1}{n}-\\dfrac{1}{n+${k}}\\right)$`,
      `第 $N$ 項までの和では、$\\dfrac{1}{n}$ のうち最初の ${k} 個だけが打ち消されずに残る。残りの項は $N\\to\\infty$ で $0$ に近づく`,
      `和は $${frT(c, k)}\\left(${terms}\\right)=${frT(sn, sd)}$`,
    ],
    point: `無限級数は、まず第 $N$ 項までの部分和 $S_N$ を求めてから $N\\to\\infty$。差の形に分けると打ち消し合う。`,
  };
});

add("lim-coef", "lim", "極限値から係数を決める", 2, (t, F) => {
  const a = t.pick([-3, -2, -1, 1, 2, 3]), b = t.ri(-6, 6); need(b !== 0);
  const p = b - 2 * a, q = a * a - a * b;
  return {
    q: `$\\displaystyle\\lim_{x\\to ${a}}\\dfrac{x^2+px+q}{${poly([1, -a])}}=${b}$ が成り立つように、定数 $p,\\ q$ の値を定めよ。`,
    form: `$p=${F.n(p)}$、$q=${F.n(q)}$`,
    steps: [
      `分母 $\\to 0$ なので、極限が有限になるには分子も $0$ に近づく：$${a * a}${cfn(a, "p")}+q=0$`,
      `このとき分子は $(${poly([1, -a])})(x${cfn(a, "")}+p)$ と因数分解でき、約分すると極限は $${2 * a}+p$`,
      `$${2 * a}+p=${b}$ より $p=${p}$。$q=-${par(a * a)}-${par(a)}\\cdot ${par(p)}=${q}$`,
    ],
    point: `「分母 $\\to 0$ で極限が有限」なら「分子 $\\to 0$」が必要。これで係数の関係式が1つ得られる。`,
  };
});

add("lim-sqrtrec", "lim", "根号の漸化式の極限", 3, (t, F) => {
  const m = t.ri(2, 4), k = m * (m - 1), js = [];
  for (let j = 1; j <= m + 3; j++) if (j !== m && j * j >= k) js.push(j);
  const j = t.pick(js), a1 = j * j - k;
  return {
    q: `$a_1=${a1}$、$a_{n+1}=\\sqrt{a_n+${k}}$ で定められる数列 $\\{a_n\\}$ について、$a_2$ と $\\displaystyle\\lim_{n\\to\\infty}a_n$ を求めよ。`,
    form: `$a_2=${F.n(j)}$、$\\displaystyle\\lim_{n\\to\\infty}a_n=${F.n(m)}$`,
    steps: [
      `$a_2=\\sqrt{${a1}+${k}}=\\sqrt{${j * j}}=${j}$`,
      `極限を $\\alpha$ と予想すると $\\alpha=\\sqrt{\\alpha+${k}}$、$\\alpha^2-\\alpha-${k}=0$、$\\alpha\\ge 0$ より $\\alpha=${m}$`,
      `$a_{n+1}-${m}=\\dfrac{a_n+${k}-${m * m}}{a_{n+1}+${m}}=\\dfrac{a_n-${m}}{a_{n+1}+${m}}$`,
      `$a_{n+1}+${m}\\ge ${m}$ なので $|a_{n+1}-${m}|\\le\\dfrac{1}{${m}}|a_n-${m}|$。くり返すと $0$ に近づき、極限は $${m}$`,
    ],
    point: `漸化式の極限は、まず $\\alpha=f(\\alpha)$ で候補を出し、$|a_{n+1}-\\alpha|\\le r|a_n-\\alpha|$（$0<r<1$）を示して確かめる。`,
  };
});

add("lim-square", "lim", "図形の無限等比級数", 3, (t, F) => {
  const s = t.pick([2, 3, 4, 6]), k = t.ri(1, 3), r = [1 + k * k, (1 + k) ** 2];
  return {
    q: `1辺の長さ $${s}$ の正方形 $S_1$ の各辺を、同じ向きにまわって $1:${k}$ に内分する4点を結び、正方形 $S_2$ を作る。同じようにして $S_3,\\ S_4,\\ \\ldots$ を作るとき、面積の和 $S_1+S_2+S_3+\\cdots$ を求めよ。`,
    form: `$${F.fr(s * s * (1 + k) ** 2, 2 * k)}$`,
    steps: [
      `新しい正方形の1辺は、直角をはさむ2辺が元の1辺の $${frT(1, 1 + k)}$ 倍と $${frT(k, 1 + k)}$ 倍の直角三角形の斜辺`,
      `1辺の2乗は元の $\\left(${frT(1, 1 + k)}\\right)^2+\\left(${frT(k, 1 + k)}\\right)^2=${frT(...r)}$ 倍。面積も $${frT(...r)}$ 倍ずつになる`,
      `初項 $${s * s}$、公比 $${frT(...r)}$ の無限等比級数：$\\dfrac{${s * s}}{1-${frT(...r)}}=${frT(s * s * (1 + k) ** 2, 2 * k)}$`,
    ],
    point: `図形をくり返し作る問題は「1回でどれだけ縮むか（公比）」を求めて無限等比級数にする。`,
  };
});

/* 微分法（追加） */
add("diff-quot", "diff", "商の微分", 1, (t, F) => {
  const a = t.ri(1, 4), b = t.ri(-5, 5), c = t.pick([-3, -2, -1, 1, 2, 3]), x0 = t.ri(-2, 3);
  const N = a * c - b, D = (x0 + c) ** 2; need(N !== 0 && x0 + c !== 0);
  const g = poly([1, c]), f = poly([a, b]);
  return {
    q: `$f(x)=\\dfrac{${f}}{${g}}$ のとき、$f'(${x0})$ の値を求めよ。`,
    form: `$${F.fr(N, D)}$`,
    steps: [
      `商の微分：$f'(x)=\\dfrac{${a}(${g})-(${f})\\cdot 1}{(${g})^2}=\\dfrac{${N}}{(${g})^2}$`,
      `$x=${x0}$ を代入：$\\dfrac{${N}}{${D}}${frT(N, D) === `\\dfrac{${N}}{${D}}` ? "" : `=${frT(N, D)}`}$`,
    ],
    point: `$\\left(\\dfrac{f}{g}\\right)'=\\dfrac{f'g-fg'}{g^2}$。分子の引く順番（$f'g$ が先）に注意。`,
  };
});

const COS2 = { 3: [1, 4], 4: [1, 2], 6: [3, 4] };
add("diff-tan", "diff", "tan の微分", 1, (t, F) => {
  const a = t.ri(1, 3), m = t.pick([3, 4, 6]), [cn, cd] = COS2[m], aT = a === 1 ? "" : a;
  return {
    q: `$f(x)=\\tan ${aT}x$ のとき、$f'\\left(\\dfrac{\\pi}{${m * a}}\\right)$ の値を求めよ。`,
    form: `$${F.fr(a * cd, cn)}$`,
    steps: [
      `$f'(x)=\\dfrac{${a}}{\\cos^2 ${aT}x}$（中身の微分 $${a}$ を掛ける）`,
      `$x=\\dfrac{\\pi}{${m * a}}$ のとき $${aT}x=\\dfrac{\\pi}{${m}}$、$\\cos^2\\dfrac{\\pi}{${m}}=${frT(cn, cd)}$`,
      `$f'\\left(\\dfrac{\\pi}{${m * a}}\\right)=${a}\\div ${frT(cn, cd)}=${frT(a * cd, cn)}$`,
    ],
    point: `$(\\tan x)'=\\dfrac{1}{\\cos^2 x}$。合成関数なので $(\\tan ax)'=\\dfrac{a}{\\cos^2 ax}$。`,
  };
});

add("diff-implicit", "diff", "陰関数の微分（接線の傾き）", 2, (t, F) => {
  const a = t.ri(1, 4), b = t.ri(1, 4), x0 = t.pick([-3, -2, -1, 1, 2, 3]), y0 = t.pick([-3, -2, -1, 1, 2, 3]);
  const c = a * x0 * x0 + b * y0 * y0, aT = a === 1 ? "" : a, bT = b === 1 ? "" : b;
  return {
    q: `曲線 $${aT}x^2+${bT}y^2=${c}$ 上の点 $(${x0},\\ ${y0})$ における接線の傾きを求めよ。`,
    form: `$${F.fr(-a * x0, b * y0)}$`,
    steps: [
      `両辺を $x$ で微分する（$y$ は $x$ の関数）：$${2 * a}x+${2 * b}y\\dfrac{dy}{dx}=0$`,
      `$\\dfrac{dy}{dx}=-\\dfrac{${aT}x}{${bT}y}$`,
      `点を代入：$-\\dfrac{${a}\\cdot ${par(x0)}}{${b}\\cdot ${par(y0)}}=${frT(-a * x0, b * y0)}$`,
    ],
    point: `$y$ を含む式は、$y^2$ の微分が $2y\\dfrac{dy}{dx}$ になる（合成関数の微分）。式を $y=$ の形に直さなくてよい。`,
  };
});

add("diff-param", "diff", "媒介変数で表された関数の微分", 1, (t, F) => {
  const a = t.ri(-3, 3), b = t.ri(-4, 4), t0 = t.ri(-2, 2);
  const N = 3 * t0 * t0 + b, D = 2 * t0 + a; need(N !== 0 && D !== 0);
  return {
    q: `$x=${poly([1, a, 0], "t")}$、$y=${poly([1, 0, b, 0], "t")}$ で表される曲線について、$t=${t0}$ に対応する点での $\\dfrac{dy}{dx}$ の値を求めよ。`,
    form: `$${F.fr(N, D)}$`,
    steps: [
      `$\\dfrac{dx}{dt}=${poly([2, a], "t")}$、$\\dfrac{dy}{dt}=${poly([3, 0, b], "t")}$`,
      `$\\dfrac{dy}{dx}=\\dfrac{dy/dt}{dx/dt}=\\dfrac{${poly([3, 0, b], "t")}}{${poly([2, a], "t")}}$`,
      `$t=${t0}$ を代入：$\\dfrac{${N}}{${D}}${frT(N, D) === `\\dfrac{${N}}{${D}}` ? "" : `=${frT(N, D)}`}$`,
    ],
    point: `媒介変数表示では $\\dfrac{dy}{dx}=\\dfrac{dy}{dt}\\div\\dfrac{dx}{dt}$。$t$ のまま計算して、最後に値を代入する。`,
  };
});

const ROOTK = [
  { k: "-1", n: 1, why: "$x<0$ の範囲に1個" },
  { k: "0", n: 1, why: "$x=0$ の1個" },
  { k: "\\dfrac{1}{5}", n: 2, why: "$\\dfrac{1}{5}<\\dfrac{1}{e}$ なので、$x<1$ と $x>1$ に1個ずつ" },
  { k: "\\dfrac{1}{4}", n: 2, why: "$\\dfrac{1}{4}<\\dfrac{1}{e}$ なので、$x<1$ と $x>1$ に1個ずつ" },
  { k: "\\dfrac{1}{3}", n: 2, why: "$\\dfrac{1}{3}<\\dfrac{1}{e}\\ (\\fallingdotseq 0.37)$ なので、$x<1$ と $x>1$ に1個ずつ" },
  { k: "\\dfrac{1}{e}", n: 1, why: "最大値と等しいので $x=1$ の1個" },
  { k: "\\dfrac{1}{2}", n: 0, why: "$\\dfrac{1}{2}>\\dfrac{1}{e}$ なので共有点はない" },
];
add("diff-roots", "diff", "方程式の実数解の個数", 2, (t, F) => {
  const c = t.pick(ROOTK);
  return {
    q: `方程式 $xe^{-x}=${c.k}$ の異なる実数解の個数を求めよ。`,
    form: `$${F.n(c.n)}$ 個`,
    steps: [
      `$f(x)=xe^{-x}$ とすると $f'(x)=(1-x)e^{-x}$。$x<1$ で増加、$x>1$ で減少し、最大値は $f(1)=\\dfrac{1}{e}$`,
      `$x\\to-\\infty$ で $f(x)\\to-\\infty$、$x\\to\\infty$ で $f(x)\\to 0$（正のまま近づく）`,
      `$y=f(x)$ と直線 $y=${c.k}$ の共有点を数える：${c.why}`,
    ],
    point: `文字や数を分けて「$y=f(x)$ のグラフと直線 $y=k$ の共有点」にする。グラフの端（極限）の様子まで調べる。`,
  };
});

add("diff-inflect", "diff", "変曲点", 2, (t, F) => {
  const a = t.ri(1, 5), A = a * a;
  return {
    q: `曲線 $y=\\log(x^2+${A})$ の変曲点の座標を求めよ。`,
    form: `$(\\pm ${F.n(a)},\\ \\log ${F.n(2 * A)})$`,
    steps: [
      `$y'=\\dfrac{2x}{x^2+${A}}$`,
      `$y''=\\dfrac{2(x^2+${A})-2x\\cdot 2x}{(x^2+${A})^2}=\\dfrac{2(${A}-x^2)}{(x^2+${A})^2}$`,
      `$y''$ は $x=\\pm ${a}$ の前後で符号が変わる。$y=\\log(${A}+${A})=\\log ${2 * A}$`,
    ],
    point: `変曲点は $y''=0$ で、その前後で $y''$ の符号が変わる点（グラフの曲がり方が変わる点）。`,
  };
});

add("diff-mvt", "diff", "平均値の定理", 2, (t, F) => {
  const p = t.ri(0, 3), q = t.ri(p + 1, 4), N = p * p + p * q + q * q;
  return {
    q: `$f(x)=x^3$ と区間 $${p}\\le x\\le ${q}$ について、$\\dfrac{f(${q})-f(${p})}{${q}-${p}}=f'(c)$、$${p}<c<${q}$ を満たす $c$ を求めよ。`,
    form: `$c=${F.rad(1, 3 * N, 3)}$`,
    steps: [
      `左辺：$\\dfrac{${q ** 3}-${p ** 3}}{${q - p}}=${N}$`,
      `$f'(c)=3c^2=${N}$ より $c^2=${frT(N, 3)}$`,
      `$${p}<c<${q}$ なので $c=${radT(1, 3 * N, 3)}$`,
    ],
    point: `平均値の定理：区間の両端を結ぶ直線と平行な接線が、区間の中に必ず引ける。$f'(c)=$（平均の傾き）を解く。`,
  };
});

add("diff-opttri", "diff", "接線が作る三角形の最大", 3, (t, F) => {
  const a = t.ri(1, 4), aT = a === 1 ? "" : a, [n, d] = red(2, a);
  return {
    q: `曲線 $y=e^{-${aT}x}$ 上の点 $\\mathrm{P}(t,\\ e^{-${aT}t})\\ (t\\ge 0)$ における接線と、$x$ 軸・$y$ 軸で囲まれた三角形の面積を $S(t)$ とする。$S(t)$ が最大となる $t$ と、最大値を求めよ。`,
    form: `$t=${F.fr(1, a)}$、最大値 $\\dfrac{${F.n(n)}}{${d === 1 ? "" : F.n(d)}e}$`,
    steps: [
      `接線：$y=-${aT}e^{-${aT}t}(x-t)+e^{-${aT}t}$。$x$ 切片 $t+${frT(1, a)}$、$y$ 切片 $(1+${aT}t)e^{-${aT}t}$`,
      `$S(t)=\\dfrac{1}{2}\\left(t+${frT(1, a)}\\right)(1+${aT}t)e^{-${aT}t}=\\dfrac{(1+${aT}t)^2e^{-${aT}t}}{${2 * a}}$`,
      `$S'(t)=\\dfrac{(1+${aT}t)(1-${aT}t)e^{-${aT}t}}{2}$。$t=${frT(1, a)}$ の前後で正から負なので最大`,
      `$S\\left(${frT(1, a)}\\right)=\\dfrac{4e^{-1}}{${2 * a}}=${d === 1 ? `\\dfrac{${n}}{e}` : `\\dfrac{${n}}{${d}e}`}$`,
    ],
    point: `面積を $t$ の関数で表して微分する。$e^{-at}$ は正なので、$S'(t)$ の符号は残りの因数で決まる。`,
  };
});

const CONES = [[10, 5], [12, 4], [9, 3], [8, 4], [6, 3], [12, 6]];
add("diff-rate", "diff", "水面の上がる速さ", 3, (t, F) => {
  const [H, R] = t.pick(CONES), v = t.ri(2, 6), h = t.ri(2, Math.min(6, H - 1));
  const [N, D] = red(v * H * H, R * R * h * h);
  return {
    q: `高さ $${H}$ cm、底面の半径 $${R}$ cm の直円錐の容器を、頂点を下にして置き、毎秒 $${v}$ cm$^3$ の割合で水を入れる。水の深さが $${h}$ cm になった瞬間の、水面の上がる速さを求めよ。`,
    form: `毎秒 $\\dfrac{${F.n(N)}}{${D === 1 ? "" : F.n(D)}\\pi}$ cm`,
    steps: [
      `深さ $x$ のとき水面の半径は $${frT(R, H)}x$。水の体積 $V=\\dfrac{\\pi}{3}\\left(${frT(R, H)}x\\right)^2x=${frT(R * R, 3 * H * H)}\\pi x^3$`,
      `両辺を時間 $t$ で微分：$\\dfrac{dV}{dt}=${frT(R * R, H * H)}\\pi x^2\\dfrac{dx}{dt}$。$\\dfrac{dV}{dt}=${v}$`,
      `$x=${h}$ を代入：$\\dfrac{dx}{dt}=\\dfrac{${v}}{${frT(R * R, H * H)}\\pi\\cdot ${h * h}}=${D === 1 ? `\\dfrac{${N}}{\\pi}` : `\\dfrac{${N}}{${D}\\pi}`}$`,
    ],
    point: `「速さ」は時間 $t$ での微分。体積と深さの関係式を作ってから、両辺を $t$ で微分する（合成関数の微分）。`,
  };
});

/* 積分法（追加） */
add("int-trigpow", "int", "sin・cos の置換積分", 1, (t, F) => {
  const n = t.ri(1, 6), c = t.ri(1, 3), sinPow = t.ri(0, 1) === 1, pw = n === 1 ? "" : `^{${n}}`, cT = c === 1 ? "" : c;
  const ig = sinPow ? `\\sin${pw} x\\cos x` : `\\cos${pw} x\\sin x`;
  return {
    q: `$\\displaystyle\\int_0^{\\frac{\\pi}{2}}${cT}${ig}\\,dx$ を求めよ。`,
    form: `$${F.fr(c, n + 1)}$`,
    steps: sinPow ? [
      `$t=\\sin x$ とおくと $dt=\\cos x\\,dx$。$x:0\\to\\dfrac{\\pi}{2}$ のとき $t:0\\to 1$`,
      `$\\displaystyle\\int_0^1 ${cT}t${pw}\\,dt=\\left[${frT(c, n + 1)}t^{${n + 1}}\\right]_0^1=${frT(c, n + 1)}$`,
    ] : [
      `$t=\\cos x$ とおくと $dt=-\\sin x\\,dx$。$x:0\\to\\dfrac{\\pi}{2}$ のとき $t:1\\to 0$`,
      `$\\displaystyle\\int_1^0 ${cT}t${pw}(-dt)=\\int_0^1 ${cT}t${pw}\\,dt=${frT(c, n + 1)}$`,
    ],
    point: `$\\sin^n x\\cos x$ は $t=\\sin x$、$\\cos^n x\\sin x$ は $t=\\cos x$ とおく。積分区間も $t$ に直す。`,
  };
});

add("int-xsin", "int", "x sin kx の定積分", 1, (t, F) => {
  const k = t.ri(1, 6), c = t.pick([1, 2, 3, 4, 6]), sg = k % 2 ? 1 : -1, kT = k === 1 ? "" : k, cT = c === 1 ? "" : c; need(c !== k);
  const p1 = k === 1 ? "-x\\cos x" : `-\\dfrac{x\\cos ${k}x}{${k}}`, p2 = k === 1 ? "\\cos x" : `\\dfrac{\\cos ${k}x}{${k}}`;
  return {
    q: `$\\displaystyle\\int_0^{\\pi}${cT}x\\sin ${kT}x\\,dx$ を求めよ。`,
    form: `$${F.fr(sg * c, k)}\\pi$`,
    steps: [
      `部分積分：$\\displaystyle\\int x\\sin ${kT}x\\,dx=${p1}+\\int ${p2}\\,dx$`,
      `$\\left[\\ \\right]_0^{\\pi}$ の部分：$\\cos ${kT}\\pi=${-sg}$ より $${frT(sg, k)}\\pi$。残りの積分は $\\sin$ になって $0$`,
      `$${c}$ 倍して $${frT(sg * c, k)}\\pi$`,
    ],
    point: `$x\\times$（三角関数）は、$x$ を微分する側にする部分積分。$\\cos k\\pi=(-1)^k$ を使う。`,
  };
});

add("int-rootline", "int", "曲線と直線で囲む面積", 1, (t, F) => {
  const a = t.ri(1, 5), ln = a === 1 ? "x" : `\\dfrac{x}{${a}}`;
  return {
    q: `曲線 $y=\\sqrt{x}$ と直線 $y=${ln}$ で囲まれた部分の面積を求めよ。`,
    form: `$${F.fr(a ** 3, 6)}$`,
    steps: [
      `交点：$\\sqrt{x}=${ln}$ より $x=0,\\ ${a * a}$。$0\\le x\\le ${a * a}$ では $\\sqrt{x}\\ge ${ln}$`,
      `$S=\\displaystyle\\int_0^{${a * a}}\\left(\\sqrt{x}-${ln}\\right)dx=\\left[\\dfrac{2}{3}x\\sqrt{x}-\\dfrac{x^2}{${2 * a}}\\right]_0^{${a * a}}$`,
      `$=${frT(2 * a ** 3, 3)}-${frT(a ** 3, 2)}=${frT(a ** 3, 6)}$`,
    ],
    point: `$\\sqrt{x}=x^{\\frac{1}{2}}$ の原始関数は $\\dfrac{2}{3}x^{\\frac{3}{2}}$。上にある方から下にある方を引いて積分する。`,
  };
});

add("int-pfrac", "int", "部分分数分解と定積分", 2, (t, F) => {
  const p = t.ri(1, 4), m = t.ri(1, 4);
  const N0 = (m + p) * (p + 1), D0 = (m + p + 1) * p, [N, D] = red(N0, D0);
  return {
    q: `$\\displaystyle\\int_0^{${m}}\\dfrac{dx}{(x+${p})(x+${p + 1})}$ を求めよ。`,
    form: `$\\log ${F.fr(N, D)}$`,
    steps: [
      `部分分数分解：$\\dfrac{1}{(x+${p})(x+${p + 1})}=\\dfrac{1}{x+${p}}-\\dfrac{1}{x+${p + 1}}$`,
      `$\\left[\\log(x+${p})-\\log(x+${p + 1})\\right]_0^{${m}}=\\log\\dfrac{${m + p}}{${m + p + 1}}-\\log\\dfrac{${p}}{${p + 1}}$`,
      `$=\\log\\dfrac{${N0}}{${D0}}${N0 === N ? "" : `=\\log ${frT(N, D)}`}$`,
    ],
    point: `分母が積の分数は「差」に分ける（部分分数分解）。$\\displaystyle\\int\\dfrac{dx}{x+a}=\\log|x+a|$。`,
  };
});

add("int-sinsq", "int", "三角関数の直交性", 2, (t, F) => {
  const a = t.ri(1, 3), b = t.ri(1, 3), m = t.ri(1, 4), n = t.ri(1, 4); need(m !== n && a * a + b * b !== 2);
  const T = (c, k) => `${c === 1 ? "" : c}\\sin ${k === 1 ? "" : k}x`;
  return {
    q: `$\\displaystyle\\int_0^{\\pi}(${T(a, m)}+${T(b, n)})^2\\,dx$ を求めよ。`,
    form: `$${F.fr(a * a + b * b, 2)}\\pi$`,
    steps: [
      `展開：$${a * a === 1 ? "" : a * a}\\sin^2 ${m === 1 ? "" : m}x+${2 * a * b}\\sin ${m === 1 ? "" : m}x\\sin ${n === 1 ? "" : n}x+${b * b === 1 ? "" : b * b}\\sin^2 ${n === 1 ? "" : n}x$`,
      `$\\displaystyle\\int_0^{\\pi}\\sin^2 kx\\,dx=\\int_0^{\\pi}\\dfrac{1-\\cos 2kx}{2}dx=\\dfrac{\\pi}{2}$`,
      `積を和に直すと $\\sin mx\\sin nx=\\dfrac{1}{2}\\{\\cos(m-n)x-\\cos(m+n)x\\}$。$m\\neq n$ なので $0$ から $\\pi$ の積分は $0$`,
      `合計 $(${a * a}+${b * b})\\times\\dfrac{\\pi}{2}=${frT(a * a + b * b, 2)}\\pi$`,
    ],
    point: `$m\\neq n$ なら $\\displaystyle\\int_0^{\\pi}\\sin mx\\sin nx\\,dx=0$（直交性）。2乗の部分だけが残る。`,
  };
});

add("int-arc", "int", "曲線の長さ", 2, (t, F) => {
  const n = t.ri(2, 5), a = n * n - 1;
  return {
    q: `曲線 $y=\\dfrac{2}{3}x\\sqrt{x}\\ (0\\le x\\le ${a})$ の長さを求めよ。`,
    form: `$${F.fr(2 * (n ** 3 - 1), 3)}$`,
    steps: [
      `$y'=\\sqrt{x}$ より $\\sqrt{1+(y')^2}=\\sqrt{1+x}$`,
      `長さ $L=\\displaystyle\\int_0^{${a}}\\sqrt{1+x}\\,dx=\\left[\\dfrac{2}{3}(1+x)\\sqrt{1+x}\\right]_0^{${a}}$`,
      `$=\\dfrac{2}{3}(${n * n}\\cdot ${n}-1)=${frT(2 * (n ** 3 - 1), 3)}$`,
    ],
    point: `曲線 $y=f(x)$ の長さは $\\displaystyle\\int_a^b\\sqrt{1+\\{f'(x)\\}^2}\\,dx$。根号の中がきれいな形になる問題が多い。`,
  };
});

add("int-sumest", "int", "積分で和を見積もる", 3, (t, F) => {
  const m = t.ri(5, 12), N = m * m;
  let S = 0; for (let k = 1; k <= N; k++) S += 1 / Math.sqrt(k);
  need(Math.floor(S) === 2 * m - 2);
  return {
    q: `$S=\\displaystyle\\sum_{k=1}^{${N}}\\dfrac{1}{\\sqrt{k}}$ の整数部分を求めよ。`,
    form: `$${F.n(2 * m - 2)}$`,
    steps: [
      `$\\dfrac{1}{\\sqrt{x}}$ は減少するので、$k\\le x\\le k+1$ で $\\dfrac{1}{\\sqrt{k+1}}\\le\\dfrac{1}{\\sqrt{x}}\\le\\dfrac{1}{\\sqrt{k}}$`,
      `下から：$S>\\displaystyle\\int_1^{${N + 1}}\\dfrac{dx}{\\sqrt{x}}=2\\sqrt{${N + 1}}-2>2\\sqrt{${N}}-2=${2 * m - 2}$`,
      `上から：$S<1+\\displaystyle\\int_1^{${N}}\\dfrac{dx}{\\sqrt{x}}=1+2\\sqrt{${N}}-2=${2 * m - 1}$`,
      `$${2 * m - 2}<S<${2 * m - 1}$ なので、整数部分は $${2 * m - 2}$`,
    ],
    point: `和は長方形の面積の合計。減少関数なら、積分（曲線の下の面積）で上と下からはさめる。`,
  };
});

add("int-wallis", "int", "sinⁿ の定積分（漸化式）", 3, (t, F) => {
  const n = t.ri(4, 8), ev = n % 2 === 0;
  let num = 1, den = 1; const fr = [];
  for (let k = n; k >= 2; k -= 2) { num *= k - 1; den *= k; fr.push(`\\dfrac{${k - 1}}{${k}}`); }
  const last = ev ? "\\dfrac{\\pi}{2}" : "1", res = ev ? `${frT(num, 2 * den)}\\pi` : frT(num, den);
  return {
    q: `$I_n=\\displaystyle\\int_0^{\\frac{\\pi}{2}}\\sin^n x\\,dx$ は、部分積分により $I_n=\\dfrac{n-1}{n}I_{n-2}\\ (n\\ge 2)$ を満たす。$I_{${n}}$ を求めよ。`,
    form: ev ? `$${F.fr(num, 2 * den)}\\pi$` : `$${F.fr(num, den)}$`,
    steps: [
      `$I_0=\\displaystyle\\int_0^{\\frac{\\pi}{2}}dx=\\dfrac{\\pi}{2}$、$I_1=\\displaystyle\\int_0^{\\frac{\\pi}{2}}\\sin x\\,dx=1$`,
      `漸化式をくり返し使う：$I_{${n}}=${fr.join("\\cdot ")}\\cdot I_{${ev ? 0 : 1}}$`,
      `$=${fr.join("\\cdot ")}\\cdot ${last}=${res}$`,
    ],
    point: `$\\sin^n x$ の積分は、2つずつ次数を下げる漸化式で $I_0$ か $I_1$ まで戻す。$n$ が偶数なら $\\pi$ がつく。`,
  };
});

/* ベクトル（追加） */
const ROT_B = { 45: ([p, q]) => [p - q, p + q], 90: ([p, q]) => [-q, p], 135: ([p, q]) => [-p - q, p - q] };
const COSV = { 45: "\\dfrac{\\sqrt{2}}{2}", 90: "0", 135: "-\\dfrac{\\sqrt{2}}{2}" };
add("vec-angle", "vec", "2つのベクトルのなす角", 1, (t, F) => {
  const a = [t.ri(-3, 3), t.ri(-3, 3)], deg = t.pick([45, 90, 135]), s = t.ri(1, 2); need(a[0] || a[1]);
  const b = ROT_B[deg](a).map(x => x * s), d = dot(a, b), A = dot(a, a), B = dot(b, b);
  return {
    q: `$\\vec{a}=(${a[0]},\\ ${a[1]})$、$\\vec{b}=(${b[0]},\\ ${b[1]})$ のなす角 $\\theta\\ (0\\le\\theta\\le\\pi)$ を求めよ。`,
    form: `$\\theta=${F.fr(deg, 180)}\\pi$`,
    steps: [
      `$\\vec{a}\\cdot\\vec{b}=${d}$、$|\\vec{a}|=\\sqrt{${A}}$、$|\\vec{b}|=\\sqrt{${B}}$`,
      `$\\cos\\theta=\\dfrac{\\vec{a}\\cdot\\vec{b}}{|\\vec{a}||\\vec{b}|}=\\dfrac{${d}}{\\sqrt{${A}}\\sqrt{${B}}}=${COSV[deg]}$`,
      `$0\\le\\theta\\le\\pi$ より $\\theta=${angRaw(deg)}$`,
    ],
    point: `なす角は $\\cos\\theta=\\dfrac{\\vec{a}\\cdot\\vec{b}}{|\\vec{a}||\\vec{b}|}$ から。$\\sqrt{A}\\sqrt{B}=\\sqrt{AB}$ をまとめて約分する。`,
  };
});

add("vec-perp", "vec", "垂直になる条件", 1, (t, F) => {
  const a = [t.ri(-3, 3), t.ri(-3, 3), t.ri(-3, 3)], b = [t.ri(-3, 3), t.ri(-3, 3), t.ri(-3, 3)];
  const ab = dot(a, b), bb = dot(b, b); need(ab !== 0 && bb > 0);
  return {
    q: `$\\vec{a}=${vecT(a)}$、$\\vec{b}=${vecT(b)}$ とする。$\\vec{a}+t\\vec{b}$ と $\\vec{b}$ が垂直になるような実数 $t$ を求めよ。`,
    form: `$t=${F.fr(-ab, bb)}$`,
    steps: [
      `垂直 ⇔ 内積が $0$：$(\\vec{a}+t\\vec{b})\\cdot\\vec{b}=\\vec{a}\\cdot\\vec{b}+t|\\vec{b}|^2=0$`,
      `$\\vec{a}\\cdot\\vec{b}=${ab}$、$|\\vec{b}|^2=${bb}$`,
      `$${ab}+${bb}t=0$ より $t=${frT(-ab, bb)}$`,
    ],
    point: `垂直の条件は「内積 $=0$」。成分で計算するより、まず $\\vec{a}\\cdot\\vec{b}$ と $|\\vec{b}|^2$ の式にしておくと速い。`,
  };
});

add("vec-planept", "vec", "平面上の点", 1, (t, F) => {
  const a = t.ri(1, 6), b = t.ri(1, 6), c = t.ri(1, 6), p = t.ri(-2, 3), q = t.ri(-2, 3);
  const un = a * b - p * b - q * a, ud = a * b; need(un !== 0 && (p || q));
  return {
    q: `3点 $\\mathrm{A}(${a},\\ 0,\\ 0)$、$\\mathrm{B}(0,\\ ${b},\\ 0)$、$\\mathrm{C}(0,\\ 0,\\ ${c})$ を通る平面上に、点 $\\mathrm{P}(${p},\\ ${q},\\ z)$ がある。$z$ の値を求めよ。`,
    form: `$z=${F.fr(c * un, ud)}$`,
    steps: [
      `P が平面 ABC 上 ⇔ $\\overrightarrow{\\mathrm{OP}}=s\\overrightarrow{\\mathrm{OA}}+t\\overrightarrow{\\mathrm{OB}}+u\\overrightarrow{\\mathrm{OC}}$、$s+t+u=1$`,
      `成分を比べて $${p}=${a}s$、$${q}=${b}t$、$z=${c}u$。$s=${frT(p, a)}$、$t=${frT(q, b)}$`,
      `$u=1-s-t=${frT(un, ud)}$。$z=${c}u=${frT(c * un, ud)}$`,
    ],
    point: `点が平面 ABC 上にある条件は、係数の和が $1$ の形 $s\\overrightarrow{\\mathrm{OA}}+t\\overrightarrow{\\mathrm{OB}}+u\\overrightarrow{\\mathrm{OC}}$（$s+t+u=1$）。`,
  };
});

add("vec-proj", "vec", "正射影（垂線の足）", 2, (t, F) => {
  const a = [t.ri(-2, 2), t.ri(-2, 2), t.ri(-2, 2)], b = [t.ri(-3, 3), t.ri(-3, 3), t.ri(-3, 3)];
  const ab = dot(a, b), aa = dot(a, a); need(aa >= 2 && ab !== 0);
  return {
    q: `$\\vec{a}=${vecT(a)}$、点 $\\mathrm{B}${vecT(b)}$ とする。点 B から、原点を通り $\\vec{a}$ に平行な直線に下ろした垂線の足 H の座標を求めよ。`,
    form: `$\\mathrm{H}(${a.map(x => F.fr(ab * x, aa)).join(",\\ ")})$`,
    steps: [
      `H は直線上なので $\\overrightarrow{\\mathrm{OH}}=k\\vec{a}$ とおける。$\\overrightarrow{\\mathrm{BH}}\\perp\\vec{a}$ より $(k\\vec{a}-\\overrightarrow{\\mathrm{OB}})\\cdot\\vec{a}=0$`,
      `$k=\\dfrac{\\overrightarrow{\\mathrm{OB}}\\cdot\\vec{a}}{|\\vec{a}|^2}=\\dfrac{${ab}}{${aa}}${frT(ab, aa) === `\\dfrac{${ab}}{${aa}}` ? "" : `=${frT(ab, aa)}`}$`,
      `$\\overrightarrow{\\mathrm{OH}}=${frT(ab, aa)}${vecT(a)}$ より H の座標は $(${a.map(x => frT(ab * x, aa)).join(",\\ ")})$`,
    ],
    point: `垂線の足は「直線上の点を $k$ でおく」＋「垂直 ⇔ 内積 $0$」。$k=\\dfrac{\\vec{b}\\cdot\\vec{a}}{|\\vec{a}|^2}$ を正射影という。`,
  };
});

add("vec-distplane", "vec", "点と平面の距離", 2, (t, F) => {
  const a = t.ri(1, 4), b = t.ri(1, 4), c = t.ri(1, 4), P = [t.ri(-2, 2), t.ri(-2, 2), t.ri(-2, 2)];
  let A = b * c, B = c * a, C = a * b, D = a * b * c; const g = gcd(gcd(A, B), gcd(C, D)); A /= g; B /= g; C /= g; D /= g;
  const num = Math.abs(A * P[0] + B * P[1] + C * P[2] - D), M = A * A + B * B + C * C; need(num !== 0);
  return {
    q: `3点 $(${a},\\ 0,\\ 0)$、$(0,\\ ${b},\\ 0)$、$(0,\\ 0,\\ ${c})$ を通る平面を $\\alpha$ とする。点 $\\mathrm{P}${vecT(P)}$ と平面 $\\alpha$ の距離を求めよ。`,
    form: `$${F.rad(num, M, M)}$`,
    steps: [
      `平面 $\\alpha$：$${[[a, "x"], [b, "y"], [c, "z"]].map(([v, w]) => (v === 1 ? w : `\\dfrac{${w}}{${v}}`)).join("+")}=1$。分母をはらって $${cf1(A, "x")}+${cf1(B, "y")}+${cf1(C, "z")}=${D}$`,
      `点と平面の距離：$\\dfrac{|${A}\\cdot ${par(P[0])}+${B}\\cdot ${par(P[1])}+${C}\\cdot ${par(P[2])}-${D}|}{\\sqrt{${A * A}+${B * B}+${C * C}}}=\\dfrac{${num}}{\\sqrt{${M}}}$`,
      `${Number.isInteger(Math.sqrt(M)) ? "計算して" : "有理化して"} $${radT(num, M, M)}$`,
    ],
    point: `点 $(x_0,y_0,z_0)$ と平面 $ax+by+cz=d$ の距離は $\\dfrac{|ax_0+by_0+cz_0-d|}{\\sqrt{a^2+b^2+c^2}}$（平面の場合の公式）。`,
  };
});

add("vec-tetvol", "vec", "四面体の体積", 2, (t, F) => {
  const a = t.pick([-3, -2, -1, 1, 2, 3]), u = t.ri(-2, 3), b = t.pick([-3, -2, -1, 1, 2, 3]), p = t.ri(-2, 2), q = t.ri(-2, 2), c = t.pick([-4, -3, -2, -1, 1, 2, 3, 4]);
  const V = Math.abs(a * b * c);
  return {
    q: `4点 $\\mathrm{O}(0,\\ 0,\\ 0)$、$\\mathrm{A}(${a},\\ 0,\\ 0)$、$\\mathrm{B}(${u},\\ ${b},\\ 0)$、$\\mathrm{C}(${p},\\ ${q},\\ ${c})$ を頂点とする四面体の体積を求めよ。`,
    form: `$${F.fr(V, 6)}$`,
    steps: [
      `三角形 OAB は $xy$ 平面上。底辺 OA $=${Math.abs(a)}$、高さは B の $y$ 座標の大きさ $${Math.abs(b)}$ で、面積 $${frT(Math.abs(a * b), 2)}$`,
      `C から $xy$ 平面までの距離は $z$ 座標の大きさ $${Math.abs(c)}$`,
      `体積 $=\\dfrac{1}{3}\\times ${frT(Math.abs(a * b), 2)}\\times ${Math.abs(c)}=${frT(V, 6)}$`,
    ],
    point: `四面体の体積は $\\dfrac{1}{3}\\times$ 底面積 $\\times$ 高さ。座標平面上にある面を底面にすると、高さが座標から読める。`,
  };
});

add("vec-sphere", "vec", "球面と平面の交わり", 2, (t, F) => {
  const p = t.ri(-3, 3), q = t.ri(-3, 3), r = t.ri(-3, 3), R = t.ri(3, 7), k = t.ri(r - R + 1, r + R - 1);
  need(p || q || r);
  const d = p * p + q * q + r * r - R * R, h = R * R - (k - r) ** 2;
  return {
    q: `球面 $x^2+y^2+z^2${cfn(-2 * p, "x")}${cfn(-2 * q, "y")}${cfn(-2 * r, "z")}${cfn(d, "")}=0$ の中心の座標と半径を求めよ。また、この球面と平面 $z=${k}$ が交わってできる円の半径を求めよ。`,
    form: `中心 $(${F.n(p)},\\ ${F.n(q)},\\ ${F.n(r)})$、半径 $${F.n(R)}$、円の半径 $${F.rad(1, h)}$`,
    steps: [
      `平方完成：$${xm(p)}^2+${xm(q, "y")}^2+${xm(r, "z")}^2=${R * R}$`,
      `球の中心と平面 $z=${k}$ の距離は $|${k}-${par(r)}|=${Math.abs(k - r)}$`,
      `三平方の定理で、円の半径は $\\sqrt{${R * R}-${(k - r) ** 2}}=${radT(1, h)}$`,
    ],
    point: `球を平面で切った切り口は円。半径は「球の半径」と「中心から平面までの距離」の直角三角形で求める。`,
  };
});

add("vec-tetlen", "vec", "正四面体の中の線分", 3, (t, F) => {
  const e = t.pick([2, 4, 6]), [s1, s2] = t.pick(RATIOS), u = s1, w = s1 + s2;
  const K = 3 * w * w - 4 * u * w + 4 * u * u;
  return {
    q: `1辺の長さ $${e}$ の正四面体 OABC で、辺 OA を $${s1}:${s2}$ に内分する点を P、辺 BC の中点を Q とする。$\\overrightarrow{\\mathrm{OA}}=\\vec{a}$、$\\overrightarrow{\\mathrm{OB}}=\\vec{b}$、$\\overrightarrow{\\mathrm{OC}}=\\vec{c}$ として、線分 PQ の長さを求めよ。`,
    form: `$${F.rad(e, K, 2 * w)}$`,
    steps: [
      `$|\\vec{a}|=|\\vec{b}|=|\\vec{c}|=${e}$。どの2つの内積も $${e}\\cdot ${e}\\cos 60^\\circ=${e * e / 2}$`,
      `$\\overrightarrow{\\mathrm{PQ}}=\\dfrac{\\vec{b}+\\vec{c}}{2}-${frT(u, w)}\\vec{a}$`,
      `$|\\overrightarrow{\\mathrm{PQ}}|^2=\\dfrac{|\\vec{b}+\\vec{c}|^2}{4}-${frT(u, w)}\\vec{a}\\cdot(\\vec{b}+\\vec{c})+${frT(u * u, w * w)}|\\vec{a}|^2$`,
      `$=${frT(3 * e * e, 4)}-${frT(u * e * e, w)}+${frT(u * u * e * e, w * w)}=${frT(e * e * K, 4 * w * w)}$。PQ $=${radT(e, K, 2 * w)}$`,
    ],
    point: `正四面体は「長さが同じ・内積が同じ」3つのベクトルで表す。長さは2乗して内積で展開する。`,
  };
});

add("vec-circum", "vec", "外心の位置ベクトル", 3, (t, F) => {
  const p = t.ri(2, 5), q = t.ri(2, 5), d = t.ri(-(p * q - 1), p * q - 1), D = p * p * q * q - d * d;
  need(d !== 0 && D > 0 && d !== p * p && d !== q * q);
  const [sn, sd] = red(q * q * (p * p - d), 2 * D), [tn, td] = red(p * p * (q * q - d), 2 * D);
  return {
    q: `三角形 OAB で $|\\overrightarrow{\\mathrm{OA}}|=${p}$、$|\\overrightarrow{\\mathrm{OB}}|=${q}$、$\\overrightarrow{\\mathrm{OA}}\\cdot\\overrightarrow{\\mathrm{OB}}=${d}$ とする。外心を P として $\\overrightarrow{\\mathrm{OP}}=s\\overrightarrow{\\mathrm{OA}}+t\\overrightarrow{\\mathrm{OB}}$ と表すとき、$s,\\ t$ を求めよ。`,
    form: `$s=${F.fr(sn, sd)}$、$t=${F.fr(tn, td)}$`,
    steps: [
      `外心は各辺の垂直二等分線上。OA の中点を M とすると $\\overrightarrow{\\mathrm{MP}}\\perp\\overrightarrow{\\mathrm{OA}}$ から $\\overrightarrow{\\mathrm{OP}}\\cdot\\overrightarrow{\\mathrm{OA}}=\\dfrac{1}{2}|\\overrightarrow{\\mathrm{OA}}|^2$`,
      `同様に $\\overrightarrow{\\mathrm{OP}}\\cdot\\overrightarrow{\\mathrm{OB}}=\\dfrac{1}{2}|\\overrightarrow{\\mathrm{OB}}|^2$`,
      `$${p * p}s${cfn(d, "t")}=${frT(p * p, 2)}$、$${cf1(d, "s")}+${q * q}t=${frT(q * q, 2)}$`,
      `連立して $s=${frT(sn, sd)}$、$t=${frT(tn, td)}$`,
    ],
    point: `外心は「辺の中点から垂直」の条件を内積で書く。$\\overrightarrow{\\mathrm{OP}}\\cdot\\overrightarrow{\\mathrm{OA}}=\\dfrac{|\\overrightarrow{\\mathrm{OA}}|^2}{2}$ の形を覚えておくと速い。`,
  };
});

/* 平面上の曲線（追加） */
add("curve-paramconv", "curve", "媒介変数表示から方程式へ", 1, (t, F) => {
  const a = t.ri(1, 5), b = t.ri(1, 5), p = t.ri(-3, 3), q = t.ri(-3, 3); need(a !== b && (p || q));
  const xp = p === 0 ? "x^2" : `(x${p < 0 ? "+" : "-"}${F.n(Math.abs(p))})^2`;
  const yp = q === 0 ? "y^2" : `(y${q < 0 ? "+" : "-"}${F.n(Math.abs(q))})^2`;
  return {
    q: `$x=${a === 1 ? "" : a}\\cos\\theta${cfn(p, "")}$、$y=${b === 1 ? "" : b}\\sin\\theta${cfn(q, "")}$ で表される曲線の方程式を求めよ。`,
    form: `$\\dfrac{${xp}}{${F.n(a * a)}}+\\dfrac{${yp}}{${F.n(b * b)}}=1$`,
    steps: [
      `$\\cos\\theta=\\dfrac{${poly([1, -p])}}{${a}}$、$\\sin\\theta=\\dfrac{${poly([1, -q], "y")}}{${b}}$`,
      `$\\cos^2\\theta+\\sin^2\\theta=1$ に代入：$\\dfrac{${xm(p)}^2}{${a * a}}+\\dfrac{${xm(q, "y")}^2}{${b * b}}=1$`,
    ],
    point: `$\\cos\\theta$ と $\\sin\\theta$ を $x,\\ y$ で表し、$\\cos^2\\theta+\\sin^2\\theta=1$ で $\\theta$ を消す。中心 $(${p},\\ ${q})$ の楕円になる。`,
  };
});

add("curve-polarpt", "curve", "直交座標から極座標へ", 1, (t, F) => {
  const P = polarPt(t), rad = P.deg * Math.PI / 180;
  return {
    q: `直交座標が $(${P.x},\\ ${P.y})$ である点の極座標 $(r,\\ \\theta)$ を求めよ（$r>0$、$0\\le\\theta<2\\pi$）。`,
    form: `$r=${F.rad(P.r[0], P.r[1])}$、$\\theta=${F.fr(P.deg, 180)}\\pi$`,
    steps: [
      `$r=\\sqrt{x^2+y^2}=\\sqrt{${P.r2}}=${radT(...P.r)}$`,
      `$\\cos\\theta=\\dfrac{x}{r}=${trigT(Math.cos(rad))}$、$\\sin\\theta=\\dfrac{y}{r}=${trigT(Math.sin(rad))}$`,
      `$0\\le\\theta<2\\pi$ より $\\theta=${angRaw(P.deg)}$`,
    ],
    point: `極座標は $r=\\sqrt{x^2+y^2}$、$\\cos\\theta=\\dfrac{x}{r}$、$\\sin\\theta=\\dfrac{y}{r}$。点がどの象限にあるかで $\\theta$ を決める。`,
  };
});

const PY = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13]];
add("curve-elltan", "curve", "楕円の接線", 2, (t, F) => {
  const A = t.ri(2, 5), B = t.ri(2, 5), [u, v, w] = t.pick(PY), sx = t.pick([1, -1]), sy = t.pick([1, -1]); need(A !== B);
  const x1 = frT(sx * A * u, w), y1 = frT(sy * B * v, w);
  return {
    q: `楕円 $\\dfrac{x^2}{${A * A}}+\\dfrac{y^2}{${B * B}}=1$ 上の点 $\\left(${x1},\\ ${y1}\\right)$ における接線の $x$ 切片と $y$ 切片を求めよ。`,
    form: `$x$ 切片 $${F.fr(sx * A * w, u)}$、$y$ 切片 $${F.fr(sy * B * w, v)}$`,
    steps: [
      `楕円上の点 $(x_1,\\ y_1)$ における接線は $\\dfrac{x_1x}{${A * A}}+\\dfrac{y_1y}{${B * B}}=1$`,
      `$y=0$ とおくと $x=\\dfrac{${A * A}}{x_1}=${frT(sx * A * w, u)}$`,
      `$x=0$ とおくと $y=\\dfrac{${B * B}}{y_1}=${frT(sy * B * w, v)}$`,
    ],
    point: `楕円 $\\dfrac{x^2}{a^2}+\\dfrac{y^2}{b^2}=1$ 上の点 $(x_1,\\ y_1)$ の接線は $\\dfrac{x_1x}{a^2}+\\dfrac{y_1y}{b^2}=1$。2乗の片方を $x_1$ に変えるだけ。`,
  };
});

add("curve-conicstd", "curve", "楕円の方程式の標準形", 2, (t, F) => {
  const p = t.ri(-3, 3), q = t.ri(-3, 3), a = t.ri(2, 5), b = t.ri(2, 5); need(a !== b && (p || q));
  const K = b * b * p * p + a * a * q * q - a * a * b * b;
  return {
    q: `方程式 $${b * b}x^2+${a * a}y^2${cfn(-2 * b * b * p, "x")}${cfn(-2 * a * a * q, "y")}${cfn(K, "")}=0$ が表す楕円の中心の座標と、長軸の長さを求めよ。`,
    form: `中心 $(${F.n(p)},\\ ${F.n(q)})$、長軸の長さ $${F.n(2 * Math.max(a, b))}$`,
    steps: [
      `$x$ と $y$ をそれぞれ平方完成：$${b * b}${xm(p)}^2+${a * a}${xm(q, "y")}^2=${a * a * b * b}$`,
      `両辺を $${a * a * b * b}$ で割る：$\\dfrac{${xm(p)}^2}{${a * a}}+\\dfrac{${xm(q, "y")}^2}{${b * b}}=1$`,
      `中心 $(${p},\\ ${q})$。分母の大きい方 $${Math.max(a, b) ** 2}$ から長軸の長さは $2\\times ${Math.max(a, b)}=${2 * Math.max(a, b)}$`,
    ],
    point: `2次の項の係数で平方完成し、右辺を $1$ にする。中心をずらした楕円 $\\dfrac{(x-p)^2}{a^2}+\\dfrac{(y-q)^2}{b^2}=1$ の形にする。`,
  };
});

const DIR = [[5, 3], [5, 4], [13, 5], [13, 12], [10, 6], [10, 8]];
add("curve-directrix", "curve", "焦点と準線から楕円を求める", 2, (t, F) => {
  const [a, c] = t.pick(DIR), b2 = a * a - c * c, g = gcd(a, c);
  return {
    q: `点 $\\mathrm{F}(${c},\\ 0)$ と直線 $\\ell:\\ x=${frT(a * a, c)}$ がある。点 P から $\\ell$ に下ろした垂線の足を H とするとき、$\\mathrm{PF}:\\mathrm{PH}=${c / g}:${a / g}$ を満たす点 P の軌跡の方程式を求めよ。`,
    form: `$\\dfrac{x^2}{${F.n(a * a)}}+\\dfrac{y^2}{${F.n(b2)}}=1$`,
    steps: [
      `$\\mathrm{P}(x,\\ y)$ とする。$\\mathrm{PF}^2=\\left(${frT(c, a)}\\right)^2\\mathrm{PH}^2$ より $(x-${c})^2+y^2=\\left(${frT(c, a)}x-${a}\\right)^2$`,
      `展開すると $-${2 * c}x$ の項が両辺で消え、$${frT(b2, a * a)}x^2+y^2=${b2}$`,
      `両辺を $${b2}$ で割って $\\dfrac{x^2}{${a * a}}+\\dfrac{y^2}{${b2}}=1$`,
    ],
    point: `焦点と準線からの距離の比（離心率 $e$）が $e<1$ なら楕円、$e=1$ なら放物線、$e>1$ なら双曲線。`,
  };
});

add("curve-astroid", "curve", "アステロイドの長さと面積", 3, (t, F) => {
  const a = t.ri(1, 4), aT = a === 1 ? "" : a;
  return {
    q: `曲線 $x=${aT}\\cos^3\\theta$、$y=${aT}\\sin^3\\theta\\ (0\\le\\theta\\le 2\\pi)$ の長さと、この曲線で囲まれた部分の面積を求めよ。`,
    form: `長さ $${F.n(6 * a)}$、面積 $${F.fr(3 * a * a, 8)}\\pi$`,
    steps: [
      `$\\dfrac{dx}{d\\theta}=-${3 * a}\\cos^2\\theta\\sin\\theta$、$\\dfrac{dy}{d\\theta}=${3 * a}\\sin^2\\theta\\cos\\theta$。速さは $${3 * a}|\\sin\\theta\\cos\\theta|$`,
      `対称性から第1象限の4倍：長さ $=4\\displaystyle\\int_0^{\\frac{\\pi}{2}}${3 * a}\\sin\\theta\\cos\\theta\\,d\\theta=4\\times ${frT(3 * a, 2)}=${6 * a}$`,
      `面積 $=4\\displaystyle\\int_0^{\\frac{\\pi}{2}}y\\left(-\\dfrac{dx}{d\\theta}\\right)d\\theta=${12 * a * a}\\int_0^{\\frac{\\pi}{2}}\\sin^4\\theta\\cos^2\\theta\\,d\\theta$`,
      `$\\displaystyle\\int_0^{\\frac{\\pi}{2}}\\sin^4\\theta\\cos^2\\theta\\,d\\theta=\\dfrac{\\pi}{32}$ より、面積は $${frT(3 * a * a, 8)}\\pi$`,
    ],
    point: `対称な曲線は第1象限だけ計算して4倍する。面積は $\\int y\\,dx$ を $\\theta$ の積分に直す（向きに注意）。`,
  };
});

add("curve-cardioid", "curve", "カージオイドの面積と長さ", 3, (t, F) => {
  const a = t.ri(1, 4), aT = a === 1 ? "" : a;
  return {
    q: `極方程式 $r=${a === 1 ? "1+\\cos\\theta" : `${a}(1+\\cos\\theta)`}\\ (0\\le\\theta\\le 2\\pi)$ で表される曲線で囲まれた部分の面積と、曲線の長さを求めよ。`,
    form: `面積 $${F.fr(3 * a * a, 2)}\\pi$、長さ $${F.n(8 * a)}$`,
    steps: [
      `面積 $=\\dfrac{1}{2}\\displaystyle\\int_0^{2\\pi}r^2d\\theta=${frT(a * a, 2)}\\int_0^{2\\pi}(1+2\\cos\\theta+\\cos^2\\theta)\\,d\\theta$`,
      `$\\cos$ の項は $0$、$\\cos^2\\theta$ の積分は $\\pi$ なので、面積は $${frT(a * a, 2)}(2\\pi+\\pi)=${frT(3 * a * a, 2)}\\pi$`,
      `長さ $=\\displaystyle\\int_0^{2\\pi}\\sqrt{r^2+\\left(\\dfrac{dr}{d\\theta}\\right)^2}d\\theta=\\int_0^{2\\pi}${aT}\\sqrt{2+2\\cos\\theta}\\,d\\theta$`,
      `$\\sqrt{2+2\\cos\\theta}=2\\left|\\cos\\dfrac{\\theta}{2}\\right|$ より、長さは $${2 * a}\\times 4=${8 * a}$`,
    ],
    point: `極方程式の面積は $\\dfrac{1}{2}\\int r^2d\\theta$、長さは $\\int\\sqrt{r^2+(r')^2}\\,d\\theta$。半角の公式で根号を外す。`,
  };
});

const HYP3 = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]];
add("curve-hypprod", "curve", "双曲線と漸近線までの距離", 3, (t, F) => {
  const [A, B, C] = t.pick(HYP3);
  return {
    q: `双曲線 $\\dfrac{x^2}{${A * A}}-\\dfrac{y^2}{${B * B}}=1$ 上の点 P から2本の漸近線までの距離の積は、P によらず一定である。その値を求めよ。`,
    form: `$${F.fr(A * A * B * B, C * C)}$`,
    steps: [
      `漸近線は $${B}x-${A}y=0$ と $${B}x+${A}y=0$。$\\mathrm{P}(x_0,\\ y_0)$ からの距離はそれぞれ $\\dfrac{|${B}x_0\\mp ${A}y_0|}{\\sqrt{${B * B}+${A * A}}}$`,
      `積は $\\dfrac{|${B * B}x_0^2-${A * A}y_0^2|}{${C * C}}$`,
      `P は双曲線上なので $${B * B}x_0^2-${A * A}y_0^2=${A * A * B * B}$。積は $${frT(A * A * B * B, C * C)}$`,
    ],
    point: `距離の積は、2つの1次式の積が $(\\ )^2-(\\ )^2$ になることを使う。曲線の方程式を代入すると一定になる。`,
  };
});

/* 複素数平面（追加） */
add("cplx-div", "cplx", "複素数の割り算", 1, (t, F) => {
  const a = t.ri(-5, 5), b = t.ri(-5, 5), c = t.ri(-3, 3), d = t.ri(-3, 3); need(a && b && c && d);
  const re = a * c + b * d, im = b * c - a * d, D = c * c + d * d; need(re && im && Math.abs(im) !== D);
  return {
    q: `$\\dfrac{${cx(a, b)}}{${cx(c, d)}}$ を $a+bi$（$a,\\ b$ は実数）の形で表せ。`,
    form: `$${F.fr(re, D)}${im < 0 ? "-" : "+"}${F.fr(Math.abs(im), D)}i$`,
    steps: [
      `分母と分子に、分母と共役な $${cx(c, -d)}$ を掛ける`,
      `分母：$(${cx(c, d)})(${cx(c, -d)})=${c * c}+${d * d}=${D}$。分子：$(${cx(a, b)})(${cx(c, -d)})=${cx(re, im)}$`,
      `$\\dfrac{${cx(re, im)}}{${D}}=${frT(re, D)}${im < 0 ? "-" : "+"}${frT(Math.abs(im), D)}i$`,
    ],
    point: `複素数の割り算は、分母と共役な複素数を分母・分子に掛けて分母を実数にする（分母の有理化と同じ考え方）。`,
  };
});

add("cplx-arg", "cplx", "絶対値と偏角", 1, (t, F) => {
  const P = polarPt(t), rad = P.deg * Math.PI / 180;
  return {
    q: `複素数 $z=${zT(P.x, P.y)}$ の絶対値と偏角 $\\theta\\ (0\\le\\theta<2\\pi)$ を求めよ。`,
    form: `$|z|=${F.rad(P.r[0], P.r[1])}$、$\\theta=${F.fr(P.deg, 180)}\\pi$`,
    steps: [
      `$|z|=\\sqrt{(\\text{実部})^2+(\\text{虚部})^2}=\\sqrt{${P.r2}}=${radT(...P.r)}$`,
      `$z=${radT(...P.r)}\\left(${trigT(Math.cos(rad))}+${trigT(Math.sin(rad)).startsWith("-") ? `\\left(${trigT(Math.sin(rad))}\\right)` : trigT(Math.sin(rad))}i\\right)$ と表せる`,
      `$\\cos\\theta=${trigT(Math.cos(rad))}$、$\\sin\\theta=${trigT(Math.sin(rad))}$ より $\\theta=${angRaw(P.deg)}$`,
    ],
    point: `偏角は「$|z|$ でくくって $\\cos\\theta+i\\sin\\theta$ の形」にして読む。複素数平面のどの象限にあるかを確かめる。`,
  };
});

const PB = [
  { tex: "1+i", c: 1, s: 2, deg: 45 }, { tex: "1-i", c: 1, s: 2, deg: -45 }, { tex: "-1+i", c: 1, s: 2, deg: 135 },
  { tex: "1+\\sqrt{3}i", c: 2, s: 1, deg: 60 }, { tex: "\\sqrt{3}+i", c: 2, s: 1, deg: 30 }, { tex: "\\sqrt{3}-i", c: 2, s: 1, deg: -30 }, { tex: "-1+\\sqrt{3}i", c: 2, s: 1, deg: 120 },
];
add("cplx-mulpolar", "cplx", "極形式で積・商を求める", 1, (t, F) => {
  const z1 = t.pick(PB), z2 = t.pick(PB), mul = t.ri(0, 1) === 1; need(z1 !== z2);
  const deg = ((mul ? z1.deg + z2.deg : z1.deg - z2.deg) % 360 + 360) % 360; need(deg !== 0 && deg !== 180);
  const rr = mul ? [z1.c * z2.c, z1.s * z2.s, 1] : [z1.c * z2.c, z1.s * z2.s, z2.c * z2.c * z2.s];
  const zz = mul ? `(${z1.tex})(${z2.tex})` : `\\dfrac{${z1.tex}}{${z2.tex}}`, r1 = radT(z1.c, z1.s), r2 = radT(z2.c, z2.s);
  return {
    q: `$z=${zz}$ の絶対値と偏角 $\\theta\\ (0\\le\\theta<2\\pi)$ を求めよ。`,
    form: `$|z|=${F.rad(...rr)}$、$\\theta=${F.fr(deg, 180)}\\pi$`,
    steps: [
      `$${z1.tex}$ は絶対値 $${r1}$、偏角 $${thT(z1.deg)}$。$${z2.tex}$ は絶対値 $${r2}$、偏角 $${thT(z2.deg)}$`,
      mul ? `積の絶対値は絶対値の積：$${r1}\\times ${r2}=${radT(...rr)}$。偏角は和：$${thT(z1.deg)}+\\left(${thT(z2.deg)}\\right)=${thT(z1.deg + z2.deg)}$`
        : `商の絶対値は絶対値の商：$${r1}\\div ${r2}=${radT(...rr)}$。偏角は差：$${thT(z1.deg)}-\\left(${thT(z2.deg)}\\right)=${thT(z1.deg - z2.deg)}$`,
      `$0\\le\\theta<2\\pi$ に直して $\\theta=${angRaw(deg)}$`,
    ],
    point: `極形式では、積は「絶対値を掛けて偏角を足す」、商は「絶対値を割って偏角を引く」。$a+bi$ のまま計算しなくてよい。`,
  };
});

const NROOT = [{ n: 2, phi: 90 }, { n: 3, phi: 90 }, { n: 3, phi: 180 }, { n: 4, phi: 180 }];
add("cplx-nroot", "cplx", "z^n＝w の解", 2, (t, F) => {
  const { n, phi } = t.pick(NROOT), m = t.ri(1, 3), al = phi / n, M = m ** n;
  const wT = phi === 90 ? `${M === 1 ? "" : M}i` : `-${M}`;
  const re = al === 45 ? F.rad(m, 2, 2) : al === 30 ? F.rad(m, 3, 2) : F.fr(m, 2);
  const im = al === 45 ? F.rad(m, 2, 2) : al === 30 ? F.fr(m, 2) : F.rad(m, 3, 2);
  const reT = al === 45 ? radT(m, 2, 2) : al === 30 ? radT(m, 3, 2) : frT(m, 2), imT = al === 45 ? radT(m, 2, 2) : al === 30 ? frT(m, 2) : radT(m, 3, 2);
  return {
    q: `方程式 $z^{${n}}=${wT}$ の解のうち、偏角 $\\theta\\ (0\\le\\theta<2\\pi)$ が最も小さいものを $a+bi$ の形で求めよ。また、解は全部で何個あるか。`,
    form: `$z=${re}+${im}i$、全部で $${F.n(n)}$ 個`,
    steps: [
      `$z=r(\\cos\\theta+i\\sin\\theta)$ とおく。$${wT}=${M}\\left(\\cos ${angRaw(phi)}+i\\sin ${angRaw(phi)}\\right)$`,
      `ド・モアブル：$r^{${n}}=${M}$、$${n}\\theta=${angRaw(phi)}+2k\\pi$ より $r=${m}$、$\\theta=\\dfrac{${angRaw(phi)}+2k\\pi}{${n}}$`,
      `$0\\le\\theta<2\\pi$ で $k=0,\\ 1,\\ \\ldots,\\ ${n - 1}$ の $${n}$ 個。最小は $\\theta=${angRaw(al)}$：$z=${reT}+${imT}i$`,
    ],
    point: `$z^n=w$ は極形式で考える。絶対値は $n$ 乗根、偏角は $\\dfrac{\\arg w+2k\\pi}{n}$ で、解はちょうど $n$ 個。`,
  };
});

add("cplx-bisector", "cplx", "2点から等距離の点", 2, (t, F) => {
  const a1 = t.ri(-3, 3), a2 = t.ri(-3, 3), b1 = t.ri(-3, 3), b2 = t.ri(-3, 3); need(a1 !== b1 && a2 !== b2);
  const K = (b1 * b1 + b2 * b2 - a1 * a1 - a2 * a2);
  const [mn, md] = red(-(b1 - a1), b2 - a2), [cn, cd] = red(K, 2 * (b2 - a2)); need(cn !== 0);
  return {
    q: `複素数平面上で、等式 $|z-(${cx(a1, a2)})|=|z-(${cx(b1, b2)})|$ を満たす点 $z$ 全体は直線になる。$z=x+yi$（$x,\\ y$ は実数）として、その直線の方程式を $y=mx+n$ の形で求めよ。`,
    form: `$y=${F.fr(mn, md)}x${cn < 0 ? "-" : "+"}${F.fr(Math.abs(cn), cd)}$`,
    steps: [
      `2点からの距離が等しい点の集まりは、2点を結ぶ線分の垂直二等分線`,
      `両辺を2乗：$(x${cfn(-a1, "")})^2+(y${cfn(-a2, "")})^2=(x${cfn(-b1, "")})^2+(y${cfn(-b2, "")})^2$`,
      `展開して整理：$${cf1(2 * (b1 - a1), "x")}${cfn(2 * (b2 - a2), "y")}=${K}$`,
      `$y=${frT(mn, md)}x${cn < 0 ? "-" : "+"}${frT(Math.abs(cn), cd)}$`,
    ],
    point: `$|z-\\alpha|=|z-\\beta|$ は「2点 $\\alpha,\\ \\beta$ から等距離」なので垂直二等分線。2乗して $x,\\ y$ の式にすると $x^2,\\ y^2$ が消える。`,
  };
});

const WS = [
  { w: [0, 1], deg: 90, r: [1, 1] }, { w: [0, -1], deg: 90, r: [1, 1] }, { w: [1, 1], deg: 45, r: [1, 2] },
  { w: [1, -1], deg: 45, r: [1, 2] }, { w: [0, 2], deg: 90, r: [2, 1] }, { w: [-1, 1], deg: 135, r: [1, 2] }, { w: [-1, -1], deg: 135, r: [1, 2] },
];
add("cplx-angle", "cplx", "3点が作る角と長さの比", 2, (t, F) => {
  const W = t.pick(WS), al = [t.ri(-3, 3), t.ri(-3, 3)], be = [t.ri(-3, 3), t.ri(-3, 3)];
  const dx = be[0] - al[0], dy = be[1] - al[1]; need(dx || dy);
  const g = [al[0] + dx * W.w[0] - dy * W.w[1], al[1] + dx * W.w[1] + dy * W.w[0]];
  return {
    q: `複素数平面上の3点 $\\mathrm{A}(${cx(...al)})$、$\\mathrm{B}(${cx(...be)})$、$\\mathrm{C}(${cx(...g)})$ について、$\\angle\\mathrm{BAC}$ と $\\dfrac{\\mathrm{AC}}{\\mathrm{AB}}$ を求めよ。`,
    form: `$\\angle\\mathrm{BAC}=${F.fr(W.deg, 180)}\\pi$、$\\dfrac{\\mathrm{AC}}{\\mathrm{AB}}=${F.rad(...W.r)}$`,
    steps: [
      `A、B、C を表す複素数を $\\alpha,\\ \\beta,\\ \\gamma$ とする。$\\beta-\\alpha=${cx(dx, dy)}$、$\\gamma-\\alpha=${cx(g[0] - al[0], g[1] - al[1])}$`,
      `$\\dfrac{\\gamma-\\alpha}{\\beta-\\alpha}=${cx(...W.w)}$（分母と共役な数を掛けて計算）`,
      `$${cx(...W.w)}$ の絶対値は $${radT(...W.r)}$、偏角は $\\pm${angRaw(W.deg)}$。よって $\\angle\\mathrm{BAC}=${angRaw(W.deg)}$、$\\dfrac{\\mathrm{AC}}{\\mathrm{AB}}=${radT(...W.r)}$`,
    ],
    point: `$\\dfrac{\\gamma-\\alpha}{\\beta-\\alpha}$ の絶対値は辺の比 $\\dfrac{\\mathrm{AC}}{\\mathrm{AB}}$、偏角は $\\angle\\mathrm{BAC}$（向きつき）を表す。`,
  };
});

const CPT = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]];
add("cplx-dist", "cplx", "円上の点と定点の距離", 1, (t, F) => {
  const [p, q, C] = t.pick(CPT), a = p * t.pick([1, -1]), b = q * t.pick([1, -1]), r = t.ri(1, 7); need(r !== C);
  return {
    q: `複素数 $z$ が $|z|=${r}$ を満たしながら動くとき、$|z-(${cx(a, b)})|$ の最大値と最小値を求めよ。`,
    form: `最大値 $${F.n(C + r)}$、最小値 $${F.n(Math.abs(C - r))}$`,
    steps: [
      `$z$ は原点中心・半径 $${r}$ の円の上を動く。$|z-(${cx(a, b)})|$ は点 $${cx(a, b)}$ との距離`,
      `点 $${cx(a, b)}$ と原点の距離は $\\sqrt{${a * a}+${b * b}}=${C}$`,
      `原点と点を結ぶ直線と円の交点で最大・最小：最大 $${C}+${r}=${C + r}$、最小 $|${C}-${r}|=${Math.abs(C - r)}$`,
    ],
    point: `$|z-\\alpha|$ は「点 $z$ と点 $\\alpha$ の距離」と読む。図形（円と点）にすると、最大・最小は中心を通る直線上でとる。`,
  };
});

const PRB = [
  { tex: "1+\\sqrt{3}i", z: [[1, 0], [0, 1]], deg: 60, r: 2 }, { tex: "\\sqrt{3}+i", z: [[0, 1], [1, 0]], deg: 30, r: 2 },
  { tex: "1+i", z: [[1, 0], [1, 0]], deg: 45, r: "\\sqrt{2}" }, { tex: "-1+\\sqrt{3}i", z: [[-1, 0], [0, 1]], deg: 120, r: 2 },
  { tex: "\\sqrt{3}-i", z: [[0, 1], [-1, 0]], deg: -30, r: 2 }, { tex: "-1+i", z: [[-1, 0], [1, 0]], deg: 135, r: "\\sqrt{2}" },
  { tex: "1-\\sqrt{3}i", z: [[1, 0], [0, -1]], deg: -60, r: 2 },
];
add("cplx-powreal", "cplx", "累乗が実数・純虚数になる条件", 3, (t, F) => {
  const B = t.pick(PRB), real = t.ri(0, 1) === 1;
  let n = 0; for (let k = 1; k <= 12; k++) { const d = ((B.deg * k) % 180 + 180) % 180; if (real ? d === 0 : d === 90) { n = k; break; } }
  need(n > 0);
  const [re, im] = cpow(B.z, n); need(re[1] === 0 && im[1] === 0);
  const v = real ? re[0] : im[0]; need(v !== 0 && (real ? im[0] === 0 : re[0] === 0));
  return {
    q: `$z=${B.tex}$ とする。$z^n$ が${real ? "実数" : "純虚数"}となる最小の正の整数 $n$ と、そのときの $z^n$ の値を求めよ。`,
    form: `$n=${F.n(n)}$、$z^n=${F.n(v)}${real ? "" : "i"}$`,
    steps: [
      `極形式：$z=${B.r}\\left\\{\\cos\\left(${thT(B.deg)}\\right)+i\\sin\\left(${thT(B.deg)}\\right)\\right\\}$`,
      `$z^n$ の偏角は $n\\times\\left(${thT(B.deg)}\\right)$。${real ? "実数 ⇔ 偏角が $\\pi$ の整数倍" : "純虚数 ⇔ 偏角が $\\dfrac{\\pi}{2}+(\\pi$ の整数倍$)$"}`,
      `これを満たす最小の正の整数は $n=${n}$（偏角 $${thT(B.deg * n)}$）。$z^{${n}}=${v}${real ? "" : "i"}$`,
    ],
    point: `累乗が実数・純虚数になる条件は偏角で考える。ド・モアブルの定理で $z^n$ の偏角は $n$ 倍になる。`,
  };
});

add("cplx-prodroots", "cplx", "1の n 乗根の積", 3, (t, F) => {
  const n = t.ri(3, 6), a = t.ri(2, 3), v = (a ** n - 1) / (a - 1);
  const ks = n - 1 <= 3 ? Array.from({ length: n - 1 }, (_, i) => i + 1) : [1, 2, null, n - 1];
  const w = (k) => (k === 1 ? "\\omega" : `\\omega^{${k}}`);
  const prod = ks.map(k => (k === null ? "\\cdots" : `(${a}-${w(k)})`)).join("");
  return {
    q: `$\\omega=\\cos\\dfrac{2\\pi}{${n}}+i\\sin\\dfrac{2\\pi}{${n}}$ とする。$${prod}$ の値を求めよ。`,
    form: `$${F.n(v)}$`,
    steps: [
      `$1,\\ \\omega,\\ \\omega^2,\\ \\ldots,\\ \\omega^{${n - 1}}$ は $z^{${n}}=1$ の ${n} 個の解。よって $z^{${n}}-1=(z-1)(z-\\omega)\\cdots(z-\\omega^{${n - 1}})$`,
      `$z^{${n}}-1=(z-1)(z^{${n - 1}}+\\cdots+z+1)$ と比べて、$(z-\\omega)\\cdots(z-\\omega^{${n - 1}})=z^{${n - 1}}+\\cdots+z+1$`,
      `$z=${a}$ を代入：$${a}^{${n - 1}}+\\cdots+${a}+1=\\dfrac{${a}^{${n}}-1}{${a}-1}=${v}$`,
    ],
    point: `1の $n$ 乗根は $z^n-1=0$ の解。因数分解の形 $z^n-1=\\prod(z-\\omega^k)$ に数を代入すると、積がまとめて求まる。`,
  };
});

/* ---------- ⓪①…から選ぶ問題・会話の問題（2026-12-02 追加） ---------- */
// 数列 r^n のふるまい
const RN = [[1, 2], [-1, 3], [1, 1], [-1, 1], [2, 1], [3, 2], [-2, 1], [-3, 2], [2, 3], [-3, 4]];
const rnKind = ([p, q]) => (Math.abs(p) < q ? 0 : p === q ? 1 : p > q ? 3 : 2);
const RN_CH = ["$0$ に収束する", "$1$ に収束する", "振動する（極限はない）", "正の無限大に発散する"];
add("lim-rn-choice", "lim", "r の n 乗の極限（選ぶ）", 1, (t, F) => {
  const a = t.pick(RN), b = t.pick(RN); need(rnKind(a) !== rnKind(b));
  const rT = ([p, q]) => frT(p, q), why = (r) => [`$|r|<1$ なので $0$ に収束`, `$r=1$ なので、いつも $1$`, `$r\\le -1$ なので、符号が入れかわりながら（$r=-1$ なら $\\pm 1$ をくり返し）振動`, `$r>1$ なので、正の無限大に発散`][rnKind(r)];
  return {
    q: `数列 $\\{r^n\\}$ の $n\\to\\infty$ のときの極限について、$r=${rT(a)}$ のときと $r=${rT(b)}$ のときに当てはまるものを、それぞれ選べ。`,
    choices: RN_CH,
    form: `$r=${rT(a)}$ のとき ${F.ch(rnKind(a), 4)}、$r=${rT(b)}$ のとき ${F.ch(rnKind(b), 4)}`,
    steps: [`$r=${rT(a)}$：${why(a)}`, `$r=${rT(b)}$：${why(b)}`],
    point: `$\\{r^n\\}$ は $|r|<1$ で $0$、$r=1$ で $1$、$r>1$ で正の無限大、$r\\le -1$ で振動。$r=-1$ も収束しないことに注意。`,
  };
});

// 増減と凹凸：f'(x) と f''(x) の符号から区間を選ぶ
const BEND = [
  { d1: ">", d2: "<", s: "増加して、グラフが上に凸", at: 0 },
  { d1: "<", d2: "<", s: "減少して、グラフが上に凸", at: 1 },
  { d1: "<", d2: ">", s: "減少して、グラフが下に凸", at: 2 },
  { d1: ">", d2: ">", s: "増加して、グラフが下に凸", at: 3 },
];
add("diff-bend-choice", "diff", "増減と凹凸の区間（選ぶ）", 2, (t, F) => {
  const al = t.ri(-3, 1), be = al + 2 * t.ri(1, 2), m = (al + be) / 2, c = t.pick(BEND), k = t.ri(-4, 4);
  const B = -3 * (al + be), C = 3 * al * be;   // f'(x)=3(x-α)(x-β)、f(x)=x^3+(B/2)x^2+Cx+k
  need(B % 2 === 0);
  const IV = [`x<${al}`, `${al}<x<${m}`, `${m}<x<${be}`, `x>${be}`];
  return {
    talk: [["太郎", `$f(x)=${poly([1, B / 2, C, k])}$ のグラフが「${c.s}」になるのはどこだろう。`], ["花子", "$f'(x)$ で増減、$f''(x)$ で凹凸がわかるから、2つの符号を両方見ればいいね。"]],
    q: `$f(x)=${poly([1, B / 2, C, k])}$ について、$f'(x)${c.d1}0$ かつ $f''(x)${c.d2}0$ となる $x$ の範囲を選べ。`,
    choices: IV.map(x => `$${x}$`),
    form: `${F.ch(c.at, 4)}`,
    steps: [
      `$f'(x)=${poly([3, B, C])}=3${xm(al)}${xm(be)}$。$f'(x)>0$ は $x<${al},\\ x>${be}$、$f'(x)<0$ は $${al}<x<${be}$`,
      `$f''(x)=${poly([6, B])}$。$f''(x)<0$ は $x<${m}$、$f''(x)>0$ は $x>${m}$（$x=${m}$ が変曲点）`,
      `両方を満たすのは $${IV[c.at]}$`,
    ],
    point: `$f'>0$ で増加、$f''<0$ で上に凸。3次関数では、極値の2点の真ん中が変曲点になる。符号を数直線に並べて重ねると速い。`,
  };
});

// x と π−x の対称性を使う定積分
const SYM = [
  { f: "\\sin x", I: [2, 1], st: "\\int_0^{\\pi}\\sin x\\,dx=2" },
  { f: "\\sin^3 x", I: [4, 3], st: "\\int_0^{\\pi}\\sin^3 x\\,dx=\\int_0^{\\pi}(1-\\cos^2 x)\\sin x\\,dx=\\dfrac{4}{3}" },
  { f: "\\sin x\\cos^2 x", I: [2, 3], st: "\\int_0^{\\pi}\\sin x\\cos^2 x\\,dx=\\left[-\\dfrac{\\cos^3 x}{3}\\right]_0^{\\pi}=\\dfrac{2}{3}" },
  { f: "\\sin^5 x", I: [16, 15], st: "\\int_0^{\\pi}\\sin^5 x\\,dx=\\int_0^{\\pi}(1-\\cos^2 x)^2\\sin x\\,dx=\\dfrac{16}{15}" },
];
add("int-sym-talk", "int", "x と π−x の対称性（会話）", 3, (t, F) => {
  const s = t.pick(SYM), [N, D] = s.I, ans = red(N, 2 * D);
  return {
    talk: [["太郎", `$\\displaystyle\\int_0^{\\pi}x${s.f}\\,dx$ は、$x$ があるから部分積分かな。`], ["花子", "$x$ を $\\pi-x$ におきかえてみたら？ $\\sin(\\pi-x)=\\sin x$ だから、同じ形が出てくるよ。"]],
    q: `$I=\\displaystyle\\int_0^{\\pi}x${s.f}\\,dx$ を求めよ。`,
    form: `$I=${F.fr(...ans)}\\pi$`,
    steps: [
      `$x=\\pi-u$ とおくと、$\\sin x=\\sin u$${s.f.includes("cos") ? "、$\\cos^2 x=\\cos^2 u$" : ""} なので、$I=\\displaystyle\\int_0^{\\pi}(\\pi-u)${s.f.replace(/x/g, "u")}\\,du$`,
      `もとの $I$ と足すと $2I=\\pi\\displaystyle\\int_0^{\\pi}${s.f}\\,dx$`,
      `$\\displaystyle ${s.st}$ より $I=\\dfrac{\\pi}{2}\\times ${frT(N, D)}=${frT(...ans) === "1" ? "" : frT(...ans)}\\pi$`,
    ],
    point: `$\\displaystyle\\int_0^{\\pi}xf(\\sin x)\\,dx=\\dfrac{\\pi}{2}\\int_0^{\\pi}f(\\sin x)\\,dx$。$x\\to\\pi-x$ のおきかえで、$x$ を消せる。`,
  };
});

// 点 P の存在範囲
const REGION = [
  { c: "s+t=1", at: 1, why: "$s+t=1$ なら P は直線 AB 上（$s,\\ t$ に制限がないので直線全体）" },
  { c: "s+t=1,\\ s\\ge 0,\\ t\\ge 0", at: 0, why: "$s+t=1$ で直線 AB 上、さらに $s,\\ t\\ge 0$ で A と B の間（線分 AB）" },
  { c: "s+t\\le 1,\\ s\\ge 0,\\ t\\ge 0", at: 2, why: "$s+t=k\\ (0\\le k\\le 1)$ ごとに AB に平行な線分を動くので、三角形 OAB の周と内部" },
  { c: "0\\le s\\le 1,\\ 0\\le t\\le 1", at: 3, why: "$s,\\ t$ がそれぞれ $0$ から $1$ まで動くので、OA・OB を2辺とする平行四辺形の周と内部" },
];
add("vec-region-choice", "vec", "点の存在範囲（選ぶ）", 1, (t, F) => {
  const [a, b] = t.shuffle(REGION);
  return {
    q: `三角形 OAB で、$\\overrightarrow{\\mathrm{OP}}=s\\overrightarrow{\\mathrm{OA}}+t\\overrightarrow{\\mathrm{OB}}$ とする。次の条件のとき、点 P の存在範囲をそれぞれ選べ。（1）$${a.c}$　（2）$${b.c}$`,
    choices: ["線分 AB", "直線 AB", "三角形 OAB の周と内部", "OA・OB を2辺とする平行四辺形の周と内部"],
    form: `（1）${F.ch(a.at, 4)}、（2）${F.ch(b.at, 4)}`,
    steps: [`（1）${a.why}`, `（2）${b.why}`],
    point: `$s+t=1$ が「直線 AB」の合図。$s,\\ t\\ge 0$ がつくと線分、$s+t\\le 1$ なら三角形、$s,\\ t$ が別々に動くなら平行四辺形。`,
  };
});

// 2次曲線の種類
add("curve-kind-choice", "curve", "2次曲線の種類（選ぶ）", 1, (t, F) => {
  const make = (k) => {
    const a = t.ri(1, 5), b = t.ri(1, 5), c = t.ri(1, 9) * t.pick([1, 4]);
    if (k === 0) { need(a !== b); return `${cf1(a, "x^2")}+${cf1(b, "y^2")}=${c}`; }
    if (k === 1) return t.ri(0, 1) ? `${cf1(a, "x^2")}-${cf1(b, "y^2")}=${c}` : `${cf1(b, "y^2")}-${cf1(a, "x^2")}=${c}`;
    if (k === 2) return t.ri(0, 1) ? `y^2=${cf1(a * t.pick([1, -1]), "x")}` : `x^2=${cf1(b * t.pick([1, -1]), "y")}`;
    return `${cf1(a, "x^2")}+${cf1(a, "y^2")}=${c}`;
  };
  const [k1, k2] = t.shuffle([0, 1, 2, 3]), e1 = make(k1), e2 = make(k2);
  const why = ["$x^2,\\ y^2$ の係数がどちらも正で、ちがう値なので楕円", "$x^2$ と $y^2$ の係数の符号が反対なので双曲線", "片方の文字だけが2乗なので放物線", "$x^2,\\ y^2$ の係数が等しく正なので円"];
  return {
    q: `次の方程式が表す曲線を、それぞれ選べ。（1）$${e1}$　（2）$${e2}$`,
    choices: ["楕円", "双曲線", "放物線", "円"],
    form: `（1）${F.ch(k1, 4)}、（2）${F.ch(k2, 4)}`,
    steps: [`（1）${why[k1]}`, `（2）${why[k2]}`],
    point: `2乗の項を見る：$x^2,\\ y^2$ の係数が同符号なら楕円（等しければ円）、異符号なら双曲線、片方だけなら放物線。`,
  };
});

// 三角形 OAB の形（w=αz）
const SHAPE = [
  { a: "\\dfrac{1+\\sqrt{3}i}{2}", at: 0, ang: 3, r: "1", th: "\\dfrac{\\pi}{3}" },
  { a: "\\dfrac{1-\\sqrt{3}i}{2}", at: 0, ang: 3, r: "1", th: "-\\dfrac{\\pi}{3}" },
  { a: "i", at: 1, ang: 2, r: "1", th: "\\dfrac{\\pi}{2}" },
  { a: "-i", at: 1, ang: 2, r: "1", th: "-\\dfrac{\\pi}{2}" },
  { a: "2i", at: 2, ang: 2, r: "2", th: "\\dfrac{\\pi}{2}" },
  { a: "-3i", at: 2, ang: 2, r: "3", th: "-\\dfrac{\\pi}{2}" },
  { a: "1+\\sqrt{3}i", at: 3, ang: 3, r: "2", th: "\\dfrac{\\pi}{3}" },
  { a: "\\dfrac{3-3\\sqrt{3}i}{2}", at: 3, ang: 3, r: "3", th: "-\\dfrac{\\pi}{3}" },
];
add("cplx-shape-talk", "cplx", "三角形の形（会話）", 2, (t, F) => {
  const s = t.pick(SHAPE), z = [t.ri(-4, 4), t.ri(-4, 4)]; need(z[0] || z[1]);
  const zT = (() => { const [a, b] = z; let r = a ? `${a}` : ""; if (b) r += (b < 0 ? "-" : a ? "+" : "") + (Math.abs(b) === 1 ? "" : Math.abs(b)) + "i"; return r; })();
  const shapeWhy = ["長さの比が $1$ で角が $\\dfrac{\\pi}{3}$ なので、正三角形", "長さの比が $1$ で角が $\\dfrac{\\pi}{2}$ なので、OA＝OB の直角二等辺三角形", `角 O が直角で、OB は OA の $${s.r}$ 倍なので、二等辺でない直角三角形`, `角 O が $\\dfrac{\\pi}{3}$ で、OB は OA の $${s.r}$ 倍なので、二等辺でない三角形（OB：OA＝$${s.r}:1$）`];
  return {
    talk: [["花子", `$\\mathrm{A}(z)$、$\\mathrm{B}(w)$ で $w=\\left(${s.a}\\right)z$ のとき、三角形 OAB はどんな形かな。`], ["太郎", "$\\dfrac{w}{z}$ を極形式にすれば、長さの比と角がわかるね。"]],
    q: `$z=${zT}$、$w=\\left(${s.a}\\right)z$ とし、複素数平面上の3点 $\\mathrm{O}(0)$、$\\mathrm{A}(z)$、$\\mathrm{B}(w)$ を考える。$\\angle\\mathrm{AOB}$ の大きさと、三角形 OAB の形を答えよ。`,
    choices: ["正三角形", "直角二等辺三角形", "直角三角形（二等辺でない）", "$\\angle\\mathrm{O}=\\dfrac{\\pi}{3}$ の三角形（二等辺でない）"],
    form: `$\\angle\\mathrm{AOB}=\\dfrac{\\pi}{${F.n(s.ang)}}$、形 ${F.ch(s.at, 4)}`,
    steps: [
      `$\\dfrac{w}{z}=${s.a}$ を極形式にすると、絶対値 $${s.r}$、偏角 $${s.th}$`,
      `$\\dfrac{\\mathrm{OB}}{\\mathrm{OA}}=\\left|\\dfrac{w}{z}\\right|=${s.r}$、$\\angle\\mathrm{AOB}=\\dfrac{\\pi}{${s.ang}}$（向きを考えない角の大きさ）。$z$ の値は形に関係しない`,
      shapeWhy[s.at],
    ],
    point: `$\\dfrac{w}{z}=r(\\cos\\theta+i\\sin\\theta)$ なら、OB は OA を $\\theta$ 回転して $r$ 倍したもの。比 $r$ と角 $\\theta$ で三角形の形が決まる。`,
  };
});

export const COURSE = makeCourse({ key: "math-3c", name: "数学ⅢC", short: "数学ⅢC", fields: FIELDS, levels: LEVELS, types: T });
