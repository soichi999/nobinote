// 毎日の数学ⅡB：共通テスト形式（ア・イ…の枠にマーク）の短い問題。問題文・解説はすべてこのアプリ用に自作。
// 数値は seed（種）から決まるので、まちがえた問は別の数値で出せる。作りは math_kit.js を参照。
import { collector, makeCourse, need, comb, poly, cf1, cfn, xm, sgn, par, frT, frS, radT, sgnBox } from "./math_kit.js";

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

export const COURSE = makeCourse({ key: "math-2b", name: "数学ⅡB", short: "数学ⅡB", fields: FIELDS, levels: LEVELS, types: T });
