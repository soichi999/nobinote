// 毎日の数学ⅡB：共通テスト形式（ア・イ…の枠にマーク）の短い問題。問題文・解説はすべてこのアプリ用に自作。
// 数値は seed（種）から決まるので、まちがえた問は別の数値で出せる。作りは math_kit.js を参照。
import { collector, makeCourse, need, gcd, red, comb, poly, cf1, cfn, xm, sgn, par, frT, frS, radT, sgnBox } from "./math_kit.js";

const FIELDS = {
  eq: "式と証明・複素数", geo: "図形と方程式", trig: "三角関数", exp: "指数・対数",
  calc: "微分・積分", seq: "数列", stat: "統計的な推測",
};
const LEVELS = {
  1: { name: "基本", note: "教科書の公式をそのまま使う問題" },
  2: { name: "標準", note: "共通テストの小問レベル" },
  3: { name: "発展", note: "共通テストの大問の後半・場合分けや組み合わせ" },
};
const { T, add } = collector();

// 複素数 a+bi の TeX
const cx = (a, b) => { let s = a ? `${a}` : ""; if (b) s += (b < 0 ? "-" : a ? "+" : "") + (Math.abs(b) === 1 ? "" : Math.abs(b)) + "i"; return s || "0"; };
// 係数つきの項「＋3・(…)」
const tm = (c, s) => (c ? `${c < 0 ? "-" : "+"}${Math.abs(c)}\\cdot ${s}` : "");
// 分数係数の多項式：[[分子, 分母, 文字], …]
const polyFr = (terms) => {
  let s = "";
  for (const [p, q, w] of terms) {
    if (!p) continue;
    const a = Math.abs(p), f = (a === q && w) ? "" : frT(a, q);
    s += (p < 0 ? "-" : s ? "+" : "") + f + w;
  }
  return s || "0";
};
// 標準正規分布 P(0≦Z≦z)
const PHI = { 0: 0, 0.5: 0.1915, 1: 0.3413, 1.5: 0.4332, 2: 0.4772 };
const PHI_TEXT = "$P(0\\le Z\\le 0.5)=0.1915$、$P(0\\le Z\\le 1)=0.3413$、$P(0\\le Z\\le 1.5)=0.4332$、$P(0\\le Z\\le 2)=0.4772$";
const d4 = (F, v) => `0.${[...v.toFixed(4).slice(2)].map(c => F.box(c)).join("")}`;

/* ---------- 式と証明・複素数 ---------- */
add("eq-binom", "eq", "二項定理の係数", 1, (t, F) => {
  const n = t.ri(4, 6), a = t.ri(1, 3), b = t.pick([-3, -2, -1, 1, 2, 3]), k = t.ri(1, n - 1);
  need(!(a === 1 && Math.abs(b) === 1));
  const C = comb(n, k), v = C * a ** k * b ** (n - k); need(Math.abs(v) <= 3000);
  return {
    q: `$(${poly([a, b])})^{${n}}$ を展開したときの $x^{${k}}$ の係数を求めよ。`,
    form: `$${F.n(v)}$`,
    steps: [
      `展開式の一般項は $\\nCr{${n}}{r}(${cf1(a, "x")})^{r}\\cdot ${par(b)}^{${n}-r}$`,
      `$x^{${k}}$ の項は $r=${k}$ のとき：$\\nCr{${n}}{${k}}\\cdot ${a}^{${k}}\\cdot ${par(b)}^{${n - k}}\\,x^{${k}}$`,
      `係数は $${C}\\times ${a ** k}\\times ${par(b ** (n - k))}=${v}$`,
    ],
    point: `$(a+b)^n$ の一般項は $\\nCr{n}{r}a^{r}b^{n-r}$。負の数の累乗の符号に注意（偶数乗は正、奇数乗は負）。`,
  };
});

add("eq-complex", "eq", "複素数の計算", 1, (t, F) => {
  const a = t.ri(-5, 5), b = t.ri(-5, 5), c = t.ri(-5, 5), d = t.ri(-5, 5); need(a && b && c && d);
  const re = a * c - b * d, im = a * d + b * c; need(re && im);
  return {
    q: `$(${cx(a, b)})(${cx(c, d)})$ を計算し、$a+bi$（$a,\\ b$ は実数）の形で表せ。`,
    form: `$${F.n(re)}${im < 0 ? "-" : "+"}${F.n(Math.abs(im))}i$`,
    steps: [
      `文字式と同じように展開する：$${a * c}${cfn(a * d, "i")}${cfn(b * c, "i")}${cfn(b * d, "i^2")}$`,
      `$i^2=-1$ を使って実部と虚部をまとめる：$${a * c}${sgn(-b * d)}${cfn(im, "i")}=${cx(re, im)}$`,
    ],
    point: `$i^2=-1$ 以外はふつうの文字式の計算と同じ。最後に「実部＋虚部 $i$」の形にそろえる。`,
  };
});

add("eq-remainder", "eq", "剰余の定理", 1, (t, F) => {
  const a = t.ri(-5, 5), b = t.ri(-5, 5), c = t.ri(-5, 5), k = t.pick([-3, -2, -1, 1, 2, 3]);
  const R = k ** 3 + a * k * k + b * k + c; need(R !== 0 && b !== 0);
  return {
    q: `整式 $P(x)=${poly([1, a, b, c])}$ を $${poly([1, -k])}$ で割った余りを求めよ。`,
    form: `$${F.n(R)}$`,
    steps: [
      `剰余の定理：$P(x)$ を $${poly([1, -k])}$ で割った余りは $P(${k})$`,
      `$P(${k})=${par(k)}^3${tm(a, `${par(k)}^2`)}${tm(b, par(k))}${cfn(c, "")}=${R}$`,
    ],
    point: `$x-k$ で割った余りは $P(k)$。実際に割り算しなくても、代入するだけで余りがわかる。`,
  };
});

add("eq-vieta", "eq", "解と係数の関係", 2, (t, F) => {
  const s = t.ri(-6, 6), p = t.ri(-6, 6); need(s && p);
  const v = s * s - 2 * p; need(v !== 0);
  return {
    q: `2次方程式 $${poly([1, -s, p])}=0$ の2つの解を $\\alpha,\\ \\beta$ とする。$\\alpha^2+\\beta^2$ と $\\dfrac{\\beta}{\\alpha}+\\dfrac{\\alpha}{\\beta}$ の値を求めよ。`,
    form: `$\\alpha^2+\\beta^2=${F.n(v)}$、$\\dfrac{\\beta}{\\alpha}+\\dfrac{\\alpha}{\\beta}=${F.fr(v, p)}$`,
    steps: [
      `解と係数の関係：$\\alpha+\\beta=${s}$、$\\alpha\\beta=${p}$`,
      `$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${par(s)}^2-2\\cdot ${par(p)}=${v}$`,
      `$\\dfrac{\\beta}{\\alpha}+\\dfrac{\\alpha}{\\beta}=\\dfrac{\\alpha^2+\\beta^2}{\\alpha\\beta}=\\dfrac{${v}}{${p}}${frT(v, p) === `\\dfrac{${v}}{${p}}` ? "" : `=${frT(v, p)}`}$`,
    ],
    point: `$ax^2+bx+c=0$ の2解は $\\alpha+\\beta=-\\dfrac{b}{a}$、$\\alpha\\beta=\\dfrac{c}{a}$。対称式は和と積だけで計算できる。`,
  };
});

add("eq-cubic", "eq", "3次方程式（因数定理）", 2, (t, F) => {
  const r = t.pick([-3, -2, -1, 1, 2, 3]), p = t.ri(-2, 2), q = t.pick([2, 3, 4, 5, 6, 7, 9]);
  const s = p * p + q, A = -2 * p - r, B = s + 2 * p * r, C = -r * s;
  need(Math.abs(C) <= 40);
  const ims = radT(1, q);
  return {
    q: `3次方程式 $${poly([1, A, B, C])}=0$ を解け。`,
    form: `実数解 $x=${F.n(r)}$、虚数解 $x=${p ? F.n(p) : ""}\\pm ${F.rad(1, q)}i$`,
    steps: [
      `$P(x)=${poly([1, A, B, C])}$ とおく。定数項 $${C}$ の約数を代入すると $P(${r})=0$`,
      `因数定理より $${poly([1, -r])}$ で割り切れる。割り算して $P(x)=(${poly([1, -r])})(${poly([1, -2 * p, s])})$`,
      `$${poly([1, -2 * p, s])}=0$ を解くと $x=${p ? p : ""}\\pm\\sqrt{${p * p}-${s}}=${p ? p : ""}\\pm\\sqrt{-${q}}=${p ? p : ""}\\pm ${ims}i$`,
    ],
    point: `3次方程式は、まず解を1つ見つけて（定数項の約数を代入）、因数定理で「1次式×2次式」に分ける。`,
  };
});

add("eq-rem2", "eq", "2次式で割った余り", 2, (t, F) => {
  const u = t.ri(-3, 4), v = t.ri(-3, 4), A = t.ri(-4, 4), B = t.ri(-6, 6);
  need(u && v && u !== v && A && B);
  const r1 = A * u + B, r2 = A * v + B;
  return {
    q: `整式 $P(x)$ を $${poly([1, -u])}$ で割ると余りが $${r1}$、$${poly([1, -v])}$ で割ると余りが $${r2}$ である。$P(x)$ を $${poly([1, -(u + v), u * v])}$ で割った余りを求めよ。`,
    form: `$${F.n(A)}x${sgnBox(F, B)}$`,
    steps: [
      `2次式で割った余りは1次以下なので $P(x)=(${poly([1, -u])})(${poly([1, -v])})Q(x)+ax+b$ とおける。`,
      `剰余の定理：$P(${u})=${r1}$ より $${cf1(u, "a")}+b=${r1}$、$P(${v})=${r2}$ より $${cf1(v, "a")}+b=${r2}$`,
      `引き算して $${u - v}a=${r1 - r2}$、$a=${A}$。代入して $b=${B}$`,
      `余りは $${poly([A, B])}$`,
    ],
    point: `割る式が2次なら余りは $ax+b$ とおく。割る式が0になる $x$ を代入すると、商 $Q(x)$ の部分が消える。`,
  };
});

/* ---------- 図形と方程式 ---------- */
const NORMS = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]];
add("geo-dist", "geo", "点と直線の距離", 1, (t, F) => {
  let [a, b, L] = t.pick(NORMS); a *= t.pick([1, -1]); b *= t.pick([1, -1]);
  const c = t.ri(-10, 10), x0 = t.ri(-4, 4), y0 = t.ri(-4, 4);
  const num = Math.abs(a * x0 + b * y0 + c); need(num !== 0 && c !== 0);
  return {
    q: `点 $(${x0},\\ ${y0})$ と直線 $${cf1(a, "x")}${cfn(b, "y")}${cfn(c, "")}=0$ の距離を求めよ。`,
    form: `$${F.fr(num, L)}$`,
    steps: [
      `点 $(x_0,\\ y_0)$ と直線 $ax+by+c=0$ の距離は $\\dfrac{|ax_0+by_0+c|}{\\sqrt{a^2+b^2}}$`,
      `分子：$|${a}\\cdot ${par(x0)}${tm(b, par(y0))}${cfn(c, "")}|=${num}$、分母：$\\sqrt{${a * a}+${b * b}}=${L}$`,
      `距離は $\\dfrac{${num}}{${L}}${frT(num, L) === `\\dfrac{${num}}{${L}}` ? "" : `=${frT(num, L)}`}$`,
    ],
    point: `点と直線の距離の公式は、直線を「$ax+by+c=0$」の形にしてから使う。分子の絶対値を忘れない。`,
  };
});

add("geo-circle", "geo", "円の中心と半径", 1, (t, F) => {
  const p = t.ri(-4, 4), q = t.ri(-4, 4), r = t.ri(1, 6); need(p || q);
  const c = p * p + q * q - r * r; need(c !== 0);
  return {
    q: `円 $x^2+y^2${cfn(-2 * p, "x")}${cfn(-2 * q, "y")}${cfn(c, "")}=0$ の中心の座標と半径を求めよ。`,
    form: `中心 $(${F.n(p)},\\ ${F.n(q)})$、半径 $${F.n(r)}$`,
    steps: [
      `$x$ と $y$ をそれぞれ平方完成する。`,
      `$${xm(p)}^2-${p * p}+${xm(q, "y")}^2-${q * q}${cfn(c, "")}=0$`,
      `$${xm(p)}^2+${xm(q, "y")}^2=${r * r}$ なので、中心 $(${p},\\ ${q})$、半径 $${r}$`,
    ],
    point: `$(x-a)^2+(y-b)^2=r^2$ の形にすると、中心 $(a,\\ b)$、半径 $r$ が読める。符号の向きに注意。`,
  };
});

add("geo-chord", "geo", "円と直線（弦の長さ）", 2, (t, F) => {
  let [a, b, L] = t.pick(NORMS); a *= t.pick([1, -1]); b *= t.pick([1, -1]);
  const r = t.ri(2, 7), k = t.ri(1, r - 1), c = k * L * t.pick([1, -1]);
  return {
    q: `円 $x^2+y^2=${r * r}$ と直線 $${cf1(a, "x")}${cfn(b, "y")}${cfn(c, "")}=0$ について、円の中心と直線の距離 $d$ と、直線が円から切り取る弦の長さを求めよ。`,
    form: `$d=${F.n(k)}$、弦の長さ $${F.rad(2, r * r - k * k)}$`,
    steps: [
      `中心 $(0,\\ 0)$ と直線の距離：$d=\\dfrac{|${c}|}{\\sqrt{${a * a}+${b * b}}}=\\dfrac{${Math.abs(c)}}{${L}}=${k}$`,
      `中心から弦に下ろした垂線は弦を2等分する。三平方の定理で、弦の半分は $\\sqrt{${r}^2-${k}^2}=\\sqrt{${r * r - k * k}}$`,
      `弦の長さは $2\\sqrt{${r * r - k * k}}${radT(2, r * r - k * k) === `2\\sqrt{${r * r - k * k}}` ? "" : `=${radT(2, r * r - k * k)}`}$`,
    ],
    point: `弦の長さは「半径・距離 $d$・弦の半分」の直角三角形で求める。交点の座標を出すより速い。`,
  };
});

add("geo-apollo", "geo", "アポロニウスの円", 3, (t, F) => {
  const m = t.pick([2, 3]), b = t.ri(1, 6), M = m * m - 1;
  return {
    q: `2点 $\\mathrm{A}(0,\\ 0)$、$\\mathrm{B}(${b},\\ 0)$ に対して、$\\mathrm{AP}:\\mathrm{BP}=${m}:1$ を満たす点 $\\mathrm{P}$ の軌跡は円になる。その中心の座標と半径を求めよ。`,
    form: `中心 $(${F.fr(m * m * b, M)},\\ 0)$、半径 $${F.fr(m * b, M)}$`,
    steps: [
      `$\\mathrm{P}(x,\\ y)$ とする。$\\mathrm{AP}=${m}\\mathrm{BP}$ の両辺を2乗：$x^2+y^2=${m * m}\\{(x-${b})^2+y^2\\}$`,
      `整理：$${M}x^2+${M}y^2-${2 * m * m * b}x+${m * m * b * b}=0$`,
      `$${M}$ で割って平方完成：$\\left(x-${frT(m * m * b, M)}\\right)^2+y^2=\\left(${frT(m * b, M)}\\right)^2$`,
    ],
    point: `2点からの距離の比が一定（$1:1$ 以外）の点の軌跡は円（アポロニウスの円）。比の式は2乗してから整理する。`,
  };
});

const TAN_PAIRS = [[5, 3], [5, 4], [13, 5], [13, 12], [10, 6], [10, 8], [15, 9], [15, 12], [17, 8], [17, 15]];
add("geo-tangent", "geo", "円外の点から引いた接線", 3, (t, F) => {
  const [a, r] = t.pick(TAN_PAIRS), h = Math.round(Math.sqrt(a * a - r * r));
  return {
    q: `点 $(${a},\\ 0)$ から円 $x^2+y^2=${r * r}$ に引いた2本の接線のうち、接点の $y$ 座標が正である方について、接点の座標と接線の傾きを求めよ。`,
    form: `接点 $(${F.fr(r * r, a)},\\ ${F.fr(r * h, a)})$、傾き $${F.fr(-r, h)}$`,
    steps: [
      `接点を $(x_1,\\ y_1)$ とすると、接線は $x_1x+y_1y=${r * r}$`,
      `これが $(${a},\\ 0)$ を通るので $${a}x_1=${r * r}$、$x_1=${frT(r * r, a)}$`,
      `$x_1^2+y_1^2=${r * r}$ と $y_1>0$ より $y_1=${frT(r * h, a)}$`,
      `接線 $x_1x+y_1y=${r * r}$ の傾きは $-\\dfrac{x_1}{y_1}=${frT(-r, h)}$`,
    ],
    point: `円 $x^2+y^2=r^2$ 上の点 $(x_1,\\ y_1)$ での接線は $x_1x+y_1y=r^2$。接点を文字でおいて条件を立てる。`,
  };
});

/* ---------- 三角関数 ---------- */
const TRI = [[3, 4, 5], [5, 12, 13], [8, 15, 17]];
add("trig-add", "trig", "加法定理", 1, (t, F) => {
  const [p1, q1, c1] = t.pick(TRI), [p2, q2, c2] = t.pick(TRI);
  const [s1, o1] = t.pick([[p1, q1], [q1, p1]]), [s2, o2] = t.pick([[p2, q2], [q2, p2]]);
  const kind = t.ri(0, 3);
  const N = [s1 * o2 + o1 * s2, s1 * o2 - o1 * s2, o1 * o2 - s1 * s2, o1 * o2 + s1 * s2][kind]; need(N !== 0);
  const ex = ["\\sin(\\alpha+\\beta)", "\\sin(\\alpha-\\beta)", "\\cos(\\alpha+\\beta)", "\\cos(\\alpha-\\beta)"][kind];
  const fm = ["\\sin\\alpha\\cos\\beta+\\cos\\alpha\\sin\\beta", "\\sin\\alpha\\cos\\beta-\\cos\\alpha\\sin\\beta", "\\cos\\alpha\\cos\\beta-\\sin\\alpha\\sin\\beta", "\\cos\\alpha\\cos\\beta+\\sin\\alpha\\sin\\beta"][kind];
  const D = c1 * c2;
  const calc = [[s1, o2, "+", o1, s2], [s1, o2, "-", o1, s2], [o1, o2, "-", s1, s2], [o1, o2, "+", s1, s2]][kind];
  return {
    q: `$0<\\alpha<\\dfrac{\\pi}{2}$、$0<\\beta<\\dfrac{\\pi}{2}$ で、$\\sin\\alpha=\\dfrac{${s1}}{${c1}}$、$\\cos\\beta=\\dfrac{${o2}}{${c2}}$ のとき、$${ex}$ の値を求めよ。`,
    form: `$${F.fr(N, D)}$`,
    steps: [
      `$\\alpha,\\ \\beta$ は鋭角なので $\\cos\\alpha=\\sqrt{1-\\sin^2\\alpha}=\\dfrac{${o1}}{${c1}}$、$\\sin\\beta=\\sqrt{1-\\cos^2\\beta}=\\dfrac{${s2}}{${c2}}$`,
      `加法定理：$${ex}=${fm}$`,
      `$=\\dfrac{${calc[0]}}{${c1}}\\cdot\\dfrac{${calc[1]}}{${c2}}${calc[2]}\\dfrac{${calc[3]}}{${c1}}\\cdot\\dfrac{${calc[4]}}{${c2}}=\\dfrac{${N}}{${D}}${frT(N, D) === `\\dfrac{${N}}{${D}}` ? "" : `=${frT(N, D)}`}$`,
    ],
    point: `加法定理は sin が「sin cos ＋ cos sin」、cos が「cos cos − sin sin」。足りない値は $\\sin^2+\\cos^2=1$ と角の範囲（符号）から出す。`,
  };
});

add("trig-double", "trig", "sin＋cos の値から", 1, (t, F) => {
  const q = t.ri(2, 5), p = t.ri(-q, q + 1);
  need(p !== 0 && Math.abs(p) !== q && p * p < 2 * q * q && Math.abs(p) % q !== 0 && (p % 2 !== 0 || q % 2 !== 0));
  const g = (a, b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); }; need(g(p, q) === 1);
  return {
    q: `$\\sin\\theta+\\cos\\theta=${frT(p, q)}$ のとき、$\\sin\\theta\\cos\\theta$ と $\\sin^3\\theta+\\cos^3\\theta$ の値を求めよ。`,
    form: `$\\sin\\theta\\cos\\theta=${F.fr(p * p - q * q, 2 * q * q)}$、$\\sin^3\\theta+\\cos^3\\theta=${F.fr(p * (3 * q * q - p * p), 2 * q ** 3)}$`,
    steps: [
      `両辺を2乗：$1+2\\sin\\theta\\cos\\theta=${frT(p * p, q * q)}$ より $\\sin\\theta\\cos\\theta=${frT(p * p - q * q, 2 * q * q)}$`,
      `$\\sin^3\\theta+\\cos^3\\theta=(\\sin\\theta+\\cos\\theta)(1-\\sin\\theta\\cos\\theta)$`,
      `$=${frT(p, q)}\\times\\left(1${frS(-(p * p - q * q), 2 * q * q)}\\right)=${frT(p * (3 * q * q - p * p), 2 * q ** 3)}$`,
    ],
    point: `$\\sin\\theta+\\cos\\theta$ を2乗すると $\\sin^2\\theta+\\cos^2\\theta=1$ が使えて、$\\sin\\theta\\cos\\theta$ が出る。3乗の和は因数分解の公式で。`,
  };
});

// 合成の4パターン：[sin の係数が√3か, cos の符号, ずれ, 最大のθ, 最小値が√3k か, 最小のθ]
const COMP = [
  { s3: true, cs: 1, sh: "+\\dfrac{\\pi}{6}", rng: "\\dfrac{\\pi}{6}\\le\\theta+\\dfrac{\\pi}{6}\\le\\dfrac{7}{6}\\pi", mx: [1, 3], mn3: false, mnAt: "\\theta=\\pi" },
  { s3: false, cs: 1, sh: "+\\dfrac{\\pi}{3}", rng: "\\dfrac{\\pi}{3}\\le\\theta+\\dfrac{\\pi}{3}\\le\\dfrac{4}{3}\\pi", mx: [1, 6], mn3: true, mnAt: "\\theta=\\pi" },
  { s3: false, cs: -1, sh: "-\\dfrac{\\pi}{3}", rng: "-\\dfrac{\\pi}{3}\\le\\theta-\\dfrac{\\pi}{3}\\le\\dfrac{2}{3}\\pi", mx: [5, 6], mn3: true, mnAt: "\\theta=0" },
  { s3: true, cs: -1, sh: "-\\dfrac{\\pi}{6}", rng: "-\\dfrac{\\pi}{6}\\le\\theta-\\dfrac{\\pi}{6}\\le\\dfrac{5}{6}\\pi", mx: [2, 3], mn3: false, mnAt: "\\theta=0" },
];
add("trig-compose", "trig", "三角関数の合成", 2, (t, F) => {
  const c = t.pick(COMP), k = t.ri(1, 3);
  const r3 = k === 1 ? "\\sqrt{3}" : `${k}\\sqrt{3}`, kk = k === 1 ? "" : `${k}`;
  const expr = c.s3 ? `${r3}\\sin\\theta${c.cs > 0 ? "+" : "-"}${kk}\\cos\\theta` : `${kk}\\sin\\theta${c.cs > 0 ? "+" : "-"}${r3}\\cos\\theta`;
  const mnT = c.mn3 ? `-${r3}` : `-${k}`;
  return {
    q: `関数 $y=${expr}\\ (0\\le\\theta\\le\\pi)$ の最大値と最小値を求めよ。また、最大となる $\\theta$ を求めよ。`,
    form: `最大値 $${F.n(2 * k)}$（$\\theta=${F.fr(c.mx[0], c.mx[1])}\\pi$）、最小値 $${c.mn3 ? F.rad(-k, 3) : F.n(-k)}$`,
    steps: [
      `合成：係数の組の長さは $\\sqrt{(${c.s3 ? r3 : k})^2+(${c.s3 ? k : r3})^2}=${2 * k}$。$y=${2 * k}\\sin\\left(\\theta${c.sh}\\right)$`,
      `$0\\le\\theta\\le\\pi$ より $${c.rng}$`,
      `sin が $1$ になるとき最大：$y=${2 * k}$、このとき $\\theta=${frT(c.mx[0], c.mx[1])}\\pi$`,
      `範囲の端で sin が最も小さくなるのは ${"$" + c.mnAt + "$"} のとき：$y=${mnT}$`,
    ],
    point: `$a\\sin\\theta+b\\cos\\theta=\\sqrt{a^2+b^2}\\sin(\\theta+\\alpha)$。合成したら「角の範囲」を書き出し、単位円で最大・最小を読む。`,
  };
});

add("trig-quad", "trig", "2次関数になる三角関数", 3, (t, F) => {
  const a = t.pick([-3, -2, -1, 1, 2, 3]);
  const mx = [8 + a * a, 8], mn = -1 - Math.abs(a);
  return {
    q: `関数 $y=\\cos 2\\theta${a > 0 ? "+" : "-"}${Math.abs(a) === 1 ? "" : Math.abs(a)}\\sin\\theta\\ (0\\le\\theta<2\\pi)$ の最大値と最小値を求めよ。`,
    form: `最大値 $${F.fr(mx[0], mx[1])}$、最小値 $${F.n(mn)}$`,
    steps: [
      `$\\cos 2\\theta=1-2\\sin^2\\theta$。$s=\\sin\\theta$ とおくと $-1\\le s\\le 1$`,
      `$y=-2s^2${cfn(a, "s")}+1=-2\\left(s${frS(-a, 4)}\\right)^2+${frT(mx[0], mx[1])}$`,
      `軸 $s=${frT(a, 4)}$ は範囲内なので、最大値は $${frT(mx[0], mx[1])}$`,
      `最小は軸から遠い端 $s=${a > 0 ? -1 : 1}$：$y=-2${cfn(a > 0 ? -a : a, "")}+1=${mn}$`,
    ],
    point: `2倍角で sin だけの式にして $s=\\sin\\theta$ とおくと、$-1\\le s\\le 1$ での2次関数の最大・最小になる。範囲を忘れない。`,
  };
});

/* ---------- 指数・対数 ---------- */
add("exp-log", "exp", "対数の計算", 1, (t, F) => {
  const p = t.pick([2, 3, 5]), m = t.pick([3, 5, 7, 11].filter(x => x % p)), n = t.pick([3, 5, 7, 11].filter(x => x % p && x !== m));
  const i = t.ri(0, 3), j = t.ri(0, 3), l = t.ri(0, 3), k = i + j - l;
  const A = m * p ** i, B = n * p ** j, C = m * n * p ** l;
  need(k !== 0 && A <= 999 && B <= 999 && C <= 999);
  const val = k > 0 ? `${p ** k}` : `\\dfrac{1}{${p ** -k}}`;
  return {
    q: `$\\log_{${p}}${A}+\\log_{${p}}${B}-\\log_{${p}}${C}$ を計算せよ。`,
    form: `$${F.n(k)}$`,
    steps: [
      `足し算は真数の掛け算、引き算は割り算にまとめる：$\\log_{${p}}\\dfrac{${A}\\times ${B}}{${C}}$`,
      `$\\dfrac{${A * B}}{${C}}=${val}=${p}^{${k}}$ なので、値は $${k}$`,
    ],
    point: `$\\log_a M+\\log_a N=\\log_a MN$、$\\log_a M-\\log_a N=\\log_a\\dfrac{M}{N}$。まとめてから $a^k$ の形を探す。`,
  };
});

add("exp-eq", "exp", "指数方程式（おきかえ）", 2, (t, F) => {
  const p = t.pick([2, 3]), i = t.ri(0, 2), j = t.ri(i + 1, 3);
  const a = p ** i + p ** j, b = p ** (i + j);
  return {
    q: `方程式 $${p * p}^x-${a}\\cdot ${p}^x+${b}=0$ を解け。`,
    form: `$x=${F.n(i)},\\ ${F.n(j)}$`,
    steps: [
      `$t=${p}^x$ とおく（$t>0$）。$${p * p}^x=(${p}^x)^2=t^2$`,
      `$t^2-${a}t+${b}=0$、$(t-${p ** i})(t-${p ** j})=0$ より $t=${p ** i},\\ ${p ** j}$（どちらも正）`,
      `$${p}^x=${p ** i}$ より $x=${i}$、$${p}^x=${p ** j}$ より $x=${j}$`,
    ],
    point: `$a^{2x}=(a^x)^2$ に気づけば、$t=a^x$ で2次方程式になる。$t>0$ の条件を必ず確かめる。`,
  };
});

const LG = { 2: 0.3010, 3: 0.4771 };
add("exp-digits", "exp", "常用対数と桁数", 2, (t, F) => {
  const b = t.pick([2, 3]), n = b === 2 ? t.ri(20, 90) : t.ri(15, 60);
  const x = n * LG[b], tr = n * Math.log10(b);
  need(Math.floor(x) === Math.floor(tr) && x - Math.floor(x) > 0.004 && Math.ceil(x) - x > 0.004);
  const d = Math.floor(x) + 1;
  return {
    q: `$${b}^{${n}}$ は何桁の整数か。ただし $\\log_{10}${b}=${LG[b]}$ とする。`,
    form: `$${F.n(d)}$ 桁`,
    steps: [
      `$\\log_{10}${b}^{${n}}=${n}\\log_{10}${b}=${n}\\times ${LG[b]}=${x.toFixed(4)}$`,
      `$${d - 1}\\le\\log_{10}${b}^{${n}}<${d}$ なので $10^{${d - 1}}\\le ${b}^{${n}}<10^{${d}}$`,
      `$10^{${d - 1}}$ は $${d}$ 桁の最小の数なので、$${d}$ 桁`,
    ],
    point: `$\\log_{10}N$ の整数部分が $k$ なら、$N$ は $k+1$ 桁。$10^k$ が $k+1$ 桁であることから考える。`,
  };
});

const LOGD = [0, 0, 0.3010, 0.4771, 0.6020, 0.6990, 0.7781, 0.8451, 0.9030, 0.9542, 1];
add("exp-lead", "exp", "桁数と最高位の数字", 3, (t, F) => {
  const b = t.pick([2, 3]), n = b === 2 ? t.ri(20, 90) : t.ri(15, 60);
  const x = n * LG[b], tr = n * Math.log10(b), m = Math.floor(x), f = x - m;
  need(Math.floor(tr) === m && f > 0.004 && 1 - f > 0.004);
  let lead = 1; while (LOGD[lead + 1] <= f) lead++;
  const tf = tr - Math.floor(tr); need(Math.floor(10 ** tf) === lead);
  need(f - LOGD[lead] > 0.003 && LOGD[lead + 1] - f > 0.003);
  return {
    q: `$${b}^{${n}}$ の桁数と、最高位の数字を求めよ。ただし $\\log_{10}2=0.3010$、$\\log_{10}3=0.4771$、$\\log_{10}7=0.8451$ とする。`,
    form: `$${F.n(m + 1)}$ 桁で、最高位の数字は $${F.n(lead)}$`,
    steps: [
      `$\\log_{10}${b}^{${n}}=${n}\\times ${LG[b]}=${x.toFixed(4)}=${m}+${f.toFixed(4)}$。整数部分 $${m}$ より $${m + 1}$ 桁`,
      `$${b}^{${n}}=10^{${m}}\\times 10^{${f.toFixed(4)}}$。最高位は $10^{${f.toFixed(4)}}$ の整数部分`,
      `$\\log_{10}${lead}=${LOGD[lead].toFixed(4)}$、$\\log_{10}${lead + 1}=${LOGD[lead + 1].toFixed(4)}$ で、$${LOGD[lead].toFixed(4)}\\le ${f.toFixed(4)}<${LOGD[lead + 1].toFixed(4)}$ なので最高位は $${lead}$`,
    ],
    point: `小数部分 $f$ が $\\log_{10}d\\le f<\\log_{10}(d+1)$ なら最高位は $d$。$\\log_{10}4,\\ 5,\\ 6,\\ 8,\\ 9$ は $\\log_{10}2,\\ 3$ から作る（$\\log_{10}5=1-\\log_{10}2$）。`,
  };
});

add("exp-max", "exp", "対数関数の最大・最小", 3, (t, F) => {
  const b = t.pick([2, 3]), v = b === 2 ? t.ri(1, 3) : t.ri(1, 2), m = t.ri(v + 1, 2 * v + 3), c = t.ri(-5, 6);
  need(m !== 2 * v && b ** m <= 729);
  const mn = c - v * v, mx = m > 2 * v ? m * m - 2 * v * m + c : c, at = m > 2 * v ? m : 0;
  return {
    q: `関数 $y=(\\log_{${b}}x)^2${cfn(-2 * v, `\\log_{${b}}x`)}${cfn(c, "")}\\ (1\\le x\\le ${b ** m})$ の最大値と最小値を求めよ。`,
    form: `最小値 $${F.n(mn)}$（$x=${F.n(b ** v)}$）、最大値 $${F.n(mx)}$`,
    steps: [
      `$t=\\log_{${b}}x$ とおく。$1\\le x\\le ${b ** m}$ より $0\\le t\\le ${m}$`,
      `$y=t^2-${2 * v}t${cfn(c, "")}=(t-${v})^2${cfn(mn, "")}$`,
      `最小は $t=${v}$、つまり $x=${b}^{${v}}=${b ** v}$ のとき $y=${mn}$`,
      `最大は軸 $t=${v}$ から遠い端 $t=${at}$ のとき：$y=${mx}$`,
    ],
    point: `$\\log$ のかたまりを $t$ とおくと2次関数。$x$ の範囲を $t$ の範囲に直すのを忘れずに。答えの $x$ は $t$ から戻す。`,
  };
});

/* ---------- 微分・積分 ---------- */
add("calc-tangent", "calc", "接線の方程式", 1, (t, F) => {
  const a = t.ri(-4, 4), b = t.ri(-4, 4), c = t.ri(-4, 4), x0 = t.pick([-2, -1, 1, 2]);
  const m = 3 * x0 * x0 + 2 * a * x0 + b, f0 = x0 ** 3 + a * x0 * x0 + b * x0 + c, n = f0 - m * x0;
  need(Math.abs(m) > 1 && n !== 0);
  return {
    q: `曲線 $y=${poly([1, a, b, c])}$ 上の点 $(${x0},\\ ${f0})$ における接線の方程式を求めよ。`,
    form: `$y=${F.n(m)}x${sgnBox(F, n)}$`,
    steps: [
      `$y'=${poly([3, 2 * a, b])}$。$x=${x0}$ での傾きは $${3 * x0 * x0}${cfn(2 * a * x0, "")}${cfn(b, "")}=${m}$`,
      `接線：$y-${par(f0)}=${m}(x-${par(x0)})$`,
      `整理して $y=${poly([m, n])}$`,
    ],
    point: `接線は「傾き＝その点での微分係数」と「通る点」で決まる：$y-f(a)=f'(a)(x-a)$。`,
  };
});

add("calc-integral", "calc", "定積分の計算", 1, (t, F) => {
  const a = t.ri(-2, 1), b = t.ri(a + 1, 3), p = t.pick([-3, -2, -1, 1, 2, 3]), q = t.ri(-4, 4), r = t.ri(-4, 4);
  const F6 = (x) => 2 * p * x ** 3 + 3 * q * x * x + 6 * r * x, N = F6(b) - F6(a); need(N !== 0);
  return {
    q: `定積分 $\\displaystyle\\int_{${a}}^{${b}}(${poly([p, q, r])})\\,dx$ を求めよ。`,
    form: `$${F.fr(N, 6)}$`,
    steps: [
      `原始関数 $F(x)=${polyFr([[p, 3, "x^3"], [q, 2, "x^2"], [r, 1, "x"]])}$`,
      `$F(${b})=${frT(F6(b), 6)}$、$F(${a})=${frT(F6(a), 6)}$`,
      `値は $F(${b})-F(${a})=${frT(N, 6)}$`,
    ],
    point: `$\\displaystyle\\int x^n dx=\\dfrac{x^{n+1}}{n+1}$。分数がたくさん出るので、分母をそろえて最後に約分すると安全。`,
  };
});

add("calc-extreme", "calc", "3次関数の極値", 2, (t, F) => {
  const p = t.ri(-3, 2), q = t.ri(p + 1, 3); need((p + q) % 2 === 0);
  const A = -3 * (p + q) / 2, B = 3 * p * q, c = t.ri(-5, 5);
  const f = (x) => x ** 3 + A * x * x + B * x + c, fp = f(p), fq = f(q);
  return {
    q: `関数 $f(x)=${poly([1, A, B, c])}$ の極大値と極小値を求めよ。`,
    form: `極大値 $${F.n(fp)}$（$x=${F.n(p)}$）、極小値 $${F.n(fq)}$（$x=${F.n(q)}$）`,
    steps: [
      `$f'(x)=${poly([3, 2 * A, B])}=3${xm(p)}${xm(q)}$`,
      `増減：$x<${p}$ で $f'>0$、$${p}<x<${q}$ で $f'<0$、$x>${q}$ で $f'>0$`,
      `$x=${p}$ で極大：$f(${p})=${fp}$。$x=${q}$ で極小：$f(${q})=${fq}$`,
    ],
    point: `$f'(x)=0$ の解の前後で符号を調べる（増減表）。$x^3$ の係数が正なら、小さい方の解で極大、大きい方で極小。`,
  };
});

add("calc-area", "calc", "放物線と直線で囲む面積", 2, (t, F) => {
  const al = t.ri(-3, 2), be = t.ri(al + 1, 3), k = t.ri(-3, 3);
  const m = k + al + be, n = -al * be; need(m !== 0 || n !== 0);
  return {
    q: `放物線 $y=${poly([1, k, 0])}$ と直線 $y=${poly([m, n])}$ で囲まれた部分の面積を求めよ。`,
    form: `$${F.fr((be - al) ** 3, 6)}$`,
    steps: [
      `交点：$${poly([1, k, 0])}=${poly([m, n])}$ より $${poly([1, -(al + be), al * be])}=0$、$${xm(al)}${xm(be)}=0$、$x=${al},\\ ${be}$`,
      `$${al}\\le x\\le ${be}$ では直線が上。面積は $\\displaystyle\\int_{${al}}^{${be}}\\{(${poly([m, n])})-(${poly([1, k, 0])})\\}dx=-\\int_{${al}}^{${be}}${xm(al)}${xm(be)}\\,dx$`,
      `公式 $\\displaystyle\\int_{\\alpha}^{\\beta}(x-\\alpha)(x-\\beta)dx=-\\dfrac{(\\beta-\\alpha)^3}{6}$ より $\\dfrac{(${be}-${par(al)})^3}{6}=${frT((be - al) ** 3, 6)}$`,
    ],
    point: `放物線と直線で囲む面積は $\\dfrac{|a|}{6}(\\beta-\\alpha)^3$（$a$ は $x^2$ の係数の差）。交点の $x$ 座標だけで求まる。`,
  };
});

add("calc-tan-area", "calc", "3次曲線と接線で囲む面積", 3, (t, F) => {
  const x0 = t.pick([1, 2, -1]), b = t.ri(-3, 3), m = 3 * x0 * x0 + b, n = -2 * x0 ** 3;
  need(Math.abs(m) > 1);
  return {
    q: `曲線 $C:\\ y=${poly([1, 0, b, 0])}$ 上の点 $(${x0},\\ ${x0 ** 3 + b * x0})$ における接線を $\\ell$ とする。$\\ell$ の方程式、$C$ と $\\ell$ の接点以外の共有点の $x$ 座標、$C$ と $\\ell$ で囲まれた部分の面積を求めよ。`,
    form: `$\\ell:\\ y=${F.n(m)}x${sgnBox(F, n)}$、$x=${F.n(-2 * x0)}$、面積 $${F.fr(27 * x0 ** 4, 4)}$`,
    steps: [
      `$y'=${poly([3, 0, b])}$ より傾き $${m}$。$\\ell:\\ y=${poly([m, n])}$`,
      `共有点：$${poly([1, 0, b, 0])}-(${poly([m, n])})=${poly([1, 0, -3 * x0 * x0, 2 * x0 ** 3])}=${xm(x0)}^2${xm(-2 * x0)}=0$ より $x=${-2 * x0}$`,
      `面積 $=\\left|\\displaystyle\\int_{${Math.min(x0, -2 * x0)}}^{${Math.max(x0, -2 * x0)}}${xm(x0)}^2${xm(-2 * x0)}\\,dx\\right|=\\dfrac{(${3 * Math.abs(x0)})^4}{12}=${frT(27 * x0 ** 4, 4)}$`,
    ],
    point: `接線との差は「接点で重解」なので $(x-t)^2(x-s)$ の形。$\\displaystyle\\int_{\\alpha}^{\\beta}(x-\\alpha)(x-\\beta)^2dx=\\dfrac{(\\beta-\\alpha)^4}{12}$ が使える。`,
  };
});

/* ---------- 数列 ---------- */
add("seq-arith", "seq", "等差数列", 1, (t, F) => {
  const a1 = t.ri(-10, 20), d = t.ri(-5, 6), m = t.ri(2, 6), k = t.ri(m + 3, 15), n = t.ri(10, 20); need(d !== 0);
  const am = a1 + (m - 1) * d, ak = a1 + (k - 1) * d, S = n * (2 * a1 + (n - 1) * d) / 2;
  return {
    q: `等差数列 $\\{a_n\\}$ で $a_{${m}}=${am}$、$a_{${k}}=${ak}$ である。初項と公差、および初項から第 $${n}$ 項までの和を求めよ。`,
    form: `初項 $${F.n(a1)}$、公差 $${F.n(d)}$、和 $${F.n(S)}$`,
    steps: [
      `$a_n=a_1+(n-1)d$ より $a_1+${m - 1}d=${am}$、$a_1+${k - 1}d=${ak}$`,
      `引き算：$${k - m}d=${ak - am}$、$d=${d}$。代入して $a_1=${a1}$`,
      `和 $S_{${n}}=\\dfrac{${n}}{2}\\{2\\cdot ${par(a1)}+${n - 1}\\cdot ${par(d)}\\}=${S}$`,
    ],
    point: `等差数列の和は $S_n=\\dfrac{n}{2}\\{2a_1+(n-1)d\\}=\\dfrac{n(a_1+a_n)}{2}$。2つの項から $a_1$ と $d$ の連立方程式を作る。`,
  };
});

add("seq-geo", "seq", "等比数列", 1, (t, F) => {
  const a1 = t.ri(1, 5), r = t.pick([2, 3, -2, -3]), n = t.ri(4, 7);
  const a2 = a1 * r, a5 = a1 * r ** 4, S = a1 * (r ** n - 1) / (r - 1); need(Math.abs(S) <= 5000);
  return {
    q: `等比数列 $\\{a_n\\}$ で $a_2=${a2}$、$a_5=${a5}$ である。初項と公比、および初項から第 $${n}$ 項までの和を求めよ。`,
    form: `初項 $${F.n(a1)}$、公比 $${F.n(r)}$、和 $${F.n(S)}$`,
    steps: [
      `$a_5=a_2r^3$ より $r^3=\\dfrac{${a5}}{${a2}}=${r ** 3}$、$r=${r}$（実数）`,
      `$a_1=\\dfrac{a_2}{r}=${a1}$`,
      `和 $S_{${n}}=\\dfrac{a_1(r^{${n}}-1)}{r-1}=\\dfrac{${a1}\\{${par(r)}^{${n}}-1\\}}{${r}-1}=${S}$`,
    ],
    point: `等比数列は項どうしの比で公比を出す。和は $S_n=\\dfrac{a_1(r^n-1)}{r-1}$（$r\\neq 1$）。`,
  };
});

add("seq-sigma", "seq", "Σの計算", 1, (t, F) => {
  const n = t.ri(5, 10), a = t.ri(1, 3), b = t.ri(-4, 4), c = t.ri(-3, 3); need(b || c);
  const X = n * (n + 1) * (2 * n + 1) / 6, Y = n * (n + 1) / 2, V = a * X + b * Y + c * n;
  return {
    q: `$\\displaystyle\\sum_{k=1}^{${n}}(${poly([a, b, c], "k")})$ を求めよ。`,
    form: `$${F.n(V)}$`,
    steps: [
      `$\\displaystyle\\sum_{k=1}^{${n}}k^2=\\dfrac{${n}\\cdot ${n + 1}\\cdot ${2 * n + 1}}{6}=${X}$、$\\displaystyle\\sum_{k=1}^{${n}}k=\\dfrac{${n}\\cdot ${n + 1}}{2}=${Y}$、$\\displaystyle\\sum_{k=1}^{${n}}1=${n}$`,
      `$${a}\\times ${X}${b ? `${b < 0 ? "-" : "+"}${Math.abs(b)}\\times ${Y}` : ""}${c ? `${c < 0 ? "-" : "+"}${Math.abs(c)}\\times ${n}` : ""}=${V}$`,
    ],
    point: `Σは項ごとに分けて計算できる。$\\sum k^2=\\dfrac{n(n+1)(2n+1)}{6}$、$\\sum k=\\dfrac{n(n+1)}{2}$、$\\sum 1=n$。`,
  };
});

add("seq-recur", "seq", "漸化式 a(n+1)=pa(n)+q", 2, (t, F) => {
  const p = t.pick([2, 3]), c = t.ri(-4, 4), a1 = t.ri(-3, 5); need(c !== 0 && Math.abs(a1 - c) >= 2);
  const q = c * (1 - p), a6 = (a1 - c) * p ** 5 + c;
  return {
    q: `$a_1=${a1}$、$a_{n+1}=${p}a_n${cfn(q, "")}$ で定められる数列 $\\{a_n\\}$ の一般項と $a_6$ を求めよ。`,
    form: `$a_n=${F.n(a1 - c)}\\cdot ${F.n(p)}^{n-1}${sgnBox(F, c)}$、$a_6=${F.n(a6)}$`,
    steps: [
      `$\\alpha=${p}\\alpha${cfn(q, "")}$ を解くと $\\alpha=${c}$。漸化式は $a_{n+1}${cfn(-c, "")}=${p}(a_n${cfn(-c, "")})$ と変形できる`,
      `$\\{a_n${cfn(-c, "")}\\}$ は初項 $${a1}${cfn(-c, "")}=${a1 - c}$、公比 $${p}$ の等比数列`,
      `$a_n${cfn(-c, "")}=${a1 - c}\\cdot ${p}^{n-1}$ より $a_n=${a1 - c}\\cdot ${p}^{n-1}${cfn(c, "")}$。$a_6=${a1 - c}\\cdot ${p ** 5}${cfn(c, "")}=${a6}$`,
    ],
    point: `$a_{n+1}=pa_n+q$ は、$\\alpha=p\\alpha+q$ の解 $\\alpha$ を引くと等比数列 $a_{n+1}-\\alpha=p(a_n-\\alpha)$ になる。`,
  };
});

add("seq-diff", "seq", "階差数列", 2, (t, F) => {
  const p = t.pick([4, 6, -4]), q = t.ri(-5, 5), a1 = t.ri(-5, 5);
  const A = p / 2, B = q - p / 2, C = a1 - q; need(Math.abs(B) >= 2 && C !== 0);
  const a10 = A * 100 + B * 10 + C;
  return {
    q: `数列 $\\{a_n\\}$ は $a_1=${a1}$ で、階差数列 $b_n=a_{n+1}-a_n$ が $b_n=${poly([p, q], "n")}$ である。一般項 $a_n$ と $a_{10}$ を求めよ。`,
    form: `$a_n=${F.n(A)}n^2${sgnBox(F, B)}n${sgnBox(F, C)}$、$a_{10}=${F.n(a10)}$`,
    steps: [
      `$n\\ge 2$ のとき $a_n=a_1+\\displaystyle\\sum_{k=1}^{n-1}(${poly([p, q], "k")})$`,
      `$=${a1}${p < 0 ? "-" : "+"}${Math.abs(p)}\\cdot\\dfrac{(n-1)n}{2}${cfn(q, "(n-1)")}=${poly([A, B, C], "n")}$`,
      `$n=1$ を代入すると $${A}${cfn(B, "")}${cfn(C, "")}=${a1}$ で成り立つ。$a_{10}=${a10}$`,
    ],
    point: `階差数列から一般項：$a_n=a_1+\\sum_{k=1}^{n-1}b_k$（$n\\ge 2$）。Σの上端が $n-1$ になること、最後に $n=1$ を確かめること。`,
  };
});

add("seq-kr", "seq", "(等差)×(等比)の和", 3, (t, F) => {
  const r = t.pick([2, 3, 4]), N = r === 2 ? t.ri(8, 10) : r === 3 ? t.ri(5, 7) : t.ri(4, 5);
  const D = (r - 1) ** 2, val = ((N * (r - 1) - 1) * r ** N + 1) / D;
  const form = r === 2
    ? `$S_n=(n-${F.n(1)})\\cdot 2^n+${F.n(1)}$`
    : `$S_n=\\dfrac{(${F.n(r - 1)}n-${F.n(1)})\\cdot ${r}^n+${F.n(1)}}{${F.n(D)}}$`;
  const res = r === 2 ? "(n-1)\\cdot 2^n+1" : `\\dfrac{(${r - 1}n-1)\\cdot ${r}^n+1}{${D}}`;
  return {
    q: `$S_n=\\displaystyle\\sum_{k=1}^{n}k\\cdot ${r}^{k-1}=1+2\\cdot ${r}+3\\cdot ${r}^2+\\cdots+n\\cdot ${r}^{n-1}$ を $n$ の式で表し、$S_{${N}}$ の値を求めよ。`,
    form: `${form}、$S_{${N}}=${F.n(val)}$`,
    steps: [
      `$S_n-${r}S_n$ を、同じ累乗の項をそろえて引く：$${1 - r}S_n=1+${r}+${r}^2+\\cdots+${r}^{n-1}-n\\cdot ${r}^n$`,
      `等比数列の和：$${1 - r}S_n=\\dfrac{${r}^n-1}{${r - 1}}-n\\cdot ${r}^n$`,
      `整理して $S_n=${res}$。$n=${N}$ を代入して $${val}$`,
    ],
    point: `(等差)×(等比) の和は「$S-rS$」。ずらして引くと等比数列の和が現れる。最後の項 $n\\cdot r^n$ の引き忘れに注意。`,
  };
});

add("seq-group", "seq", "群数列", 3, (t, F) => {
  const N = 2 * t.ri(20, 150) - 1, i = (N + 1) / 2;
  let g = 1; while (g * (g + 1) / 2 < i) g++;
  const pos = i - g * (g - 1) / 2;
  return {
    q: `奇数の列を、第 $n$ 群に $n$ 個の数が入るように区切る：$1\\,|\\,3,\\ 5\\,|\\,7,\\ 9,\\ 11\\,|\\,13,\\ \\cdots$。$${N}$ は第何群の何番目か。また、その群に入っている数の和を求めよ。`,
    form: `第 $${F.n(g)}$ 群の $${F.n(pos)}$ 番目、和 $${F.n(g ** 3)}$`,
    steps: [
      `$${N}$ は $\\dfrac{${N}+1}{2}=${i}$ 番目の奇数。第 $n$ 群の終わりまでに $\\dfrac{n(n+1)}{2}$ 個ある`,
      `$\\dfrac{${g - 1}\\cdot ${g}}{2}=${g * (g - 1) / 2}<${i}\\le ${g * (g + 1) / 2}=\\dfrac{${g}\\cdot ${g + 1}}{2}$ より第 $${g}$ 群、$${i}-${g * (g - 1) / 2}=${pos}$ 番目`,
      `第 $${g}$ 群の最初の数は $${g * (g - 1) + 1}$。初項 $${g * (g - 1) + 1}$、公差 $2$、項数 $${g}$ の和は $${g}\\cdot ${g * (g - 1) + 1}+${g}\\cdot ${g - 1}=${g ** 3}$`,
    ],
    point: `群数列は「第 $n$ 群の終わりまでに何項あるか」を式にして、はさみうちで群を決める。第 $n$ 群の和はきれいな形（ここでは $n^3$）になることが多い。`,
  };
});

/* ---------- 統計的な推測 ---------- */
const BIN = [
  { s: "1個のさいころを $n$ 回投げて、1の目が出る回数", q: 6 },
  { s: "1枚の硬貨を $n$ 回投げて、表が出る回数", q: 2 },
  { s: "当たりの確率が $\\dfrac{1}{4}$ のくじを $n$ 回引く（毎回もとに戻す）ときの当たりの回数", q: 4 },
  { s: "当たりの確率が $\\dfrac{1}{5}$ のくじを $n$ 回引く（毎回もとに戻す）ときの当たりの回数", q: 5 },
];
add("stat-binom", "stat", "二項分布の平均と標準偏差", 1, (t, F) => {
  const c = t.pick(BIN), n = t.pick([12, 18, 20, 24, 30, 36, 45, 48, 50, 60, 72, 80, 90, 100]);
  return {
    q: `${c.s.replace("$n$", `$${n}$`)}を $X$ とする。$X$ の期待値 $E(X)$ と標準偏差 $\\sigma(X)$ を求めよ。`,
    form: `$E(X)=${F.fr(n, c.q)}$、$\\sigma(X)=${F.rad(1, n * (c.q - 1), c.q)}$`,
    steps: [
      `$X$ は二項分布 $B\\left(${n},\\ \\dfrac{1}{${c.q}}\\right)$ に従う`,
      `$E(X)=np=${n}\\times\\dfrac{1}{${c.q}}=${frT(n, c.q)}$`,
      `$V(X)=np(1-p)=${n}\\times\\dfrac{1}{${c.q}}\\times\\dfrac{${c.q - 1}}{${c.q}}=${frT(n * (c.q - 1), c.q * c.q)}$、$\\sigma(X)=\\sqrt{V(X)}=${radT(1, n * (c.q - 1), c.q)}$`,
    ],
    point: `二項分布 $B(n,\\ p)$ は $E=np$、$V=np(1-p)$、$\\sigma=\\sqrt{np(1-p)}$。標準偏差は分散の平方根。`,
  };
});

const ZS = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2];
add("stat-normal", "stat", "正規分布の確率", 2, (t, F) => {
  const m = t.pick([50, 60, 65, 70]), s = t.pick([4, 6, 8, 10]);
  const z1 = t.pick(ZS), z2 = t.pick(ZS); need(z1 < z2 && !(z1 === 0 && z2 === 0));
  const a = m + z1 * s, b = m + z2 * s;
  const ph = (z) => Math.sign(z) * PHI[Math.abs(z)], v = ph(z2) - ph(z1);
  const how = z1 < 0 && z2 > 0 ? `P(${z1}\\le Z\\le 0)+P(0\\le Z\\le ${z2})=${PHI[-z1]}+${PHI[z2]}`
    : z1 >= 0 ? `P(0\\le Z\\le ${z2})-P(0\\le Z\\le ${z1})=${PHI[z2]}-${PHI[z1]}`
      : `P(0\\le Z\\le ${-z1})-P(0\\le Z\\le ${-z2})=${PHI[-z1]}-${PHI[-z2]}`;
  return {
    q: `確率変数 $X$ が正規分布 $N(${m},\\ ${s}^2)$ に従うとき、$P(${a}\\le X\\le ${b})$ を求めよ。ただし、標準正規分布に従う $Z$ について ${PHI_TEXT} とする。`,
    form: `$${d4(F, v)}$`,
    steps: [
      `標準化：$Z=\\dfrac{X-${m}}{${s}}$。$X=${a}$ のとき $Z=${z1}$、$X=${b}$ のとき $Z=${z2}$`,
      `$P(${z1}\\le Z\\le ${z2})=${how}=${v.toFixed(4)}$`,
    ],
    point: `$Z=\\dfrac{X-m}{\\sigma}$ で標準正規分布に直す。表は $P(0\\le Z\\le z)$ なので、0 をまたぐなら足し、同じ側なら引く。`,
  };
});

const CI = [[100, [5, 10, 15, 20, 25]], [400, [10, 20, 30, 40]], [25, [5, 10]], [64, [8, 16]]];
add("stat-ci", "stat", "母平均の信頼区間", 2, (t, F) => {
  const [n, ss] = t.pick(CI), sg = t.pick(ss), rt = Math.sqrt(n), se = sg / rt, xb = t.ri(40, 80);
  const w = Math.round(1.96 * se * 100) / 100, lo = xb - w, hi = xb + w;
  return {
    q: `ある母集団から大きさ $${n}$ の標本を取り出したところ、標本平均が $${xb}$ であった。母標準偏差を $${sg}$ として、母平均 $m$ に対する信頼度 $95\\%$ の信頼区間を求めよ（小数第2位まで）。`,
    form: `$${F.dec(lo, 2)}\\le m\\le ${F.dec(hi, 2)}$`,
    steps: [
      `信頼度 $95\\%$ の信頼区間は $\\overline{X}-1.96\\cdot\\dfrac{\\sigma}{\\sqrt{n}}\\le m\\le\\overline{X}+1.96\\cdot\\dfrac{\\sigma}{\\sqrt{n}}$`,
      `$1.96\\times\\dfrac{${sg}}{\\sqrt{${n}}}=1.96\\times ${se}=${w.toFixed(2)}$`,
      `$${xb}-${w.toFixed(2)}\\le m\\le ${xb}+${w.toFixed(2)}$ より $${lo.toFixed(2)}\\le m\\le ${hi.toFixed(2)}$`,
    ],
    point: `95% の信頼区間は「標本平均 ± 1.96 × 標準偏差 ÷ $\\sqrt{n}$」。$\\sqrt{n}$ で割るのを忘れない。`,
  };
});

const COIN = [[100, 5, [1, 2]], [400, 10, [0.5, 1, 1.5, 2]], [900, 15, [1, 2]], [1600, 20, [0.5, 1, 1.5, 2]]];
add("stat-coin", "stat", "二項分布の正規分布による近似", 3, (t, F) => {
  const [n, s, ks] = t.pick(COIN), k = t.pick(ks), E = n / 2, Tt = E + k * s, v = 0.5 - PHI[k];
  return {
    q: `1枚の硬貨を $${n}$ 回投げて表が出る回数を $X$ とする。$X$ の平均と標準偏差を求めよ。また、$X$ の分布を正規分布で近似して $P(X\\ge ${Tt})$ を求めよ。ただし ${PHI_TEXT} とする。`,
    form: `平均 $${F.n(E)}$、標準偏差 $${F.n(s)}$、$P(X\\ge ${Tt})\\fallingdotseq ${d4(F, v)}$`,
    steps: [
      `$X$ は $B\\left(${n},\\ \\dfrac{1}{2}\\right)$ に従う。平均 $${n}\\times\\dfrac{1}{2}=${E}$、標準偏差 $\\sqrt{${n}\\times\\dfrac{1}{2}\\times\\dfrac{1}{2}}=${s}$`,
      `$n$ が大きいので $X$ は近似的に $N(${E},\\ ${s}^2)$ に従う。$Z=\\dfrac{X-${E}}{${s}}$ とすると $X\\ge ${Tt}$ は $Z\\ge ${k}$`,
      `$P(Z\\ge ${k})=0.5-P(0\\le Z\\le ${k})=0.5-${PHI[k]}=${v.toFixed(4)}$`,
    ],
    point: `回数が多い二項分布は、平均 $np$、分散 $np(1-p)$ の正規分布で近似できる。右側の確率は「0.5 − 表の値」。`,
  };
});

/* ==================== 追加の問（2026-12-02）：各分野12問に ==================== */
// 角 pπ/q の TeX（π/6、5π/4 など）
const piT = (p, q) => { [p, q] = red(p, q); if (q === 1) return p === 1 ? "\\pi" : `${p}\\pi`; return `\\dfrac{${p === 1 ? "" : p}\\pi}{${q}}`; };
// 1次式 [[係数, 文字], …]（係数0は省く）
const lin = (terms) => { let s = ""; for (const [c, v] of terms) { if (!c) continue; s += s ? cfn(c, v) : cf1(c, v); } return s || "0"; };

/* 式と証明・複素数 */
add("eq-div", "eq", "整式の割り算（組立除法）", 1, (t, F) => {
  const r = t.pick([-3, -2, -1, 1, 2, 3]), a = t.ri(-4, 4), b = t.ri(-6, 6), c = t.ri(-9, 9);
  const q1 = a + r, q0 = b + r * q1, R = c + r * q0;
  need(Math.abs(q1) >= 2 && q0 !== 0 && R !== 0 && Math.abs(q0) <= 40 && b !== 0);
  return {
    q: `整式 $${poly([1, a, b, c])}$ を $${poly([1, -r])}$ で割ったときの商と余りを求めよ。`,
    form: `商 $x^2${sgnBox(F, q1)}x${sgnBox(F, q0)}$、余り $${F.n(R)}$`,
    steps: [
      `組立除法（割る数は $${r}$）で、係数 $1$、$${a}$、$${b}$、$${c}$ を順に処理する`,
      `$1$ を下ろす → $${par(a)}+${par(r)}\\times 1=${q1}$ → $${par(b)}+${par(r)}\\times ${par(q1)}=${q0}$ → $${par(c)}+${par(r)}\\times ${par(q0)}=${R}$`,
      `商は $${poly([1, q1, q0])}$、余りは $${R}$`,
    ],
    point: `1次式 $x-r$ で割るときは組立除法が速い。余りは剰余の定理の $P(r)$ と一致するので、検算に使える。`,
  };
});

add("eq-cdiv", "eq", "複素数の割り算", 1, (t, F) => {
  const p = t.ri(-4, 4), q = t.ri(-4, 4), c = t.ri(-3, 3), d = t.ri(-3, 3); need(p && q && c && d);
  const nr = p * c - q * d, ni = p * d + q * c, D = c * c + d * d; need(nr && ni);
  return {
    q: `$\\dfrac{${cx(nr, ni)}}{${cx(c, d)}}$ を $a+bi$（$a,\\ b$ は実数）の形で表せ。`,
    form: `$${F.n(p)}${q < 0 ? "-" : "+"}${F.n(Math.abs(q))}i$`,
    steps: [
      `分母の共役な複素数 $${cx(c, -d)}$ を分母・分子に掛ける`,
      `分母：$(${cx(c, d)})(${cx(c, -d)})=${c * c}+${d * d}=${D}$`,
      `分子：$(${cx(nr, ni)})(${cx(c, -d)})=${cx(p * D, q * D)}$`,
      `$\\dfrac{${cx(p * D, q * D)}}{${D}}=${cx(p, q)}$`,
    ],
    point: `複素数の割り算は「分母の共役」を掛けて分母を実数にする。$(a+bi)(a-bi)=a^2+b^2$。`,
  };
});

add("eq-conj", "eq", "虚数解と係数", 2, (t, F) => {
  const m = t.ri(-4, 4), n = t.ri(1, 4);
  return {
    q: `$a,\\ b$ を実数とする。2次方程式 $x^2+ax+b=0$ の解の1つが $${cx(m, n)}$ のとき、$a,\\ b$ の値と、もう1つの解を求めよ。`,
    form: `$a=${F.n(-2 * m)}$、$b=${F.n(m * m + n * n)}$、もう1つの解 $${m ? F.n(m) : ""}-${n === 1 ? "" : F.n(n)}i$`,
    steps: [
      `係数が実数なので、共役な複素数 $${cx(m, -n)}$ も解になる`,
      `解と係数の関係：和 $(${cx(m, n)})+(${cx(m, -n)})=${2 * m}=-a$ より $a=${-2 * m}$`,
      `積 $(${cx(m, n)})(${cx(m, -n)})=${m * m}+${n * n}=${m * m + n * n}=b$`,
    ],
    point: `実数係数の方程式が虚数解 $p+qi$ をもてば、$p-qi$ も解。2つの和と積から係数が決まる。`,
  };
});

add("eq-amgm", "eq", "相加平均と相乗平均", 2, (t, F) => {
  const a = t.ri(1, 5), tt = t.ri(1, 5), c = t.ri(-5, 5); need(!(a === 1 && tt === 1));
  const b = a * tt * tt, mn = 2 * a * tt + c;
  return {
    q: `$x>0$ のとき、$${cf1(a, "x")}+\\dfrac{${b}}{x}${cfn(c, "")}$ の最小値と、そのときの $x$ の値を求めよ。`,
    form: `最小値 $${F.n(mn)}$（$x=${F.n(tt)}$）`,
    steps: [
      `$${cf1(a, "x")}>0$、$\\dfrac{${b}}{x}>0$ なので、相加平均と相乗平均の関係が使える`,
      `$${cf1(a, "x")}+\\dfrac{${b}}{x}\\ge 2\\sqrt{${cf1(a, "x")}\\cdot\\dfrac{${b}}{x}}=2\\sqrt{${a * b}}=${2 * a * tt}$`,
      `等号は $${cf1(a, "x")}=\\dfrac{${b}}{x}$、つまり $x^2=${tt * tt}$、$x=${tt}$ のとき。最小値は $${2 * a * tt}${cfn(c, "")}=${mn}$`,
    ],
    point: `積が一定になる2つの正の数の和は、相加平均・相乗平均 $A+B\\ge 2\\sqrt{AB}$ で最小値が出る。等号が成り立つ $x$ を必ず確かめる。`,
  };
});

add("eq-ident", "eq", "恒等式の係数", 2, (t, F) => {
  const p = t.pick([1, 2, 3, -1, -2]), q = t.ri(-6, 6), r = t.ri(-6, 6), s = t.pick([1, 2, 3, -1, -2]); need(q || r);
  const a = p, b = 2 * p * s + q, c = p * s * s + q * s + r;
  return {
    q: `等式 $${poly([p, q, r])}=a${xm(s)}^2+b${xm(s)}+c$ が $x$ についての恒等式となるように、定数 $a,\\ b,\\ c$ の値を定めよ。`,
    form: `$a=${F.n(a)}$、$b=${F.n(b)}$、$c=${F.n(c)}$`,
    steps: [
      `$x=${s}$ を代入すると右辺は $c$、左辺は $${c}$。よって $c=${c}$`,
      `$x^2$ の係数を比べて $a=${p}$`,
      `右辺の $x$ の係数は $${-2 * s}a+b$。左辺と比べて $${-2 * s * p}+b=${q}$、$b=${b}$`,
    ],
    point: `恒等式は「どんな $x$ でも成り立つ」ので、都合のよい値の代入（数値代入法）と、係数の比較（係数比較法）が使える。`,
  };
});

add("eq-cubic-coef", "eq", "虚数解をもつ3次方程式", 3, (t, F) => {
  const m = t.ri(-2, 2), n = t.ri(1, 3), r = t.pick([-3, -2, -1, 1, 2, 3]), S = m * m + n * n;
  const a = -(2 * m + r), b = S + 2 * m * r, c = -r * S;
  return {
    q: `$a,\\ b$ を実数とする。3次方程式 $x^3+ax^2+bx${cfn(c, "")}=0$ が $x=${cx(m, n)}$ を解にもつとき、$a,\\ b$ の値と実数の解を求めよ。`,
    form: `$a=${F.n(a)}$、$b=${F.n(b)}$、実数解 $x=${F.n(r)}$`,
    steps: [
      `係数が実数なので $${cx(m, -n)}$ も解。この2つを解にもつ2次式は $${poly([1, -2 * m, S])}$`,
      `実数解を $\\gamma$ とすると、左辺 $=(${poly([1, -2 * m, S])})(x-\\gamma)$。定数項を比べて $-${S}\\gamma=${c}$、$\\gamma=${r}$`,
      `展開：$(${poly([1, -2 * m, S])})(${poly([1, -r])})=${poly([1, a, b, c])}$ より $a=${a}$、$b=${b}$`,
    ],
    point: `実数係数なら虚数解は共役とペア。2次式 $x^2-(\\text{和})x+(\\text{積})$ を作り、残りの1次式を定数項から決める。`,
  };
});

/* 図形と方程式 */
add("geo-line2", "geo", "2点を通る直線", 1, (t, F) => {
  const m = t.pick([-3, -2, 2, 3]), n = t.ri(-6, 6), x1 = t.ri(-3, 3), x2 = t.ri(-3, 3); need(n !== 0 && x1 !== x2);
  const y1 = m * x1 + n, y2 = m * x2 + n;
  return {
    q: `2点 $(${x1},\\ ${y1})$、$(${x2},\\ ${y2})$ を通る直線の方程式を $y=mx+n$ の形で求めよ。`,
    form: `$y=${F.n(m)}x${sgnBox(F, n)}$`,
    steps: [
      `傾き：$\\dfrac{${y2}-${par(y1)}}{${x2}-${par(x1)}}=\\dfrac{${y2 - y1}}{${x2 - x1}}=${m}$`,
      `点 $(${x1},\\ ${y1})$ を通るので $y-${par(y1)}=${m}(x-${par(x1)})$`,
      `整理して $y=${poly([m, n])}$`,
    ],
    point: `2点を通る直線は、まず傾き $\\dfrac{y_2-y_1}{x_2-x_1}$ を出し、どちらかの点を通る式 $y-y_1=m(x-x_1)$ にする。`,
  };
});

add("geo-perp", "geo", "垂直な直線", 1, (t, F) => {
  const m = t.pick([2, -2, 3, -3, 4]), k = t.ri(-5, 5), x0 = t.ri(-4, 4), y0 = t.ri(-4, 4);
  const [vn, vd] = red(m * y0 + x0, m); need(vn !== 0);
  return {
    q: `点 $(${x0},\\ ${y0})$ を通り、直線 $y=${poly([m, k])}$ に垂直な直線の方程式を求めよ。`,
    form: `$y=${F.fr(-1, m)}x${vn < 0 ? "-" : "+"}${F.fr(Math.abs(vn), vd)}$`,
    steps: [
      `垂直な2直線は傾きの積が $-1$。求める傾きを $m'$ とすると $${m}m'=-1$、$m'=${frT(-1, m)}$`,
      `点 $(${x0},\\ ${y0})$ を通るので $y-${par(y0)}=${frT(-1, m)}(x-${par(x0)})$`,
      `整理して $y=${frT(-1, m)}x${frS(vn, vd)}$`,
    ],
    point: `平行なら傾きが等しく、垂直なら傾きの積が $-1$。傾き $m$ に垂直な傾きは $-\\dfrac{1}{m}$。`,
  };
});

add("geo-circline", "geo", "円と直線が接する条件", 2, (t, F) => {
  let [a, b, L] = t.pick(NORMS); a *= t.pick([1, -1]); b *= t.pick([1, -1]);
  const p = t.ri(-3, 3), q = t.ri(-3, 3), r = t.ri(1, 4); need(p || q);
  const s0 = a * p + b * q, k1 = -s0 - r * L, k2 = -s0 + r * L;
  return {
    q: `円 $${xm(p)}^2+${xm(q, "y")}^2=${r * r}$ と直線 $${cf1(a, "x")}${cfn(b, "y")}+k=0$ が接するような定数 $k$ の値を求めよ（小さい順）。`,
    form: `$k=${F.n(k1)},\\ ${F.n(k2)}$`,
    steps: [
      `接する ⇔ 中心 $(${p},\\ ${q})$ と直線の距離が半径 $${r}$ に等しい`,
      `$\\dfrac{|${a}\\cdot ${par(p)}${tm(b, par(q))}+k|}{\\sqrt{${a * a}+${b * b}}}=${r}$ より $|k${cfn(s0, "")}|=${r * L}$`,
      `$k${cfn(s0, "")}=\\pm ${r * L}$ なので $k=${k1},\\ ${k2}$`,
    ],
    point: `円と直線の位置関係は「中心と直線の距離 $d$」と半径 $r$ で判断する。$d<r$ で2点、$d=r$ で接する、$d>r$ で共有点なし。`,
  };
});

const SYM = [[1, 1], [1, -1], [1, 2], [2, 1], [1, -2], [2, -1], [1, 3], [3, 1]];
add("geo-sym", "geo", "直線に関する対称点", 2, (t, F) => {
  const [a, b] = t.pick(SYM), c = t.ri(-6, 6), p0 = t.ri(-4, 4), q0 = t.ri(-4, 4);
  const e = a * p0 + b * q0 + c, D = a * a + b * b; need(e !== 0);
  const X = p0 * D - 2 * a * e, Y = q0 * D - 2 * b * e;
  return {
    q: `直線 $\\ell:\\ ${cf1(a, "x")}${cfn(b, "y")}${cfn(c, "")}=0$ に関して、点 $\\mathrm{A}(${p0},\\ ${q0})$ と対称な点 B の座標を求めよ。`,
    form: `$\\mathrm{B}(${F.fr(X, D)},\\ ${F.fr(Y, D)})$`,
    steps: [
      `AB は $\\ell$ に垂直なので、$\\ell$ の法線 $(${a},\\ ${b})$ に平行。$\\mathrm{B}=(${p0}-${a === 1 ? "" : a}k,\\ ${q0}${b < 0 ? "+" : "-"}${Math.abs(b) === 1 ? "" : Math.abs(b)}k)$ とおく`,
      `AB の中点 $\\left(${p0}-\\dfrac{${a === 1 ? "" : a}k}{2},\\ ${q0}${b < 0 ? "+" : "-"}\\dfrac{${Math.abs(b) === 1 ? "" : Math.abs(b)}k}{2}\\right)$ が $\\ell$ 上にある：$${e}-\\dfrac{${D}}{2}k=0$、$k=${frT(2 * e, D)}$`,
      `$\\mathrm{B}\\left(${frT(X, D)},\\ ${frT(Y, D)}\\right)$`,
    ],
    point: `対称点は「AB ⊥ $\\ell$」と「AB の中点が $\\ell$ 上」の2つの条件で決まる。法線ベクトル $(a,\\ b)$ を使うと文字が1つで済む。`,
  };
});

const LP1 = [[1, 2], [1, 3], [2, 3]], LP2 = [[2, 1], [3, 1], [3, 2]];
add("geo-region", "geo", "領域と最大値", 2, (t, F) => {
  const [a1, b1] = t.pick(LP1), [a2, b2] = t.pick(LP2), X = t.ri(1, 4), Y = t.ri(1, 4), p = t.ri(1, 5), q = t.ri(1, 5);
  const c1 = a1 * X + b1 * Y, c2 = a2 * X + b2 * Y;
  // 頂点の候補（分数は [分子, 分母]）
  const cand = [[[0, 1], [0, 1]], [[c1, a1], [0, 1]], [[c2, a2], [0, 1]], [[0, 1], [c1, b1]], [[0, 1], [c2, b2]], [[X, 1], [Y, 1]]];
  const val = ([[xn, xd], [yn, yd]]) => xn / xd * p + yn / yd * q;
  const ok = ([[xn, xd], [yn, yd]]) => { const x = xn / xd, y = yn / yd; return a1 * x + b1 * y <= c1 + 1e-9 && a2 * x + b2 * y <= c2 + 1e-9; };
  const seen = new Set(), verts = cand.filter(v => ok(v)).filter(v => { const k = (v[0][0] / v[0][1]).toFixed(6) + "," + (v[1][0] / v[1][1]).toFixed(6); if (seen.has(k)) return false; seen.add(k); return true; });
  const V = p * X + q * Y; need(verts.every(v => (v[0][0] === X && v[1][0] === Y && v[0][1] === 1 && v[1][1] === 1) || val(v) < V - 1e-9));
  const vT = (v) => `$(${frT(...v[0])},\\ ${frT(...v[1])})$`, obj = `${cf1(p, "x")}+${cf1(q, "y")}`;
  return {
    q: `連立不等式 $x\\ge 0$、$y\\ge 0$、$${cf1(a1, "x")}+${cf1(b1, "y")}\\le ${c1}$、$${cf1(a2, "x")}+${cf1(b2, "y")}\\le ${c2}$ の表す領域を点 $(x,\\ y)$ が動くとき、$${obj}$ の最大値と、そのときの $(x,\\ y)$ を求めよ。`,
    form: `最大値 $${F.n(V)}$（$(x,\\ y)=(${F.n(X)},\\ ${F.n(Y)})$）`,
    steps: [
      `領域は多角形で、頂点は ${verts.map(vT).join("、")}`,
      `$${obj}=k$ とおくと傾き $${frT(-p, q)}$ の直線。$k$ が最大になるのは、領域の頂点を通るとき`,
      `各頂点での値：${verts.map(v => `${vT(v)} で $${frT(Math.round(val(v) * v[0][1] * v[1][1]), v[0][1] * v[1][1])}$`).join("、")}。最大は $(${X},\\ ${Y})$ で $${V}$`,
    ],
    point: `1次式の最大・最小は、領域の頂点（境界の交点）で起こる。$=k$ とおいた直線を平行に動かして、領域と共有点をもつ範囲を考える。`,
  };
});

const OFF = { 25: [[3, 4], [4, 3], [5, 0]], 10: [[1, 3], [3, 1]], 5: [[1, 2], [2, 1]] };
add("geo-circ3", "geo", "3点を通る円", 2, (t, F) => {
  const R2 = t.pick([25, 10, 5]), p = t.ri(-3, 3), q = t.ri(-3, 3);
  const all = []; OFF[R2].forEach(([u, v]) => [[u, v], [-u, v], [u, -v], [-u, -v]].forEach(o => { if (!all.some(w => w[0] === o[0] && w[1] === o[1])) all.push(o); }));
  const pts = t.shuffle(all).slice(0, 3).map(([u, v]) => [p + u, q + v]);
  const D = -2 * p, E = -2 * q, Fc = p * p + q * q - R2; need(D && E && Fc);
  return {
    q: `3点 ${pts.map(([x, y]) => `$(${x},\\ ${y})$`).join("、")} を通る円の方程式を $x^2+y^2+lx+my+n=0$ の形で求めよ。`,
    form: `$x^2+y^2${sgnBox(F, D)}x${sgnBox(F, E)}y${sgnBox(F, Fc)}=0$`,
    steps: [
      `3点の座標を代入して、$l,\\ m,\\ n$ の連立方程式を作る`,
      ...pts.map(([x, y]) => `$${lin([[x, "l"], [y, "m"], [1, "n"]])}=${-(x * x + y * y)}$`),
      `解くと $l=${D}$、$m=${E}$、$n=${Fc}$（中心 $(${p},\\ ${q})$、半径 $${radT(1, R2)}$ の円）`,
    ],
    point: `3点を通る円は一般形 $x^2+y^2+lx+my+n=0$ に代入するのが基本。2式ずつ引くと $n$ が消えて解きやすい。`,
  };
});

const RAT = [[1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3]];
add("geo-locus", "geo", "内分点の軌跡", 3, (t, F) => {
  const [m, n] = t.pick(RAT), a = t.ri(-6, 6), b = t.ri(-6, 6), r = t.ri(1, 6); need(a || b);
  const s = m + n;
  return {
    q: `点 Q が円 $x^2+y^2=${r * r}$ 上を動くとき、点 $\\mathrm{A}(${a},\\ ${b})$ と Q を結ぶ線分 AQ を $${m}:${n}$ に内分する点 P の軌跡を求めよ（中心と半径）。`,
    form: `中心 $(${F.fr(n * a, s)},\\ ${F.fr(n * b, s)})$、半径 $${F.fr(m * r, s)}$`,
    steps: [
      `$\\mathrm{P}(x,\\ y)$、$\\mathrm{Q}(s,\\ t)$ とすると $x=\\dfrac{${n === 1 ? "" : `${n}\\cdot `}${par(a)}+${m === 1 ? "" : m}s}{${s}}$、$y=\\dfrac{${n === 1 ? "" : `${n}\\cdot `}${par(b)}+${m === 1 ? "" : m}t}{${s}}$`,
      m === 1 ? `$s=${s}x${cfn(-n * a, "")}$、$t=${s}y${cfn(-n * b, "")}$ を $s^2+t^2=${r * r}$ に代入する`
        : `$s=\\dfrac{${s}x${cfn(-n * a, "")}}{${m}}$、$t=\\dfrac{${s}y${cfn(-n * b, "")}}{${m}}$ を $s^2+t^2=${r * r}$ に代入する`,
      `$(${s}x${cfn(-n * a, "")})^2+(${s}y${cfn(-n * b, "")})^2=${m * m * r * r}$。$${s * s}$ で割ると、中心 $\\left(${frT(n * a, s)},\\ ${frT(n * b, s)}\\right)$、半径 $${frT(m * r, s)}$ の円`,
    ],
    point: `軌跡は「動く点 P を $(x,\\ y)$」とおき、もとの点 Q の座標を $x,\\ y$ で表して、Q が満たす式に代入する。`,
  };
});

/* 三角関数 */
const ANG = [[1, 6], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [5, 6], [5, 4], [4, 3], [3, 2], [5, 3], [7, 4], [7, 6]];
add("trig-rad", "trig", "弧度法と扇形", 1, (t, F) => {
  const r = t.ri(2, 9), [p, q] = t.pick(ANG), deg = 180 * p / q;
  return {
    q: `半径 $${r}$、中心角 $${deg}^\\circ$ の扇形の弧の長さと面積を求めよ。`,
    form: `弧の長さ $${F.fr(r * p, q)}\\pi$、面積 $${F.fr(r * r * p, 2 * q)}\\pi$`,
    steps: [
      `弧度法に直す：$${deg}^\\circ=${deg}\\times\\dfrac{\\pi}{180}=${piT(p, q)}$`,
      `弧の長さ $=r\\theta=${r}\\times ${piT(p, q)}=${piT(r * p, q)}$`,
      `面積 $=\\dfrac{1}{2}r^2\\theta=\\dfrac{1}{2}\\times ${r * r}\\times ${piT(p, q)}=${piT(r * r * p, 2 * q)}$`,
    ],
    point: `$180^\\circ=\\pi$。扇形は弧度法なら弧の長さ $r\\theta$、面積 $\\dfrac{1}{2}r^2\\theta$ と簡単な式になる。`,
  };
});

// 基準の角（度）→ [sin の根号の中, cos の根号の中]（値は √n/2）
const BASE = { 30: [1, 3], 45: [2, 2], 60: [3, 1] };
add("trig-value", "trig", "三角関数の値", 1, (t, F) => {
  const deg = t.pick([30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330]);
  const ref = deg < 90 ? deg : deg < 180 ? 180 - deg : deg < 270 ? deg - 180 : 360 - deg;
  const ss = deg < 180 ? 1 : -1, cs = deg < 90 || deg > 270 ? 1 : -1, quad = deg < 90 ? 1 : deg < 180 ? 2 : deg < 270 ? 3 : 4;
  const [sr, cr] = BASE[ref];
  return {
    q: `$\\theta=${piT(deg, 180)}$ のとき、$\\sin\\theta$ と $\\cos\\theta$ の値を求めよ。`,
    form: `$\\sin\\theta=${F.rad(ss, sr, 2)}$、$\\cos\\theta=${F.rad(cs, cr, 2)}$`,
    steps: [
      `$${piT(deg, 180)}=${deg}^\\circ$。動径は第${quad}象限にあり、$x$ 軸となす角は $${ref}^\\circ$`,
      `第${quad}象限なので、sin は${ss > 0 ? "正" : "負"}、cos は${cs > 0 ? "正" : "負"}`,
      `$\\sin\\theta=${radT(ss, sr, 2)}$、$\\cos\\theta=${radT(cs, cr, 2)}$`,
    ],
    point: `単位円で考える。値の大きさは $30^\\circ,\\ 45^\\circ,\\ 60^\\circ$ のどれかと同じで、符号は動径のある象限で決まる（$y$ 座標が sin、$x$ 座標が cos）。`,
  };
});

add("trig-period", "trig", "周期と最大・最小", 1, (t, F) => {
  const a = t.pick([1, 2, 3, -2, 4]), b = t.pick([3, 4, 5, 6]), d = t.ri(-3, 3), fn = t.pick(["sin", "cos"]);
  const A = Math.abs(a);
  return {
    q: `関数 $y=${a === 1 ? "" : a}\\${fn} ${b}\\theta${cfn(d, "")}$ の周期（正で最小のもの）と、最大値・最小値を求めよ。`,
    form: `周期 $${F.fr(2, b)}\\pi$、最大値 $${F.n(A + d)}$、最小値 $${F.n(d - A)}$`,
    steps: [
      `$\\${fn}\\theta$ の周期は $2\\pi$。$\\${fn} ${b}\\theta$ は $\\theta$ が $\\dfrac{1}{${b}}$ 倍の速さで進むので、周期は $${piT(2, b)}$`,
      `$-1\\le\\${fn} ${b}\\theta\\le 1$ より、$${a === 1 ? "" : a}\\${fn} ${b}\\theta$ は $-${A}$ から $${A}$ まで動く`,
      `$${cfn(d, "") || "+0"}$ を足して、最大値 $${A + d}$、最小値 $${d - A}$`,
    ],
    point: `$y=a\\sin b\\theta+d$ の周期は $\\dfrac{2\\pi}{b}$、値の範囲は $d-|a|\\le y\\le d+|a|$。$a$ が負でも振れ幅は $|a|$。`,
  };
});

add("trig-tan2", "trig", "tan から2倍角", 2, (t, F) => {
  const m = t.ri(1, 5), n = t.ri(1, 5); need(m !== n && gcd(m, n) === 1);
  const S = m * m + n * n;
  return {
    q: `$0<\\theta<\\dfrac{\\pi}{2}$、$\\tan\\theta=${frT(m, n)}$ のとき、$\\sin 2\\theta$ と $\\cos 2\\theta$ の値を求めよ。`,
    form: `$\\sin 2\\theta=${F.fr(2 * m * n, S)}$、$\\cos 2\\theta=${F.fr(n * n - m * m, S)}$`,
    steps: [
      `$1+\\tan^2\\theta=\\dfrac{1}{\\cos^2\\theta}$ より $\\cos^2\\theta=\\dfrac{1}{1+${frT(m * m, n * n)}}=${frT(n * n, S)}$`,
      `$\\sin 2\\theta=2\\sin\\theta\\cos\\theta=2\\tan\\theta\\cos^2\\theta$`,
      `$=2\\cdot ${frT(m, n)}\\cdot ${frT(n * n, S)}=${frT(2 * m * n, S)}$`,
      `$\\cos 2\\theta=2\\cos^2\\theta-1=${frT(2 * n * n, S)}-1=${frT(n * n - m * m, S)}$`,
    ],
    point: `$\\tan\\theta$ だけ分かっているときは、$1+\\tan^2\\theta=\\dfrac{1}{\\cos^2\\theta}$ で $\\cos^2\\theta$ を出すと、2倍角がすぐ計算できる。`,
  };
});

// 1/2 か −1/2 になる角（π/6 単位の分子）
const HALF = { sin: { 1: [1, 5], [-1]: [7, 11] }, cos: { 1: [2, 10], [-1]: [4, 8] } };
add("trig-eq2", "trig", "2次方程式になる三角方程式", 2, (t, F) => {
  const fn = t.pick(["sin", "cos"]), h = t.pick([1, -1]), r2 = t.pick([2, -2, 3, -3]);
  const B = -(h + 2 * r2), C = h * r2, [s1, s2] = HALF[fn][h];
  return {
    q: `$0\\le\\theta<2\\pi$ のとき、方程式 $2\\${fn}^2\\theta${cfn(B, `\\${fn}\\theta`)}${cfn(C, "")}=0$ を解け（小さい順）。`,
    form: `$\\theta=${F.fr(s1, 6)}\\pi,\\ ${F.fr(s2, 6)}\\pi$`,
    steps: [
      `$u=\\${fn}\\theta$ とおくと $-1\\le u\\le 1$。$2u^2${cfn(B, "u")}${cfn(C, "")}=0$`,
      `因数分解：$(2u${h > 0 ? "-" : "+"}1)(u${cfn(-r2, "")})=0$ より $u=${frT(h, 2)},\\ ${r2}$`,
      `$u=${r2}$ は範囲外。$\\${fn}\\theta=${frT(h, 2)}$ を単位円で読むと $\\theta=${piT(s1, 6)},\\ ${piT(s2, 6)}$`,
    ],
    point: `sin（または cos）だけの2次式は、$u=\\sin\\theta$ とおいて2次方程式にする。$-1\\le u\\le 1$ の範囲外の解を捨てるのを忘れない。`,
  };
});

// 値の TeX と、角（π/12 単位）
const VAL = { 1: "\\dfrac{1}{2}", 2: "\\dfrac{\\sqrt{2}}{2}", 3: "\\dfrac{\\sqrt{3}}{2}" };
const ASIN = { 1: 2, 2: 3, 3: 4 };            // sin = √n/2 となる鋭角
const ACOS = { 1: 4, 2: 3, 3: 2 };            // cos = √n/2 となる鋭角
add("trig-ineq", "trig", "三角不等式", 2, (t, F) => {
  const k = t.ri(0, 2), n = t.pick([1, 2, 3]);
  let fn, op, vT, lo, hi;
  if (k === 0) { fn = "sin"; op = ">"; vT = VAL[n]; lo = ASIN[n]; hi = 12 - ASIN[n]; }
  else if (k === 1) { fn = "sin"; op = "<"; vT = `-${VAL[n]}`; lo = 12 + ASIN[n]; hi = 24 - ASIN[n]; }
  else { const neg = t.ri(0, 1) === 1; fn = "cos"; op = "<"; vT = (neg ? "-" : "") + VAL[n]; const c = neg ? 12 - ACOS[n] : ACOS[n]; lo = c; hi = 24 - c; }
  return {
    q: `$0\\le\\theta<2\\pi$ のとき、不等式 $\\${fn}\\theta${op}${vT}$ を解け。`,
    form: `$${F.fr(lo, 12)}\\pi<\\theta<${F.fr(hi, 12)}\\pi$`,
    steps: [
      `まず等号の場合：$\\${fn}\\theta=${vT}$ となるのは $\\theta=${piT(lo, 12)},\\ ${piT(hi, 12)}$`,
      fn === "sin" ? `単位円で、$y$ 座標が $${vT}$ より${op === ">" ? "大きい" : "小さい"}部分を読む` : `単位円で、$x$ 座標が $${vT}$ より小さい部分を読む`,
      `よって $${piT(lo, 12)}<\\theta<${piT(hi, 12)}$`,
    ],
    point: `三角不等式は、まず「=」の角を求め、単位円で sin は $y$ 座標、cos は $x$ 座標の大小を見て範囲を決める。`,
  };
});

add("trig-tanadd", "trig", "tan の加法定理", 2, (t, F) => {
  const a = t.pick([-4, -3, -2, -1, 1, 2, 3, 4]), b = t.pick([-4, -3, -2, -1, 1, 2, 3, 4]);
  need(a !== b && a * b !== 1 && a * b !== -1 && a + b !== 0);
  return {
    q: `$\\tan\\alpha=${a}$、$\\tan\\beta=${b}$ のとき、$\\tan(\\alpha+\\beta)$ と $\\tan(\\alpha-\\beta)$ の値を求めよ。`,
    form: `$\\tan(\\alpha+\\beta)=${F.fr(a + b, 1 - a * b)}$、$\\tan(\\alpha-\\beta)=${F.fr(a - b, 1 + a * b)}$`,
    steps: [
      `加法定理：$\\tan(\\alpha+\\beta)=\\dfrac{\\tan\\alpha+\\tan\\beta}{1-\\tan\\alpha\\tan\\beta}=\\dfrac{${a + b}}{${1 - a * b}}${frT(a + b, 1 - a * b) === `\\dfrac{${a + b}}{${1 - a * b}}` ? "" : `=${frT(a + b, 1 - a * b)}`}$`,
      `$\\tan(\\alpha-\\beta)=\\dfrac{\\tan\\alpha-\\tan\\beta}{1+\\tan\\alpha\\tan\\beta}=\\dfrac{${a - b}}{${1 + a * b}}${frT(a - b, 1 + a * b) === `\\dfrac{${a - b}}{${1 + a * b}}` ? "" : `=${frT(a - b, 1 + a * b)}`}$`,
    ],
    point: `tan の加法定理は分母の符号が逆になる：$+$ のときは $1-\\tan\\alpha\\tan\\beta$、$-$ のときは $1+\\tan\\alpha\\tan\\beta$。2直線のなす角にも使う。`,
  };
});

add("trig-scmax", "trig", "sin＋cos をおきかえる最大・最小", 3, (t, F) => {
  const b = t.pick([1, 2]), sg = t.pick([1, -1]), d = t.pick([-2, 0, 1, 2]);
  const bT = b === 1 ? "" : b;
  return {
    q: `関数 $y=2\\sin\\theta\\cos\\theta${sg > 0 ? "+" : "-"}${bT}(\\sin\\theta+\\cos\\theta)${cfn(d, "")}\\ (0\\le\\theta<2\\pi)$ について、$t=\\sin\\theta+\\cos\\theta$ のとりうる値の範囲と、$y$ の最大値・最小値を求めよ。`,
    form: `$-\\sqrt{${F.n(2)}}\\le t\\le\\sqrt{${F.n(2)}}$、最大値 $${F.n(1 + d)}+${F.rad(b, 2)}$、最小値 $${F.fr(4 * d - 4 - b * b, 4)}$`,
    steps: [
      `$t=\\sqrt{2}\\sin\\left(\\theta+\\dfrac{\\pi}{4}\\right)$ なので $-\\sqrt{2}\\le t\\le\\sqrt{2}$`,
      `$t^2=1+2\\sin\\theta\\cos\\theta$ より $2\\sin\\theta\\cos\\theta=t^2-1$。$y=t^2${sg > 0 ? "+" : "-"}${bT}t${cfn(d - 1, "")}=\\left(t${frS(sg * b, 2)}\\right)^2${frS(4 * d - 4 - b * b, 4)}$`,
      `軸 $t=${frT(-sg * b, 2)}$ は範囲内なので最小値 $${frT(4 * d - 4 - b * b, 4)}$。最大は軸から遠い端 $t=${sg > 0 ? "" : "-"}\\sqrt{2}$ で $${1 + d}+${radT(b, 2)}$`,
    ],
    point: `$\\sin\\theta+\\cos\\theta=t$ とおくと $\\sin\\theta\\cos\\theta=\\dfrac{t^2-1}{2}$。$t$ の範囲（合成で $\\pm\\sqrt{2}$）を必ず先に求める。`,
  };
});

/* 指数・対数 */
add("exp-calc", "exp", "指数の計算", 1, (t, F) => {
  const b = t.pick([2, 3]);
  const term = () => { const k = b === 2 ? t.ri(2, 5) : t.ri(2, 4), qs = [2, 3, 4, 5].filter(q => k % q === 0), q = t.pick(qs.length ? qs : [k]), p = t.pick([-3, -2, -1, 1, 2, 3]); return { A: b ** k, k, p, q, e: k * p / q }; };
  const u = term(), v = term(), div = t.ri(0, 1) === 1; need(u.A !== v.A && gcd(u.p, u.q) === 1 && gcd(v.p, v.q) === 1);
  need(Number.isInteger(u.e) && Number.isInteger(v.e));
  const e = div ? u.e - v.e : u.e + v.e; need(e !== 0 && Math.abs(e) <= 6 && b ** Math.abs(e) <= 729);
  const [N, D] = e > 0 ? [b ** e, 1] : [1, b ** -e];
  const ex = (w) => frT(w.p, w.q).replace(/\\dfrac/g, "\\frac");   // 指数の分数は小さく
  return {
    q: `$${u.A}^{${ex(u)}}${div ? "\\div " : "\\times "}${v.A}^{${ex(v)}}$ を計算せよ。`,
    form: `$${F.fr(N, D)}$`,
    steps: [
      `底をそろえる：$${u.A}=${b}^{${u.k}}$、$${v.A}=${b}^{${v.k}}$`,
      `$${u.A}^{${ex(u)}}=${b}^{${u.e}}$、$${v.A}^{${ex(v)}}=${b}^{${v.e}}$`,
      `指数を${div ? "引く" : "足す"}：$${b}^{${u.e}${div ? "-" : "+"}${par(v.e)}}=${b}^{${e}}=${frT(N, D)}$`,
    ],
    point: `指数の計算は底をそろえるのが基本。$(a^m)^n=a^{mn}$、$a^m\\times a^n=a^{m+n}$、$a^m\\div a^n=a^{m-n}$、$a^{-n}=\\dfrac{1}{a^n}$。`,
  };
});

const OPS = ["<", ">", "\\le", "\\ge"], FLIP = [1, 0, 3, 2];
add("exp-ineq", "exp", "指数不等式", 1, (t, F) => {
  const b = t.pick([2, 3]), k = b === 2 ? t.ri(1, 4) : t.ri(1, 3), s = t.ri(-3, 3), o = t.ri(0, 3), inv = t.ri(0, 1) === 1;
  const v = inv ? -k - s : k - s, oo = inv ? FLIP[o] : o;
  const base = inv ? `\\left(\\dfrac{1}{${b}}\\right)` : `${b}`, ex = poly([1, s]);
  return {
    q: `不等式 $${base}^{${ex}}${OPS[o]} ${b ** k}$ を解け。答えの不等号は選択肢から選べ。`,
    choices: OPS.map(x => `$${x}$`),
    form: `$x$ ${F.ch(oo, 4)} $${F.n(v)}$`,
    steps: [
      inv ? `$\\left(\\dfrac{1}{${b}}\\right)^{${ex}}=${b}^{-(${ex})}$、$${b ** k}=${b}^{${k}}$ と底をそろえる` : `$${b ** k}=${b}^{${k}}$ と底をそろえる`,
      inv ? `底 $${b}>1$ なので、指数の大小は同じ向き：$-(${ex})${OPS[o]}${k}$` : `底 $${b}>1$ なので、指数の大小は同じ向き：$${ex}${OPS[o]}${k}$`,
      inv ? `$-1$ を掛けると不等号の向きが変わる：$${ex}${OPS[oo]}${-k}$、$x${OPS[oo]}${v}$` : `$x${OPS[oo]}${v}$`,
    ],
    point: `底が $1$ より大きいとき大小はそのまま、$0$ と $1$ の間のときは向きが逆になる。$\\left(\\dfrac{1}{a}\\right)^x=a^{-x}$ に直すと安全。`,
  };
});

add("exp-graph", "exp", "指数関数のグラフの平行移動", 1, (t, F) => {
  const b = t.pick([2, 3]), p = t.pick([-2, -1, 1, 2, 3]), q = t.ri(-4, 4); need(q !== 0);
  const [N, D] = p < 0 ? [b ** -p + q, 1] : red(1 + q * b ** p, b ** p);
  return {
    q: `関数 $y=${b}^{x${sgn(-p)}}${cfn(q, "")}$ のグラフは、$y=${b}^x$ のグラフを $x$ 軸方向に $a$、$y$ 軸方向に $c$ だけ平行移動したものである。$a,\\ c$ と、漸近線の方程式、$y$ 軸との交点の $y$ 座標を求めよ。`,
    form: `$a=${F.n(p)}$、$c=${F.n(q)}$、漸近線 $y=${F.n(q)}$、$y$ 座標 $${F.fr(N, D)}$`,
    steps: [
      `$x$ を $x-${par(p)}$ に、$y$ を $y-${par(q)}$ にかえると $y=${b}^x$ になるので、$a=${p}$、$c=${q}$`,
      `$y=${b}^x$ の漸近線 $y=0$（$x$ 軸）も $${q}$ だけずれて $y=${q}$`,
      `$x=0$ を代入：$y=${b}^{${-p}}${cfn(q, "")}=${frT(N, D)}$`,
    ],
    point: `$y=f(x-p)+q$ は $y=f(x)$ を $x$ 方向に $p$、$y$ 方向に $q$ 平行移動したグラフ。かっこの中の符号は逆に読む。`,
  };
});

add("exp-logeq", "exp", "対数方程式と真数条件", 3, (t, F) => {
  const x0 = t.ri(3, 10), i = t.ri(0, 3), j = t.ri(0, 3); need(i !== j);
  const a = x0 - 2 ** i, b = x0 - 2 ** j, k = i + j, x1 = a + b - x0;
  return {
    q: `方程式 $\\log_2(${poly([1, -a])})+\\log_2(${poly([1, -b])})=${k}$ を解け。`,
    form: `$x=${F.n(x0)}$`,
    steps: [
      `真数条件：$${poly([1, -a])}>0$ かつ $${poly([1, -b])}>0$、つまり $x>${Math.max(a, b)}$`,
      `左辺をまとめると $\\log_2(${poly([1, -a])})(${poly([1, -b])})=${k}$ なので $(${poly([1, -a])})(${poly([1, -b])})=${2 ** k}$`,
      `$${poly([1, -(a + b), a * b - 2 ** k])}=0$、$${xm(x0)}${xm(x1)}=0$ より $x=${x0},\\ ${x1}$`,
      `真数条件 $x>${Math.max(a, b)}$ を満たすのは $x=${x0}$`,
    ],
    point: `対数方程式は、最初に真数条件（真数 $>0$）を書いておく。まとめて解いた後、条件に合わない解を必ず捨てる。`,
  };
});

// 12乗した値で比べる：[底, 何乗根]
const ROOTS = [[2, 2], [3, 3], [5, 4], [6, 6], [3, 2], [2, 3], [3, 4], [7, 4], [10, 6], [4, 3], [11, 6], [5, 6]];
const rootT = ([b, m]) => (m === 2 ? `\\sqrt{${b}}` : `\\sqrt[${m}]{${b}}`);
add("exp-compare", "exp", "累乗根の大小", 2, (t, F) => {
  const pick = t.shuffle(ROOTS).slice(0, 3), val = pick.map(([b, m]) => b ** (12 / m));
  need(new Set(val).size === 3);
  const imax = val.indexOf(Math.max(...val)), imin = val.indexOf(Math.min(...val));
  return {
    q: `次の⓪〜②の数のうち、最も大きいものと最も小さいものを選べ。`,
    choices: pick.map(x => `$${rootT(x)}$`),
    form: `最大 ${F.ch(imax, 3)}、最小 ${F.ch(imin, 3)}`,
    steps: [
      `どれも正の数なので、12乗して比べても大小は変わらない（2・3・4・6 の最小公倍数が12）`,
      ...pick.map(([b, m], i) => `${["⓪", "①", "②"][i]}：$\\left(${rootT([b, m])}\\right)^{12}=${b}^{${12 / m}}=${b ** (12 / m)}$`),
      `最大は ${["⓪", "①", "②"][imax]}、最小は ${["⓪", "①", "②"][imin]}`,
    ],
    point: `累乗根の大小は、根号がはずれるように同じ数で累乗して比べる（正の数なら大小関係は保たれる）。`,
  };
});

add("exp-sys", "exp", "対数を含む連立方程式", 2, (t, F) => {
  const i = t.ri(1, 4), j = t.ri(0, 3); need(i > j);
  const x = 2 ** i, y = 2 ** j, s = x + y, k = i + j;
  return {
    q: `連立方程式 $x+y=${s}$、$\\log_2 x+\\log_2 y=${k}$ を解け（$x>y$）。`,
    form: `$x=${F.n(x)}$、$y=${F.n(y)}$`,
    steps: [
      `真数条件 $x>0$、$y>0$。$\\log_2 xy=${k}$ より $xy=${2 ** k}$`,
      `$x,\\ y$ は $t^2-${s}t+${2 ** k}=0$ の2つの解。$(t-${x})(t-${y})=0$`,
      `$x>y$ より $x=${x}$、$y=${y}$（どちらも正）`,
    ],
    point: `和と積が分かれば、2数は2次方程式 $t^2-(\\text{和})t+(\\text{積})=0$ の解。対数は真数条件の確認を忘れずに。`,
  };
});

add("exp-ndigits", "exp", "桁数から n の範囲", 3, (t, F) => {
  const b = t.pick([2, 3]), L = { 2: 0.3010, 3: 0.4771 }[b], tl = Math.log10(b), D = t.ri(10, 40);
  const nmin = Math.ceil((D - 1) / L), nmax = Math.ceil(D / L) - 1; need(nmax > nmin);
  for (let n = nmin - 1; n <= nmax + 1; n++) {
    const ap = n * L, tr = n * tl; need(Math.floor(ap) === Math.floor(tr) && Math.abs(ap - Math.round(ap)) > 0.004);
  }
  return {
    q: `$${b}^n$ が $${D}$ 桁の整数となるような自然数 $n$ の範囲を求めよ。ただし $\\log_{10}${b}=${L}$ とする。`,
    form: `$${F.n(nmin)}\\le n\\le ${F.n(nmax)}$`,
    steps: [
      `$${D}$ 桁 ⇔ $10^{${D - 1}}\\le ${b}^n<10^{${D}}$ ⇔ $${D - 1}\\le n\\log_{10}${b}<${D}$`,
      `$${L}$ で割る：$\\dfrac{${D - 1}}{${L}}\\le n<\\dfrac{${D}}{${L}}$、つまり $${((D - 1) / L).toFixed(2)}\\cdots\\le n<${(D / L).toFixed(2)}\\cdots$`,
      `自然数なので $${nmin}\\le n\\le ${nmax}$`,
    ],
    point: `「$N$ が $k$ 桁」は $10^{k-1}\\le N<10^k$。常用対数をとって $n$ の不等式にし、割り算の結果から整数の範囲を読む。`,
  };
});

/* 微分・積分 */
add("calc-deriv", "calc", "導関数と微分係数", 1, (t, F) => {
  const a = t.pick([1, 2, -1, -2]), b = t.ri(-4, 4), c = t.ri(-6, 6), d = t.ri(-5, 5), k = t.ri(-2, 2); need(b && c);
  const fk = 3 * a * k * k + 2 * b * k + c;
  return {
    q: `$f(x)=${poly([a, b, c, d])}$ のとき、導関数 $f'(x)$ と $f'(${k})$ を求めよ。`,
    form: `$f'(x)=${F.n(3 * a)}x^2${sgnBox(F, 2 * b)}x${sgnBox(F, c)}$、$f'(${k})=${F.n(fk)}$`,
    steps: [
      `$(x^n)'=nx^{n-1}$、定数の微分は $0$`,
      `$f'(x)=${poly([3 * a, 2 * b, c])}$`,
      `$f'(${k})=${3 * a}\\cdot ${par(k)}^2${tm(2 * b, par(k))}${cfn(c, "")}=${fk}$`,
    ],
    point: `多項式は項ごとに微分する。$f'(a)$ は $x=a$ での接線の傾き（微分係数）。`,
  };
});

add("calc-findf", "calc", "導関数から関数を求める", 1, (t, F) => {
  const p = t.pick([1, 2, -1]), q = t.ri(-4, 4), r = t.ri(-5, 5), C = t.ri(-6, 6); need(C !== 0 && (q || r));
  const v = p + q + r + C, f2 = 8 * p + 4 * q + 2 * r + C;
  return {
    q: `$f'(x)=${poly([3 * p, 2 * q, r])}$、$f(1)=${v}$ を満たす関数 $f(x)$ の定数項と、$f(2)$ の値を求めよ。`,
    form: `定数項 $${F.n(C)}$、$f(2)=${F.n(f2)}$`,
    steps: [
      `積分して $f(x)=${poly([p, q, r, 0]) === "0" ? "" : poly([p, q, r, 0])}+C$（$C$ は積分定数）`,
      `$f(1)=${p + q + r}+C=${v}$ より $C=${C}$`,
      `$f(2)=${8 * p}${cfn(4 * q, "")}${cfn(2 * r, "")}${cfn(C, "")}=${f2}$`,
    ],
    point: `導関数から元の関数を求めるのは積分（不定積分）。積分定数 $C$ は、与えられた1つの値から決める。`,
  };
});

add("calc-maxmin", "calc", "区間での最大・最小", 2, (t, F) => {
  const k = t.pick([1, 2]), c = t.ri(-4, 4), s = t.ri(-2 * k - 1, 0), e = t.ri(1, 2 * k + 1); need(s < e);
  const f = (x) => x ** 3 - 3 * k * k * x + c;
  const xs = [s, e, -k, k].filter((x, i, a) => x >= s && x <= e && a.indexOf(x) === i), vs = xs.map(f);
  const M = Math.max(...vs), m = Math.min(...vs); need(vs.filter(v => v === M).length === 1 && vs.filter(v => v === m).length === 1);
  const xM = xs[vs.indexOf(M)], xm0 = xs[vs.indexOf(m)];
  return {
    q: `関数 $f(x)=${poly([1, 0, -3 * k * k, c])}\\ (${s}\\le x\\le ${e})$ の最大値と最小値を求めよ。`,
    form: `最大値 $${F.n(M)}$（$x=${F.n(xM)}$）、最小値 $${F.n(m)}$（$x=${F.n(xm0)}$）`,
    steps: [
      `$f'(x)=${poly([3, 0, -3 * k * k])}=3(x+${k})(x-${k})$。$x=${-k}$ で極大、$x=${k}$ で極小`,
      `区間の端と、区間内の極値を比べる：${xs.map(x => `$f(${x})=${f(x)}$`).join("、")}`,
      `最大値 $${M}$（$x=${xM}$）、最小値 $${m}$（$x=${xm0}$）`,
    ],
    point: `区間つきの最大・最小は「極値」と「区間の両端」の値をすべて比べる。極値が区間の外なら使わない。`,
  };
});

add("calc-roots", "calc", "3次方程式の実数解の個数", 2, (t, F) => {
  const m = t.ri(1, 3), c = t.ri(-5, 5), lo = c - 2 * m ** 3, hi = c + 2 * m ** 3;
  return {
    q: `方程式 $${poly([1, 0, -3 * m * m, c])}=a$ が異なる3つの実数解をもつような定数 $a$ の値の範囲を求めよ。`,
    form: `$${F.n(lo)}<a<${F.n(hi)}$`,
    steps: [
      `$g(x)=${poly([1, 0, -3 * m * m, c])}$ とおく。$g'(x)=3(x+${m})(x-${m})$`,
      `極大値 $g(${-m})=${hi}$、極小値 $g(${m})=${lo}$`,
      `$y=g(x)$ のグラフと直線 $y=a$ が3点で交わる条件は $${lo}<a<${hi}$`,
    ],
    point: `「方程式 $g(x)=a$ の解の個数」は「$y=g(x)$ と $y=a$ の共有点の個数」。文字 $a$ を分離してグラフで考えると速い。`,
  };
});

add("calc-area2", "calc", "2つの放物線で囲む面積", 2, (t, F) => {
  const al = t.ri(-3, 2), be = t.ri(al + 1, 3), p1 = t.ri(-3, 3), q1 = t.ri(-4, 4);
  const p2 = p1 + 2 * (al + be), q2 = q1 - 2 * al * be;
  return {
    q: `2つの放物線 $y=${poly([1, p1, q1])}$、$y=${poly([-1, p2, q2])}$ で囲まれた部分の面積を求めよ。`,
    form: `$${F.fr((be - al) ** 3, 3)}$`,
    steps: [
      `交点：差をとると $2x^2${cfn(-2 * (al + be), "x")}${cfn(2 * al * be, "")}=0$、$2${xm(al)}${xm(be)}=0$ より $x=${al},\\ ${be}$`,
      `$${al}\\le x\\le ${be}$ では $y=${poly([-1, p2, q2])}$ が上。差は $-2${xm(al)}${xm(be)}$`,
      `$S=-2\\displaystyle\\int_{${al}}^{${be}}${xm(al)}${xm(be)}\\,dx$`,
      `$=2\\times\\dfrac{(${be}-${par(al)})^3}{6}=${frT((be - al) ** 3, 3)}$`,
    ],
    point: `2つの放物線の差も2次式なので、$\\displaystyle\\int_\\alpha^\\beta(x-\\alpha)(x-\\beta)dx=-\\dfrac{(\\beta-\\alpha)^3}{6}$ が使える。$x^2$ の係数の差（ここでは2）を掛け忘れない。`,
  };
});

add("calc-intabs", "calc", "絶対値を含む定積分", 3, (t, F) => {
  const a = t.ri(1, 3), b = t.ri(a + 1, 4);
  const N = 2 * a ** 3 + 2 * b ** 3 - 3 * a * b * b;
  return {
    q: `定積分 $\\displaystyle\\int_0^{${b}}|x^2-${a === 1 ? "" : a}x|\\,dx$ を求めよ。`,
    form: `$${F.fr(N, 6)}$`,
    steps: [
      `$x^2-${a === 1 ? "" : a}x=x(x-${a})$ は $0\\le x\\le ${a}$ で $0$ 以下、$${a}\\le x\\le ${b}$ で $0$ 以上`,
      `$\\displaystyle\\int_0^{${a}}(${a === 1 ? "" : a}x-x^2)dx=${frT(a ** 3, 6)}$`,
      `$\\displaystyle\\int_{${a}}^{${b}}(x^2-${a === 1 ? "" : a}x)dx=${frT(2 * b ** 3 - 3 * a * b * b + a ** 3, 6)}$`,
      `合計 $${frT(N, 6)}$`,
    ],
    point: `絶対値の積分は、中身の符号が変わる点で区間を分け、負の部分は $-1$ 倍して積分する。グラフをかくと間違えにくい。`,
  };
});

add("calc-intfunc", "calc", "定積分で表された関数", 3, (t, F) => {
  const a1 = t.ri(-4, 3), a2 = t.ri(a1 + 1, 4); need(a1 && a2 && a1 + a2 !== 0);
  const b = -(a1 + a2), c = a1 * a2;
  return {
    q: `関数 $f(x)$ と定数 $a$ が $\\displaystyle\\int_a^x f(t)\\,dt=${poly([1, b, c])}$ を満たすとき、$f(x)$ と $a$ の値を求めよ（$a$ は小さい順）。`,
    form: `$f(x)=2x${sgnBox(F, b)}$、$a=${F.n(a1)},\\ ${F.n(a2)}$`,
    steps: [
      `両辺を $x$ で微分する：$\\dfrac{d}{dx}\\displaystyle\\int_a^x f(t)\\,dt=f(x)$ より $f(x)=${poly([2, b])}$`,
      `$x=a$ を代入すると左辺は $\\displaystyle\\int_a^a f(t)\\,dt=0$。$a^2${cfn(b, "a")}${cfn(c, "")}=0$`,
      `$(a${cfn(-a1, "")})(a${cfn(-a2, "")})=0$ より $a=${a1},\\ ${a2}$`,
    ],
    point: `$\\displaystyle\\int_a^x f(t)dt$ を含む式は「$x$ で微分すると $f(x)$」「$x=a$ を代入すると $0$」の2つを使う。`,
  };
});

/* 数列 */
add("seq-sigma2", "seq", "Σを n の式で表す", 1, (t, F) => {
  const a = t.pick([4, 6]), b = t.ri(-6, 6), A = a / 2, B = a / 2 + b; need(b !== 0 && Math.abs(B) >= 2);
  const v10 = A * 100 + B * 10;
  return {
    q: `$\\displaystyle\\sum_{k=1}^{n}(${poly([a, b], "k")})$ を $n$ の式で表せ。また、$n=10$ のときの値を求めよ。`,
    form: `$${F.n(A)}n^2${sgnBox(F, B)}n$、$n=10$ のとき $${F.n(v10)}$`,
    steps: [
      `$${a}\\displaystyle\\sum_{k=1}^{n}k${b < 0 ? "-" : "+"}\\sum_{k=1}^{n}${Math.abs(b)}=${a}\\cdot\\dfrac{n(n+1)}{2}${b < 0 ? "-" : "+"}${Math.abs(b) === 1 ? "" : Math.abs(b)}n$`,
      `$=${A}n^2+${A}n${cfn(b, "n")}=${poly([A, B, 0], "n")}$`,
      `$n=10$ を代入：$${A * 100}${cfn(B * 10, "")}=${v10}$`,
    ],
    point: `$\\sum k=\\dfrac{n(n+1)}{2}$、$\\sum c=cn$（定数 $c$ を $n$ 個足す）。定数の Σ を $c$ と書いてしまうミスに注意。`,
  };
});

add("seq-geosum", "seq", "等比数列の和が超えるとき", 2, (t, F) => {
  const a = t.ri(1, 3), r = t.pick([2, 3]), M = t.ri(100, 5000);
  const S = (n) => a * (r ** n - 1) / (r - 1); let n = 1; while (S(n) <= M) n++;
  need(S(n) !== M);
  return {
    q: `初項 $${a}$、公比 $${r}$ の等比数列の、初項から第 $n$ 項までの和が初めて $${M}$ を超えるときの $n$ を求めよ。`,
    form: `$n=${F.n(n)}$`,
    steps: [
      `和 $S_n=${r === 2 ? `${a === 1 ? "" : a}(${r}^n-1)` : `\\dfrac{${a === 1 ? "" : a}(${r}^n-1)}{${r - 1}}`}$。$S_n>${M}$ ⇔ $${r}^n>${frT(M * (r - 1) + a, a)}$`,
      `$${r}^{${n - 1}}=${r ** (n - 1)}$、$${r}^{${n}}=${r ** n}$ なので、初めて超えるのは $n=${n}$`,
      `確かめ：$S_{${n - 1}}=${S(n - 1)}$、$S_{${n}}=${S(n)}$`,
    ],
    point: `等比数列の和の不等式は $r^n$ の不等式に直し、累乗を小さい方から並べて境目を探す。最後に和そのもので確かめると安全。`,
  };
});

add("seq-sumform", "seq", "和から一般項を求める", 2, (t, F) => {
  const p = t.pick([1, 2, 3, -1]), q = t.ri(-5, 5), r = t.ri(-4, 4); need(r !== 0 && q !== p);
  const a1 = p + q + r;
  return {
    q: `数列 $\\{a_n\\}$ の初項から第 $n$ 項までの和 $S_n$ が $S_n=${poly([p, q, r], "n")}$ で表されるとき、$a_1$ と、$n\\ge 2$ のときの $a_n$ を求めよ。`,
    form: `$a_1=${F.n(a1)}$、$n\\ge 2$ のとき $a_n=${F.n(2 * p)}n${sgnBox(F, q - p)}$`,
    steps: [
      `$a_1=S_1=${p}${cfn(q, "")}${cfn(r, "")}=${a1}$`,
      `$n\\ge 2$ のとき $S_{n-1}=${cf1(p, "(n-1)^2")}${cfn(q, "(n-1)")}${cfn(r, "")}$`,
      `$a_n=S_n-S_{n-1}=${poly([2 * p, q - p], "n")}$`,
      `この式に $n=1$ を入れると $${q + p}$ で $a_1$ と${q + p === a1 ? "一致する" : "一致しない（定数項があるため）"}`,
    ],
    point: `$a_n=S_n-S_{n-1}$ が使えるのは $n\\ge 2$ のとき。$a_1=S_1$ は別に求め、$n=1$ でも同じ式になるかを確かめる。`,
  };
});

add("seq-arithmax", "seq", "等差数列の和の最大", 2, (t, F) => {
  const a1 = t.ri(20, 60), d = t.pick([-2, -3, -4, -5, -6, -7]); need(a1 % -d !== 0);
  let N = 1; while (a1 + N * d > 0) N++;
  const aN = a1 + (N - 1) * d, S = N * (a1 + aN) / 2;
  return {
    q: `初項 $${a1}$、公差 $${d}$ の等差数列 $\\{a_n\\}$ について、初項から第 $n$ 項までの和 $S_n$ が最大となる $n$ と、その最大値を求めよ。`,
    form: `$n=${F.n(N)}$、最大値 $${F.n(S)}$`,
    steps: [
      `$a_n=${a1}+(n-1)\\cdot(${d})=${poly([d, a1 - d], "n")}$`,
      `$a_n>0$ ⇔ $n<${frT(a1 - d, -d)}$。$a_{${N}}=${aN}>0$、$a_{${N + 1}}=${aN + d}<0$`,
      `正の項をすべて足したときが最大：$S_{${N}}=\\dfrac{${N}(${a1}+${aN})}{2}=${S}$`,
    ],
    point: `公差が負の等差数列の和は、項が正である間は増え、負になると減る。「$a_n>0$ となる最後の $n$」で最大になる。`,
  };
});

add("seq-recurfrac", "seq", "分数の漸化式（逆数をとる）", 3, (t, F) => {
  const p = t.pick([2, 3, 4]), q = t.ri(2, 6); need(q !== p);
  const c = q - p, d10 = 10 * p + c;
  return {
    q: `$a_1=\\dfrac{1}{${q}}$、$a_{n+1}=\\dfrac{a_n}{${p}a_n+1}$ で定められる数列の一般項と $a_{10}$ を求めよ。`,
    form: `$a_n=\\dfrac{1}{${F.n(p)}n${sgnBox(F, c)}}$、$a_{10}=\\dfrac{1}{${F.n(d10)}}$`,
    steps: [
      `$a_n>0$ なので逆数をとる：$\\dfrac{1}{a_{n+1}}=\\dfrac{${p}a_n+1}{a_n}=\\dfrac{1}{a_n}+${p}$`,
      `$b_n=\\dfrac{1}{a_n}$ とおくと、初項 $${q}$、公差 $${p}$ の等差数列：$b_n=${q}+${p}(n-1)=${poly([p, c], "n")}$`,
      `$a_n=\\dfrac{1}{${poly([p, c], "n")}}$、$a_{10}=\\dfrac{1}{${d10}}$`,
    ],
    point: `$a_{n+1}=\\dfrac{a_n}{pa_n+q}$ の形は逆数をとると1次の漸化式になる。逆数をとる前に $a_n\\neq 0$ を確かめる。`,
  };
});

/* 統計的な推測 */
add("stat-linear", "stat", "aX+b の期待値と標準偏差", 1, (t, F) => {
  const m = t.ri(2, 20), s = t.ri(1, 6), a = t.pick([2, 3, -2, -3, 4, 5]), b = t.ri(-10, 10); need(b !== 0);
  return {
    q: `確率変数 $X$ の期待値が $${m}$、標準偏差が $${s}$ のとき、$Y=${cf1(a, "X")}${cfn(b, "")}$ の期待値・分散・標準偏差を求めよ。`,
    form: `$E(Y)=${F.n(a * m + b)}$、$V(Y)=${F.n(a * a * s * s)}$、$\\sigma(Y)=${F.n(Math.abs(a) * s)}$`,
    steps: [
      `$E(aX+b)=aE(X)+b=${a}\\times ${m}${cfn(b, "")}=${a * m + b}$`,
      `$V(aX+b)=a^2V(X)=${a * a}\\times ${s * s}=${a * a * s * s}$（$b$ は散らばりに関係しない）`,
      `$\\sigma(aX+b)=|a|\\sigma(X)=${Math.abs(a)}\\times ${s}=${Math.abs(a) * s}$`,
    ],
    point: `$aX+b$ の期待値は $aE(X)+b$、分散は $a^2V(X)$、標準偏差は $|a|\\sigma(X)$。定数 $b$ は分散に影響しない。`,
  };
});

add("stat-sample", "stat", "標本平均の期待値と標準偏差", 1, (t, F) => {
  const m = t.ri(30, 80), sg = t.ri(2, 30), n = t.pick([4, 9, 16, 25, 36, 49, 64, 100]), rt = Math.round(Math.sqrt(n));
  return {
    q: `母平均 $${m}$、母標準偏差 $${sg}$ の母集団から大きさ $${n}$ の無作為標本を取り出す。標本平均 $\\overline{X}$ の期待値と標準偏差を求めよ。`,
    form: `$E(\\overline{X})=${F.n(m)}$、$\\sigma(\\overline{X})=${F.fr(sg, rt)}$`,
    steps: [
      `標本平均の期待値は母平均に等しい：$E(\\overline{X})=${m}$`,
      `標準偏差は $\\dfrac{\\sigma}{\\sqrt{n}}=\\dfrac{${sg}}{\\sqrt{${n}}}=\\dfrac{${sg}}{${rt}}${frT(sg, rt) === `\\dfrac{${sg}}{${rt}}` ? "" : `=${frT(sg, rt)}`}$`,
    ],
    point: `標本平均 $\\overline{X}$ は平均 $m$、標準偏差 $\\dfrac{\\sigma}{\\sqrt{n}}$。標本を大きくすると散らばりが小さくなる。`,
  };
});

add("stat-dice", "stat", "点数の期待値と分散", 2, (t, F) => {
  const a = t.ri(1, 5), P = t.ri(1, 10), Q = t.ri(0, 10); need(P !== Q);
  const [En, Ed] = red(a * P + (6 - a) * Q, 6), [E2n, E2d] = red(a * P * P + (6 - a) * Q * Q, 6);
  const Vn = a * (6 - a) * (P - Q) ** 2;
  return {
    q: `1個のさいころを投げ、$${a}$ 以下の目が出たら $${P}$ 点、それ以外なら $${Q}$ 点もらえる。もらえる点数 $X$ の期待値と分散を求めよ。`,
    form: `$E(X)=${F.fr(En, Ed)}$、$V(X)=${F.fr(Vn, 36)}$`,
    steps: [
      `$P(X=${P})=\\dfrac{${a}}{6}$、$P(X=${Q})=\\dfrac{${6 - a}}{6}$`,
      `$E(X)=${P}\\times\\dfrac{${a}}{6}+${Q}\\times\\dfrac{${6 - a}}{6}=${frT(En, Ed)}$`,
      `$E(X^2)=${P * P}\\times\\dfrac{${a}}{6}+${Q * Q}\\times\\dfrac{${6 - a}}{6}=${frT(E2n, E2d)}$`,
      `$V(X)=E(X^2)-\\{E(X)\\}^2=${frT(Vn, 36)}$`,
    ],
    point: `分散は $V(X)=E(X^2)-\\{E(X)\\}^2$ で計算すると速い。まず確率分布の表を作る。`,
  };
});

add("stat-ev", "stat", "取り出す個数の確率分布", 2, (t, F) => {
  const r = t.ri(2, 5), w = t.ri(2, 5), N = r + w, C = N * (N - 1) / 2;
  const E2 = r * w + 2 * r * (r - 1);                     // E(X²)×C
  const Vn = 2 * E2 * N - 4 * r * r * (N - 1), Vd = N * N * (N - 1);   // V = E2/C − (2r/N)²
  return {
    q: `赤玉 $${r}$ 個と白玉 $${w}$ 個が入った袋から、同時に2個取り出す。取り出した赤玉の個数を $X$ とするとき、$P(X=1)$、$X$ の期待値と分散を求めよ。`,
    form: `$P(X=1)=${F.fr(r * w, C)}$、$E(X)=${F.fr(2 * r, N)}$、$V(X)=${F.fr(Vn, Vd)}$`,
    steps: [
      `取り出し方は全部で $\\nCr{${N}}{2}=${C}$ 通り。$P(X=0)=${frT(w * (w - 1) / 2, C)}$、$P(X=1)=${frT(r * w, C)}$、$P(X=2)=${frT(r * (r - 1) / 2, C)}$`,
      `$E(X)=1\\times ${frT(r * w, C)}+2\\times ${frT(r * (r - 1) / 2, C)}=${frT(2 * r, N)}$`,
      `$E(X^2)=1\\times ${frT(r * w, C)}+4\\times ${frT(r * (r - 1) / 2, C)}=${frT(E2, C)}$`,
      `$V(X)=${frT(E2, C)}-\\left(${frT(2 * r, N)}\\right)^2=${frT(Vn, Vd)}$`,
    ],
    point: `確率変数の問題は、まず $X$ のとりうる値と確率の表（確率分布）を作る。確率の合計が $1$ になるか確かめる。`,
  };
});

const PROP = [[50, 100], [50, 400], [20, 100], [20, 400], [10, 100], [10, 900], [80, 100], [80, 400], [90, 100], [90, 900]];
add("stat-propci", "stat", "母比率の信頼区間", 2, (t, F) => {
  const [pc, n] = t.pick(PROP), R = pc / 100, se = Math.sqrt(R * (1 - R) / n), w = Math.round(1.96 * se * 10000) / 10000;
  const lo = Math.round((R - w) * 10000) / 10000, hi = Math.round((R + w) * 10000) / 10000;
  return {
    q: `ある意見について大きさ $${n}$ の無作為標本を調べたところ、賛成の割合は $${R}$ であった。母比率 $p$ に対する信頼度 $95\\%$ の信頼区間を求めよ（小数第4位まで）。`,
    form: `$${F.dec(lo, 4)}\\le p\\le ${F.dec(hi, 4)}$`,
    steps: [
      `標本比率 $R=${R}$。$\\sqrt{\\dfrac{R(1-R)}{n}}=\\sqrt{\\dfrac{${(R * (1 - R)).toFixed(2)}}{${n}}}=${+se.toFixed(4)}$`,
      `$1.96\\times ${+se.toFixed(4)}=${w.toFixed(4)}$`,
      `$${R}-${w.toFixed(4)}\\le p\\le ${R}+${w.toFixed(4)}$ より $${lo.toFixed(4)}\\le p\\le ${hi.toFixed(4)}$`,
    ],
    point: `母比率の95%信頼区間は $R\\pm 1.96\\sqrt{\\dfrac{R(1-R)}{n}}$（$R$ は標本比率）。母平均の区間と形が同じ。`,
  };
});

const TAIL = { 0.5: 0.3085, 1: 0.1587, 1.5: 0.0668, 2: 0.0228 };
add("stat-normal2", "stat", "正規分布で人数を見積もる", 2, (t, F) => {
  const m = t.pick([50, 60, 65, 70]), s = t.pick([4, 6, 8, 10]), z = t.pick([0.5, 1, 1.5, 2]), N = t.pick([500, 1000, 2000]);
  const a = m + z * s, cnt = Math.round(N * TAIL[z] + 1e-9);
  return {
    q: `ある試験の得点 $X$ は正規分布 $N(${m},\\ ${s}^2)$ に従うとする。$${a}$ 点は平均より標準偏差の何倍高いか。また、受験者 $${N}$ 人のうち $${a}$ 点以上の人はおよそ何人か（小数第1位を四捨五入）。ただし ${PHI_TEXT} とする。`,
    form: `$${F.dec(z, 1)}$ 倍、およそ $${F.n(cnt)}$ 人`,
    steps: [
      `$Z=\\dfrac{X-${m}}{${s}}$。$X=${a}$ のとき $Z=\\dfrac{${a - m}}{${s}}=${z}$`,
      `$P(X\\ge ${a})=P(Z\\ge ${z})=0.5-${PHI[z]}=${TAIL[z]}$`,
      `$${N}\\times ${TAIL[z]}=${(N * TAIL[z]).toFixed(1)}$ より、およそ $${cnt}$ 人`,
    ],
    point: `「平均から標準偏差の何倍か」が標準化した値 $Z$。正規分布の表から割合を出し、全体の人数を掛けて見積もる。`,
  };
});

add("stat-density", "stat", "確率密度関数", 3, (t, F) => {
  const k = t.ri(2, 4), c = t.ri(1, k - 1);
  return {
    q: `確率変数 $X$ の確率密度関数が $f(x)=ax\\ (0\\le x\\le ${k})$ で与えられる。定数 $a$、$P(0\\le X\\le ${c})$、$X$ の期待値を求めよ。`,
    form: `$a=${F.fr(2, k * k)}$、$P(0\\le X\\le ${c})=${F.fr(c * c, k * k)}$、$E(X)=${F.fr(2 * k, 3)}$`,
    steps: [
      `全確率は $1$：$\\displaystyle\\int_0^{${k}}ax\\,dx=\\dfrac{${k * k}}{2}a=1$ より $a=${frT(2, k * k)}$`,
      `$P(0\\le X\\le ${c})=\\displaystyle\\int_0^{${c}}${frT(2, k * k)}x\\,dx=${frT(2, k * k)}\\cdot\\dfrac{${c * c}}{2}=${frT(c * c, k * k)}$`,
      `$E(X)=\\displaystyle\\int_0^{${k}}x\\cdot ${frT(2, k * k)}x\\,dx=${frT(2, k * k)}\\cdot\\dfrac{${k ** 3}}{3}=${frT(2 * k, 3)}$`,
    ],
    point: `連続型の確率は面積（積分）。全体の面積が $1$ になることから定数が決まる。期待値は $\\int x f(x)dx$。`,
  };
});

add("stat-test", "stat", "仮説検定（硬貨の偏り）", 3, (t, F) => {
  const n = t.pick([100, 400]), sd = Math.sqrt(n) / 2, sg = t.pick([1, -1]);
  const z10 = n === 100 ? 2 * t.ri(5, 13) : t.ri(10, 26), X = n / 2 + sg * z10 / 10 * sd;
  need(Number.isInteger(X));
  const z = (X - n / 2) / sd, rej = Math.abs(z) >= 1.96 ? 0 : 1;
  return {
    q: `1枚の硬貨を $${n}$ 回投げたところ、表が $${X}$ 回出た。帰無仮説「表の出る確率は $\\dfrac{1}{2}$」を有意水準 $5\\%$ で検定する。$Z=\\dfrac{X-${n / 2}}{${sd}}$ の値を求め、判断を選べ。ただし $|Z|\\ge 1.96$ のとき帰無仮説を棄却する。`,
    choices: ["帰無仮説を棄却する（偏りがあるといえる）", "帰無仮説を棄却しない（偏りがあるとはいえない）"],
    form: `$Z=${F.dec(z, 1)}$、判断 ${F.ch(rej, 2)}`,
    steps: [
      `帰無仮説のもとで表の回数 $X$ は $B\\left(${n},\\ \\dfrac{1}{2}\\right)$。平均 $${n / 2}$、標準偏差 $\\sqrt{${n}\\cdot\\dfrac{1}{2}\\cdot\\dfrac{1}{2}}=${sd}$`,
      `$Z=\\dfrac{${X}-${n / 2}}{${sd}}=${z.toFixed(1)}$`,
      `$|Z|=${Math.abs(z).toFixed(1)}$ は $1.96$ ${rej === 0 ? "以上なので棄却する（偏りがあるといえる）" : "より小さいので棄却しない（偏りがあるとはいえない）"}`,
    ],
    point: `仮説検定は「帰無仮説が正しいとしたら、こんなに珍しいことが起こるか」を調べる。棄却されないときは「差があるとはいえない」で、「差がない」と言い切るわけではない。`,
  };
});

export const COURSE = makeCourse({ key: "math-2b", name: "数学ⅡB", short: "数学ⅡB", fields: FIELDS, levels: LEVELS, types: T });
