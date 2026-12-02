// 毎日の難関大数学：2次試験で差がつく考え方（整数・場合の数・漸化式・微積・図形）の短い問題。
// 問題文・解説はすべてこのアプリ用に自作。数値は seed（種）から決まる。作りは math_kit.js を参照。
import { collector, makeCourse, need, gcd, comb, fact, red, poly, cf1, cfn, xm, par, frT, frS, radT, sgnBox } from "./math_kit.js";

const FIELDS = {
  int: "整数", comb: "場合の数・確率", seq: "数列・漸化式", calc: "微分・積分", geo: "図形・ベクトル", ineq: "不等式・最大最小",
};
const LEVELS = {
  1: { name: "入門", note: "難関大の考え方に慣れる基本問題" },
  2: { name: "標準", note: "2次試験の小問レベル" },
  3: { name: "難関", note: "2次試験の大問の一部・発想が必要な問題" },
};
const { T, add } = collector();

const modpow = (a, n, m) => { let r = 1 % m, b = a % m; while (n > 0) { if (n & 1) r = r * b % m; b = b * b % m; n >>= 1; } return r; };
const order = (a, m) => { let k = 1, v = a % m; while (v !== 1) { v = v * a % m; k++; } return k; };
// 分数の和（[分子, 分母]）
const fadd = ([a, b], [c, d]) => red(a * d + b * c, b * d);

/* ---------- 整数 ---------- */
add("adv-legendre", "int", "n! に含まれる素因数の個数", 1, (t, F) => {
  const zero = t.ri(0, 1) === 1, p = zero ? 5 : t.pick([2, 3, 5, 7]), n = t.ri(30, 300);
  const parts = []; for (let q = p; q <= n; q *= p) parts.push([q, Math.floor(n / q)]);
  const e = parts.reduce((s, [, v]) => s + v, 0);
  return {
    q: zero ? `$${n}!$ を計算すると、末尾に $0$ はいくつ連続して並ぶか。` : `$${n}!$ を素因数分解したとき、素因数 $${p}$ の指数を求めよ。`,
    form: zero ? `$${F.n(e)}$ 個` : `$${F.n(e)}$`,
    steps: [
      zero ? `末尾の $0$ の数は $10=2\\times 5$ の個数。$2$ は $5$ より多いので、素因数 $5$ の個数を数えればよい` : `$1$ から $${n}$ までに、$${p}$ の倍数・$${p}^2$ の倍数・… がいくつあるかを足す`,
      parts.map(([q, v]) => `$\\left\\lfloor\\dfrac{${n}}{${q}}\\right\\rfloor=${v}$`).join("、"),
      `合計 $${parts.map(([, v]) => v).join("+")}=${e}$`,
    ],
    point: `$n!$ の素因数 $p$ の個数は $\\left\\lfloor\\dfrac{n}{p}\\right\\rfloor+\\left\\lfloor\\dfrac{n}{p^2}\\right\\rfloor+\\cdots$（ルジャンドルの公式）。$p^2$ の倍数は2回数える、と考える。`,
  };
});

add("adv-modpow", "int", "累乗の余り（周期）", 1, (t, F) => {
  const m = t.pick([7, 11, 13]), a = t.ri(2, 12), N = t.ri(100, 2026);
  need(gcd(a, m) === 1 && a % m !== 1);
  const k = order(a, m), r = N % k, ans = modpow(a, N, m);
  const list = Array.from({ length: k }, (_, i) => modpow(a, i + 1, m));
  return {
    q: `$${a}^{${N}}$ を $${m}$ で割った余りを求めよ。`,
    form: `$${F.n(ans)}$`,
    steps: [
      `$${a}^1,\\ ${a}^2,\\ \\ldots$ を $${m}$ で割った余り：${list.join("、")}。$${a}^{${k}}\\equiv 1\\pmod{${m}}$ で、周期 $${k}$`,
      `$${N}=${k}\\times ${Math.floor(N / k)}+${r}$ なので $${a}^{${N}}=(${a}^{${k}})^{${Math.floor(N / k)}}\\cdot ${a}^{${r}}\\equiv ${a}^{${r}}$`,
      `$${a}^{${r}}$ を $${m}$ で割った余りは $${ans}$`,
    ],
    point: `累乗の余りは、余りが $1$ に戻る指数（周期）を見つけ、大きな指数を周期で割った余りに直す。`,
  };
});

const MODS = [3, 4, 5, 7, 8, 9, 11];
add("adv-crt", "int", "連立合同式", 1, (t, F) => {
  const m1 = t.pick(MODS), m2 = t.pick(MODS); need(m1 < m2 && gcd(m1, m2) === 1 && m1 * m2 <= 99);
  const r1 = t.ri(1, m1 - 1), r2 = t.ri(1, m2 - 1), M = m1 * m2;
  let x0 = r2; while (x0 % m1 !== r1) x0 += m2;
  const cand = []; for (let x = r2; x <= x0; x += m2) cand.push(x);
  return {
    q: `$${m1}$ で割ると $${r1}$ 余り、$${m2}$ で割ると $${r2}$ 余る正の整数のうち、最小のものを求めよ。また、そのような整数 $x$ をすべて表す式を求めよ（$k$ は0以上の整数）。`,
    form: `最小は $${F.n(x0)}$、$x=${F.n(M)}k+${F.n(x0)}$`,
    steps: [
      `$${m2}$ で割ると $${r2}$ 余る数を小さい順に：${cand.join("、")}`,
      `このうち $${m1}$ で割ると $${r1}$ 余る最初の数は $${x0}$`,
      `$${m1}$ と $${m2}$ は互いに素なので、条件を満たす数は $${M}$ ごとに現れる：$x=${M}k+${x0}$`,
    ],
    point: `割る数が互いに素なら、答えは「最小公倍数ごと」に現れる（中国剰余定理）。大きい方の法で候補を並べると速い。`,
  };
});

add("adv-diophant", "int", "積の形にする不定方程式", 2, (t, F) => {
  const a = t.ri(1, 5), b = t.ri(1, 5), c = t.ri(1, 20), N = c + a * b;
  const sols = [];
  for (let d = -N; d <= N; d++) { if (!d || N % d) continue; const x = b + d, y = a + N / d; if (x > 0 && y > 0) sols.push([x, y]); }
  const divs = []; for (let d = 1; d <= N; d++) if (N % d === 0) divs.push(d);
  const neg = sols.filter(([x]) => x - b < 0);
  return {
    q: `$xy${cfn(-a, "x")}${cfn(-b, "y")}=${c}$ を満たす正の整数の組 $(x,\\ y)$ を考える。左辺を積の形に変形し、組の個数を求めよ。`,
    form: `$(x-${F.n(b)})(y-${F.n(a)})=${F.n(N)}$、組は $${F.n(sols.length)}$ 個`,
    steps: [
      `$xy${cfn(-a, "x")}${cfn(-b, "y")}+${a * b}=${c}+${a * b}$ より $(x-${b})(y-${a})=${N}$`,
      `$x-${b}>-${b}$、$y-${a}>-${a}$。$${N}$ の正の約数は $${divs.join(",\\ ")}$ の $${divs.length}$ 個で、どれも条件を満たす`,
      neg.length ? `両方負の組で条件を満たすのは $${neg.map(([x, y]) => `(${x},\\ ${y})`).join(",\\ ")}$ の $${neg.length}$ 個。合計 $${sols.length}$ 個` : `両方負の組は $x>0$ または $y>0$ を満たさないので無い。合計 $${sols.length}$ 個`,
    ],
    point: `$xy+ax+by$ の形は $(x+b)(y+a)-ab$ と変形して「積＝定数」にする。負の約数の組と、変数の範囲を忘れない。`,
  };
});

add("adv-last2", "int", "下2桁（100で割った余り）", 2, (t, F) => {
  const a = t.pick([3, 7, 9, 11, 13, 17, 19, 21]), N = t.ri(100, 2026);
  const k = order(a, 100), r = N % k, ans = modpow(a, N, 100), s = String(ans).padStart(2, "0");
  const list = Array.from({ length: k }, (_, i) => String(modpow(a, i + 1, 100)).padStart(2, "0"));
  return {
    q: `$${a}^{${N}}$ の下2桁を求めよ。`,
    form: `$${F.box(s[0])}${F.box(s[1])}$`,
    steps: [
      `下2桁は $100$ で割った余り。$${a}^1,\\ ${a}^2,\\ \\ldots$ の下2桁：${list.join("、")}`,
      `$${a}^{${k}}\\equiv 1\\pmod{100}$。$${N}=${k}\\times ${Math.floor(N / k)}+${r}$ より $${a}^{${N}}\\equiv ${a}^{${r}}$`,
      `下2桁は $${s}$`,
    ],
    point: `下2桁は $\\bmod 100$。$1$ に戻る周期を探す（$a^{20}\\equiv 1$ になることが多い）。二項定理 $(10k\\pm 1)^n$ を使う方法もある。`,
  };
});

add("adv-gcd", "int", "最大公約数のとりうる値", 2, (t, F) => {
  const a = t.ri(1, 9), b = t.ri(1, 5), M = a + b * b, n0 = M - b;
  return {
    q: `$n$ を自然数とする。$n^2+${a}$ と $n+${b}$ の最大公約数としてありうる最大の値と、それを与える最小の $n$ を求めよ。`,
    form: `最大の値 $${F.n(M)}$、$n=${F.n(n0)}$`,
    steps: [
      `$n^2+${a}=(n+${b})(n-${b})+${M}$`,
      `ユークリッドの互除法より $\\gcd(n^2+${a},\\ n+${b})=\\gcd(n+${b},\\ ${M})$。これは $${M}$ の約数`,
      `$n+${b}$ が $${M}$ の倍数なら最大公約数は $${M}$。最小の自然数は $n=${M}-${b}=${n0}$`,
    ],
    point: `「$A=BQ+R$ なら $\\gcd(A,\\ B)=\\gcd(B,\\ R)$」で、$n$ を含む式を定数まで下げる。答えは定数の約数にしぼられる。`,
  };
});

add("adv-floor", "int", "ガウス記号の和", 2, (t, F) => {
  const N = t.ri(20, 120), M = Math.floor(Math.sqrt(N));
  let v = 0; for (let k = 1; k <= N; k++) v += Math.floor(Math.sqrt(k));
  const full = Array.from({ length: M - 1 }, (_, i) => (i + 1) * (2 * i + 3)).reduce((s, x) => s + x, 0), rest = N - M * M + 1;
  return {
    q: `$\\displaystyle\\sum_{k=1}^{${N}}\\left\\lfloor\\sqrt{k}\\right\\rfloor$ を求めよ（$\\lfloor x\\rfloor$ は $x$ を超えない最大の整数）。`,
    form: `$${F.n(v)}$`,
    steps: [
      `$\\lfloor\\sqrt{k}\\rfloor=m$ となるのは $m^2\\le k\\le (m+1)^2-1$ の $2m+1$ 個`,
      `$m=1$ から $${M - 1}$ まで：$\\displaystyle\\sum_{m=1}^{${M - 1}}m(2m+1)=${full}$`,
      `$m=${M}$ は $k=${M * M}$ から $${N}$ までの $${rest}$ 個で $${M}\\times ${rest}=${M * rest}$。合計 $${v}$`,
    ],
    point: `ガウス記号の和は「値が同じになる $k$ の範囲」でまとめる。最後のグループが途中で切れることに注意。`,
  };
});

/* ---------- 場合の数・確率 ---------- */
add("adv-surj", "comb", "空き部屋のない分け方", 1, (t, F) => {
  const k = t.ri(2, 4), n = t.ri(k + 1, 7);
  const terms = Array.from({ length: k }, (_, i) => [(-1) ** i * comb(k, i), (k - i) ** n, k - i]);
  const v = terms.reduce((s, [c, p]) => s + c * p, 0);
  const rooms = "ABCD".slice(0, k).split("").join("、");
  return {
    q: `$${n}$ 人を、部屋 ${rooms} の $${k}$ つに分ける。どの部屋にも少なくとも1人入る分け方は何通りか。`,
    form: `$${F.n(v)}$ 通り`,
    steps: [
      `空き部屋があってもよい分け方は $${k}^{${n}}$ 通り`,
      `包除原理：特定の $i$ 部屋が空になる分け方を引いたり足したりする`,
      `$${terms.map(([c, , b], i) => `${i === 0 ? "" : c < 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c) + "\\cdot "}${b}^{${n}}`).join("")}=${v}$`,
    ],
    point: `「どこも空でない」は、全体から「空がある」を包除原理で引く。$k^n-\\nCr{k}{1}(k-1)^n+\\nCr{k}{2}(k-2)^n-\\cdots$`,
  };
});

add("adv-dice-max", "comb", "最大値の確率", 1, (t, F) => {
  const n = t.ri(2, 3), k = t.ri(2, 6), N = k ** n - (k - 1) ** n, D = 6 ** n;
  return {
    q: `さいころを $${n}$ 回投げるとき、出た目の最大値が $${k}$ である確率を求めよ。`,
    form: `$${F.fr(N, D)}$`,
    steps: [
      `最大値が $${k}$ 以下 ⇔ すべての目が $${k}$ 以下：$\\left(\\dfrac{${k}}{6}\\right)^{${n}}$`,
      `最大値が $${k - 1}$ 以下：$\\left(\\dfrac{${k - 1}}{6}\\right)^{${n}}$`,
      `差をとる：$\\dfrac{${k ** n}-${(k - 1) ** n}}{${D}}=${frT(N, D)}$`,
    ],
    point: `「最大値が $k$」は「$k$ 以下」から「$k-1$ 以下」を引く。直接数えるより、もれなく速い。`,
  };
});

add("adv-catalan", "comb", "対角線を越えない経路", 2, (t, F) => {
  const n = t.ri(3, 7), all = comb(2 * n, n), bad = comb(2 * n, n - 1);
  return {
    q: `座標平面で、点 $(0,\\ 0)$ から点 $(${n},\\ ${n})$ まで、$x$ 方向か $y$ 方向に $1$ ずつ進む最短経路を考える。経路の総数と、そのうち $y>x$ となる点を通らないものの数を求めよ。`,
    form: `総数 $${F.n(all)}$、通らないもの $${F.n(all - bad)}$`,
    steps: [
      `総数は $${2 * n}$ 歩から $y$ 方向の $${n}$ 歩を選ぶ：$\\nCr{${2 * n}}{${n}}=${all}$`,
      `$y>x$ の点を通る経路は、直線 $y=x+1$ に初めて触れた点から先を折り返すと、$(${n - 1},\\ ${n + 1})$ への経路と1対1：$\\nCr{${2 * n}}{${n - 1}}=${bad}$`,
      `通らないものは $${all}-${bad}=${all - bad}$`,
    ],
    point: `「線を越えない経路」は、越えたものを鏡に映して（折り返して）数え、全体から引く。答えはカタラン数 $\\dfrac{1}{n+1}\\nCr{2n}{n}$。`,
  };
});

add("adv-bayes", "comb", "条件つき確率（原因の確率）", 2, (t, F) => {
  const p = t.pick([1, 2, 5, 10]), s = t.pick([90, 95, 98]), f = t.pick([2, 5, 10]);
  const N = p * s, D = p * s + (100 - p) * f;
  return {
    q: `ある工場の製品のうち $${p}\\%$ が不良品である。検査機は、不良品を $${s}\\%$ の確率で「不良」と判定し、良品を $${f}\\%$ の確率で誤って「不良」と判定する。「不良」と判定された製品が本当に不良品である確率を求めよ。`,
    form: `$${F.fr(N, D)}$`,
    steps: [
      `製品を $10000$ 個とすると、不良品 $${p * 100}$ 個のうち「不良」判定は $${p * s}$ 個`,
      `良品 $${(100 - p) * 100}$ 個のうち「不良」判定は $${(100 - p) * f}$ 個`,
      `求める確率は $\\dfrac{${N}}{${N}+${(100 - p) * f}}=\\dfrac{${N}}{${D}}${frT(N, D) === `\\dfrac{${N}}{${D}}` ? "" : `=${frT(N, D)}`}$`,
    ],
    point: `$P_B(A)=\\dfrac{P(A\\cap B)}{P(B)}$。具体的な個数（例：$10000$ 個）で考えると、分母の「判定が不良になる全部」を取り違えにくい。`,
  };
});

add("adv-prob-recur", "comb", "確率の漸化式", 3, (t, F) => {
  const q = t.ri(3, 6), a = t.ri(1, q - 1), b = t.ri(1, q - 1); need(a !== b);
  const p2 = [(a - b) * a + b * q, q * q], lim = [b, q - a + b];
  return {
    q: `ロボットが部屋 A と B を1分ごとに移動する。A にいるとき1分後も A にいる確率は $\\dfrac{${a}}{${q}}$、B にいるとき1分後に A にいる確率は $\\dfrac{${b}}{${q}}$ である。最初は A にいる。$n$ 分後に A にいる確率を $p_n$ とするとき、$p_2$ と $\\displaystyle\\lim_{n\\to\\infty}p_n$ を求めよ。`,
    form: `$p_2=${F.fr(...p2)}$、$\\displaystyle\\lim_{n\\to\\infty}p_n=${F.fr(...lim)}$`,
    steps: [
      `$p_{n+1}=\\dfrac{${a}}{${q}}p_n+\\dfrac{${b}}{${q}}(1-p_n)=${frT(a - b, q)}p_n+${frT(b, q)}$、$p_0=1$`,
      `$p_1=${frT(a, q)}$、$p_2=${frT(a - b, q)}\\cdot ${frT(a, q)}+${frT(b, q)}=${frT(...p2)}$`,
      `$\\alpha=${frT(a - b, q)}\\alpha+${frT(b, q)}$ より $\\alpha=${frT(...lim)}$。$p_n-\\alpha=\\left(${frT(a - b, q)}\\right)^n(1-\\alpha)\\to 0$ なので極限は $${frT(...lim)}$`,
    ],
    point: `確率の漸化式は「1回前の状態で場合分け」して立てる。2状態なら $p_{n+1}=rp_n+s$ の形になり、$|r|<1$ なら極限は $\\alpha=r\\alpha+s$ の解。`,
  };
});

add("adv-prob-max", "comb", "確率を最大にする回数", 3, (t, F) => {
  const q = t.pick([4, 6]), k = t.ri(1, 3), m = q * k;
  const what = q === 6 ? `さいころを $n$ 回投げて、1の目がちょうど $${k}$ 回出る確率` : `当たる確率が $\\dfrac{1}{4}$ のくじを $n$ 回引いて（毎回もとに戻す）、ちょうど $${k}$ 回当たる確率`;
  return {
    q: `${what}を $p_n$（$n\\ge ${k}$）とする。$p_n$ が最大となる $n$ をすべて求めよ（小さい順）。`,
    form: `$n=${F.n(m - 1)},\\ ${F.n(m)}$`,
    steps: [
      `$p_n=\\nCr{n}{${k}}\\left(\\dfrac{1}{${q}}\\right)^{${k}}\\left(\\dfrac{${q - 1}}{${q}}\\right)^{n-${k}}$`,
      `比をとる：$\\dfrac{p_{n+1}}{p_n}=\\dfrac{n+1}{n+1-${k}}\\cdot\\dfrac{${q - 1}}{${q}}$`,
      `$\\dfrac{p_{n+1}}{p_n}>1 \\iff ${q - 1}(n+1)>${q}(n+1-${k}) \\iff n+1<${m}$。$n+1=${m}$ のとき比は $1$`,
      `$p_n$ は $n=${m - 1}$ まで増え、$p_{${m - 1}}=p_{${m}}$、そのあと減る。最大は $n=${m - 1},\\ ${m}$`,
    ],
    point: `$n$ を変えたときの確率の最大は「$\\dfrac{p_{n+1}}{p_n}$ と $1$ の大小」で調べる。差より比の方が約分できて楽。`,
  };
});

add("adv-cycle-color", "comb", "輪に並んだ区画の塗り分け", 3, (t, F) => {
  const n = t.ri(4, 7), k = t.ri(3, 4), v = (k - 1) ** n + (n % 2 ? -1 : 1) * (k - 1);
  const c3 = k * (k - 1) * (k - 2);
  return {
    q: `輪の形に並んだ $${n}$ 個の区画（区画どうしは区別する）を、$${k}$ 色のうちのどれかで塗る。隣り合う区画は異なる色にする（使わない色があってもよい）。塗り方は何通りか。`,
    form: `$${F.n(v)}$ 通り`,
    steps: [
      `$m$ 個の輪の塗り方を $c_m$ とする。輪を1か所で切った「1列」の塗り方は $${k}\\cdot ${k - 1}^{m-1}$ 通り`,
      `1列のうち両端が違う色のものが $c_m$、同じ色のものは両端をくっつけると $c_{m-1}$。よって $c_m+c_{m-1}=${k}\\cdot ${k - 1}^{m-1}$、$c_3=${c3}$`,
      `これを解くと $c_m=${k - 1}^m+(-1)^m\\cdot ${k - 1}$。$c_{${n}}=${(k - 1) ** n}${n % 2 ? "-" : "+"}${k - 1}=${v}$`,
    ],
    point: `輪の塗り分けは「1列にして、両端が同じ色の場合を引く」。両端が同じなら1つの区画とみなせて、個数が1つ少ない輪になる。`,
  };
});

/* ---------- 数列・漸化式 ---------- */
add("adv-telescope", "seq", "部分分数分解と和", 2, (t, F) => {
  const kind = t.ri(0, 2), n = t.ri(5, 20);
  let s = [0, 1];
  for (let k = 1; k <= n; k++) s = fadd(s, kind === 0 ? [1, k * (k + 1) * (k + 2)] : kind === 1 ? [1, (2 * k - 1) * (2 * k + 1)] : [1, k * (k + 2)]);
  const q = ["\\dfrac{1}{k(k+1)(k+2)}", "\\dfrac{1}{(2k-1)(2k+1)}", "\\dfrac{1}{k(k+2)}"][kind];
  const st = [
    [`$\\dfrac{1}{k(k+1)(k+2)}=\\dfrac{1}{2}\\left\\{\\dfrac{1}{k(k+1)}-\\dfrac{1}{(k+1)(k+2)}\\right\\}$`, `和をとると中が消えて $\\dfrac{1}{2}\\left\\{\\dfrac{1}{2}-\\dfrac{1}{${(n + 1) * (n + 2)}}\\right\\}=${frT(...s)}$`],
    [`$\\dfrac{1}{(2k-1)(2k+1)}=\\dfrac{1}{2}\\left(\\dfrac{1}{2k-1}-\\dfrac{1}{2k+1}\\right)$`, `和をとると中が消えて $\\dfrac{1}{2}\\left(1-\\dfrac{1}{${2 * n + 1}}\\right)=${frT(...s)}$`],
    [`$\\dfrac{1}{k(k+2)}=\\dfrac{1}{2}\\left(\\dfrac{1}{k}-\\dfrac{1}{k+2}\\right)$`, `2つずれて消えるので、残るのは $\\dfrac{1}{2}\\left(1+\\dfrac{1}{2}-\\dfrac{1}{${n + 1}}-\\dfrac{1}{${n + 2}}\\right)=${frT(...s)}$`],
  ][kind];
  return {
    q: `$\\displaystyle\\sum_{k=1}^{${n}}${q}$ を求めよ。`,
    form: `$${F.fr(...s)}$`,
    steps: st,
    point: `分数の和は「差の形」に分けると、となり合う項が打ち消し合う。何項ずれて消えるかを書き出して確かめる。`,
  };
});

const ROOTS = [[3, 2], [3, -1], [2, -1], [3, -2], [2, -3]];
add("adv-recur2", "seq", "3項間漸化式", 3, (t, F) => {
  const [p, q] = t.pick(ROOTS), A = t.ri(-3, 3), B = t.ri(-3, 3); need(A && B);
  const a1 = A + B, a2 = A * p + B * q, a6 = A * p ** 5 + B * q ** 5;
  return {
    q: `$a_1=${a1}$、$a_2=${a2}$、$a_{n+2}=${cf1(p + q, "a_{n+1}")}${cfn(-p * q, "a_n")}$ で定められる数列の一般項と $a_6$ を求めよ。（一般項は、累乗の底の大きい方を先に書く）`,
    form: `$a_n=${F.n(A)}\\cdot ${F.n(p)}^{n-1}${B < 0 ? "-" : "+"}${F.n(Math.abs(B))}\\cdot(${F.n(q)})^{n-1}$、$a_6=${F.n(a6)}$`,
    steps: [
      `特性方程式 $x^2=${cf1(p + q, "x")}${cfn(-p * q, "")}$ を解くと $x=${p},\\ ${q}$`,
      `一般項は $a_n=\\alpha\\cdot ${p}^{n-1}+\\beta\\cdot(${q})^{n-1}$ とおける。$\\alpha+\\beta=${a1}$、$${p}\\alpha${cfn(q, "\\beta")}=${a2}$`,
      `解くと $\\alpha=${A}$、$\\beta=${B}$。$a_6=${A}\\cdot ${p ** 5}${cfn(B, `\\cdot ${par(q ** 5)}`)}=${a6}$`,
    ],
    point: `$a_{n+2}=pa_{n+1}+qa_n$ は、特性方程式 $x^2=px+q$ の2解 $\\alpha,\\ \\beta$ で $a_n=A\\alpha^{n-1}+B\\beta^{n-1}$ の形。最初の2項で $A,\\ B$ を決める。`,
  };
});

/* ---------- 微分・積分 ---------- */
add("adv-tangent-count", "calc", "3本の接線が引ける条件", 3, (t, F) => {
  const k = t.pick([1, 3, 4]), a = t.pick([-2, -1, 1, 2, 3]);
  const g0 = -k * a, ga = a ** 3 - k * a, lo = Math.min(g0, ga), hi = Math.max(g0, ga);
  return {
    q: `点 $(${a},\\ b)$ から曲線 $y=${poly([1, 0, -k, 0])}$ に、異なる3本の接線が引けるような $b$ の値の範囲を求めよ。`,
    form: `$${F.n(lo)}<b<${F.n(hi)}$`,
    steps: [
      `接点を $(t,\\ ${poly([1, 0, -k, 0], "t")})$ とすると接線は $y=(${poly([3, 0, -k], "t")})x-2t^3$`,
      `$(${a},\\ b)$ を通る：$b=${a}(${poly([3, 0, -k], "t")})-2t^3$、つまり $g(t)=${poly([2, -3 * a, 0, k * a], "t")}+b=0$`,
      `3次関数では接点が違えば接線も違うので、$g(t)=0$ が異なる3つの実数解をもてばよい。$g'(t)=6t(t${cfn(-a, "")})$ より極値は $g(0)=b${cfn(k * a, "")}$、$g(${a})=b${cfn(k * a - a ** 3, "")}$`,
      `$g(0)\\,g(${a})<0$ より $${lo}<b<${hi}$`,
    ],
    point: `「接線の本数＝接点 $t$ の方程式の実数解の個数」（3次関数のとき）。3次方程式が3解 ⇔ 極大値と極小値が異符号。`,
  };
});

add("adv-int-abs", "calc", "絶対値を含む定積分の最小", 3, (t, F) => {
  const m = t.ri(1, 5), N1 = 2 * m ** 3, N2 = m ** 3, g = gcd(gcd(N1, N2), 6), n1 = N1 / g, n2 = N2 / g, d = 6 / g;
  const res = `\\dfrac{${n1}-${n2 === 1 ? "" : n2}\\sqrt{2}}{${d}}`;
  return {
    q: `$0<a<${m}$ とする。$S(a)=\\displaystyle\\int_0^{${m}}|x^2-ax|\\,dx$ を最小にする $a$ の値と、$S(a)$ の最小値を求めよ。`,
    form: `$a=${F.rad(m, 2, 2)}$ のとき最小値 $\\dfrac{${F.n(n1)}-${n2 === 1 ? "" : F.n(n2)}\\sqrt{2}}{${F.n(d)}}$`,
    steps: [
      `$0\\le x\\le a$ で $x^2-ax\\le 0$、$a\\le x\\le ${m}$ で $x^2-ax\\ge 0$`,
      `$S(a)=\\displaystyle\\int_0^a(ax-x^2)dx+\\int_a^{${m}}(x^2-ax)dx=\\dfrac{a^3}{3}-${frT(m * m, 2)}a+${frT(m ** 3, 3)}$`,
      `$S'(a)=a^2-${frT(m * m, 2)}=0$ より $a=${radT(m, 2, 2)}$（前後で $S'$ は負から正）`,
      `代入して最小値 $${res}$`,
    ],
    point: `絶対値の積分は、中身の符号が変わる点で区間を分ける。$a$ の関数になったら、ふつうに微分して増減を調べる。`,
  };
});

/* ---------- 図形・ベクトル ---------- */
const TRIP = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10], [8, 15, 17]];
add("adv-reflect", "geo", "折れ線の最短（折り返し）", 1, (t, F) => {
  const [u, v, w] = t.pick(TRIP), a2 = t.ri(1, v - 1), b2 = v - a2, a1 = t.ri(-3, 3), b1 = a1 + u;
  const [px, pd] = red(a1 * v + u * a2, v);
  return {
    q: `2点 $\\mathrm{A}(${a1},\\ ${a2})$、$\\mathrm{B}(${b1},\\ ${b2})$ と $x$ 軸上の点 P について、$\\mathrm{AP}+\\mathrm{PB}$ の最小値と、そのときの P の $x$ 座標を求めよ。`,
    form: `最小値 $${F.n(w)}$、P の $x$ 座標 $${F.fr(px, pd)}$`,
    steps: [
      `A を $x$ 軸で折り返した点 $\\mathrm{A'}(${a1},\\ ${-a2})$ をとると $\\mathrm{AP}=\\mathrm{A'P}$`,
      `$\\mathrm{AP}+\\mathrm{PB}=\\mathrm{A'P}+\\mathrm{PB}\\ge\\mathrm{A'B}=\\sqrt{${u}^2+${v}^2}=${w}$`,
      `等号は P が線分 A'B 上のとき。A' から B へ $x$ が $${u}$、$y$ が $${v}$ 増えるので、$y=0$ になるのは $x=${a1}+${u}\\cdot\\dfrac{${a2}}{${v}}=${frT(px, pd)}$`,
    ],
    point: `「直線上の点を経由する最短距離」は、片方の点を直線で折り返して一直線にする。`,
  };
});

add("adv-centroid", "geo", "距離の2乗の和の最小", 2, (t, F) => {
  const P = [[t.ri(-4, 5), t.ri(-4, 5)], [t.ri(-4, 5), t.ri(-4, 5)], [t.ri(-4, 5), t.ri(-4, 5)]];
  const Sx = P.reduce((s, p) => s + p[0], 0), Sy = P.reduce((s, p) => s + p[1], 0), Q = P.reduce((s, p) => s + p[0] ** 2 + p[1] ** 2, 0);
  const mn = [3 * Q - Sx * Sx - Sy * Sy, 3]; need(mn[0] > 0 && (Sx % 3 || Sy % 3));
  const nm = ["A", "B", "C"];
  return {
    q: `3点 ${P.map((p, i) => `$\\mathrm{${nm[i]}}(${p[0]},\\ ${p[1]})$`).join("、")} と、平面上を動く点 P について、$\\mathrm{PA}^2+\\mathrm{PB}^2+\\mathrm{PC}^2$ を最小にする P の座標と、その最小値を求めよ。`,
    form: `$\\mathrm{P}(${F.fr(Sx, 3)},\\ ${F.fr(Sy, 3)})$、最小値 $${F.fr(...mn)}$`,
    steps: [
      `$\\mathrm{P}(x,\\ y)$ とすると、和は $3x^2-${par(2 * Sx)}x+3y^2-${par(2 * Sy)}y+${Q}$`,
      `$x,\\ y$ それぞれ平方完成：$x=${frT(Sx, 3)}$、$y=${frT(Sy, 3)}$ で最小（三角形 ABC の重心）`,
      `最小値は $${Q}-\\dfrac{${Sx * Sx}+${Sy * Sy}}{3}=${frT(...mn)}$`,
    ],
    point: `距離の2乗の和は $x$ と $y$ に分かれた2次式。最小になる点は重心。距離そのもの（2乗でない）の和だと話が変わるので注意。`,
  };
});

/* ---------- 不等式・最大最小 ---------- */
add("adv-cauchy", "ineq", "条件つきの最小値", 2, (t, F) => {
  const p = t.ri(1, 5), q = t.ri(1, 5); need(p !== q);
  return {
    q: `正の数 $x,\\ y$ が $x+y=1$ を満たすとき、$\\dfrac{${p * p}}{x}+\\dfrac{${q * q}}{y}$ の最小値と、そのときの $x$ を求めよ。`,
    form: `最小値 $${F.n((p + q) ** 2)}$（$x=${F.fr(p, p + q)}$）`,
    steps: [
      `$\\dfrac{${p * p}}{x}+\\dfrac{${q * q}}{y}=(x+y)\\left(\\dfrac{${p * p}}{x}+\\dfrac{${q * q}}{y}\\right)=${p * p + q * q}+\\dfrac{${p * p}y}{x}+\\dfrac{${q * q}x}{y}$`,
      `相加平均・相乗平均：$\\dfrac{${p * p}y}{x}+\\dfrac{${q * q}x}{y}\\ge 2\\sqrt{${p * p * q * q}}=${2 * p * q}$。よって $\\ge ${(p + q) ** 2}$`,
      `等号は $\\dfrac{${p * p}y}{x}=\\dfrac{${q * q}x}{y}$、つまり $${p}y=${q}x$ のとき。$x+y=1$ と合わせて $x=${frT(p, p + q)}$`,
    ],
    point: `条件 $x+y=1$ を「掛ける1」として使うと、相加・相乗平均が使える形になる。必ず等号が成り立つ $x$ を確かめる。`,
  };
});

add("adv-lattice", "ineq", "格子点の個数", 2, (t, F) => {
  const a = t.ri(2, 3), N = t.ri(10, 40), Y = Math.floor(N / a);
  const v = (Y + 1) * (N + 1) - a * Y * (Y + 1) / 2;
  return {
    q: `$x\\ge 0$、$y\\ge 0$、$x+${a}y\\le ${N}$ を満たす整数の組 $(x,\\ y)$ の個数を求めよ。`,
    form: `$${F.n(v)}$ 個`,
    steps: [
      `$y$ を固定する。$0\\le y\\le ${Y}$ で、$x$ は $0$ から $${N}-${a}y$ までの $${N + 1}-${a}y$ 個`,
      `$\\displaystyle\\sum_{y=0}^{${Y}}(${N + 1}-${a}y)=${N + 1}\\times ${Y + 1}-${a}\\times\\dfrac{${Y}\\cdot ${Y + 1}}{2}=${v}$`,
    ],
    point: `格子点は「1つの文字を固定して、もう一方が何個あるか」を数えて足す。範囲の個数が少ない方の文字を固定すると楽。`,
  };
});

/* ==================== 2026-12 追加分（各分野を14問前後に） ==================== */
const fsub = ([a, b], [c, d]) => red(a * d - b * c, b * d);
const fmul = ([a, b], [c, d]) => red(a * c, b * d);
const fT = (f) => frT(f[0], f[1]);
// 分数の係数つきの項（2つめ以降）：+\dfrac{3}{4}x など
const fTerm = (f, v) => (f[0] === 0 ? "" : (f[0] < 0 ? "-" : "+") + (Math.abs(f[0]) === f[1] && v ? "" : frT(Math.abs(f[0]), f[1])) + v);
const powT = (b, e) => (e === 1 ? `${b}` : `${b}^{${e}}`);
const DERA = [1, 0, 1, 2, 9, 44, 265, 1854];

/* ---------- 整数（追加） ---------- */
add("adv-units-digit", "int", "累乗の一の位", 1, (t, F) => {
  const a = t.pick([2, 3, 4, 7, 8, 9]), N = t.ri(50, 3000);
  const L = [1, 2, 3, 4].map(k => modpow(a, k, 10)), r = (N - 1) % 4 + 1, ans = modpow(a, N, 10);
  need(ans === L[r - 1]);
  return {
    q: `$${a}^{${N}}$ の一の位の数を求めよ。`,
    form: `$${F.n(ans)}$`,
    steps: [
      `一の位だけを追う：$${a}^1,\\ ${a}^2,\\ ${a}^3,\\ ${a}^4$ の一の位は ${L.join("、")}。$${a}^5$ の一の位は $${a}^1$ と同じなので、4つごとにくり返す`,
      `$${N}=4\\times ${Math.floor((N - 1) / 4)}+${r}$ なので、$${a}^{${N}}$ の一の位は $${a}^{${r}}$ と同じ`,
      `一の位は $${ans}$`,
    ],
    point: `一の位は「10で割った余り」。$a^1$ から順に一の位だけを計算すると、短い周期でくり返す（周期は4の約数）。`,
  };
});

const PR = [2, 3, 5, 7];
add("adv-divisors", "int", "約数の個数と総和", 1, (t, F) => {
  const ps = t.shuffle(PR).slice(0, t.ri(2, 3)).sort((a, b) => a - b), es = ps.map((p, i) => t.ri(1, i === 0 ? 4 : 2));
  const n = ps.reduce((s, p, i) => s * p ** es[i], 1); need(n <= 5000);
  const d = es.reduce((s, e) => s * (e + 1), 1), sg = ps.reduce((s, p, i) => s * (p ** (es[i] + 1) - 1) / (p - 1), 1);
  let bd = 0, bs = 0; for (let k = 1; k <= n; k++) if (n % k === 0) { bd++; bs += k; }
  need(bd === d && bs === sg);
  const fac = ps.map((p, i) => powT(p, es[i])).join("\\cdot ");
  return {
    q: `$${n}$ の正の約数の個数と、正の約数の総和を求めよ。`,
    form: `個数 $${F.n(d)}$ 個、総和 $${F.n(sg)}$`,
    steps: [
      `素因数分解：$${n}=${fac}$`,
      `約数は各素因数の指数を $0$ から選ぶので、個数は $${es.map(e => `(${e}+1)`).join("")}=${d}$`,
      `総和は $${ps.map((p, i) => `(${Array.from({ length: es[i] + 1 }, (_, j) => (j === 0 ? "1" : powT(p, j))).join("+")})`).join("")}=${sg}$`,
    ],
    point: `$n=p^aq^b\\cdots$ なら、約数の個数は $(a+1)(b+1)\\cdots$、総和は $(1+p+\\cdots+p^a)(1+q+\\cdots+q^b)\\cdots$（展開すると全部の約数が1回ずつ出る）。`,
  };
});

add("adv-lin-dioph", "int", "1次不定方程式の正の解", 2, (t, F) => {
  const a = t.ri(2, 9), b = t.ri(2, 9), c = t.ri(30, 150); need(gcd(a, b) === 1 && a !== b);
  const sols = []; for (let x = 1; a * x < c; x++) if ((c - a * x) % b === 0) sols.push([x, (c - a * x) / b]);
  need(sols.length >= 1);
  const [x0, y0] = sols[0];
  return {
    q: `$${a}x+${b}y=${c}$ を満たす正の整数の組 $(x,\\ y)$ の個数と、$x$ が最も小さい組を求めよ。`,
    form: `$${F.n(sols.length)}$ 組、$(x,\\ y)=(${F.n(x0)},\\ ${F.n(y0)})$`,
    steps: [
      `$${c}-${a}x$ が $${b}$ の倍数になる最小の正の $x$ を探すと $x=${x0}$、このとき $y=${y0}$`,
      `$${a}(x-${x0})=-${b}(y-${y0})$ で $${a}$ と $${b}$ は互いに素なので、$x=${x0}+${b}k$、$y=${y0}-${a}k$（$k$ は整数）`,
      `$x>0$、$y>0$ より $0\\le k\\le ${sols.length - 1}$ の $${sols.length}$ 組`,
    ],
    point: `$ax+by=c$ は、1組の解を見つけて引き算し「互いに素なら倍数」の形にする。一般解の文字の範囲から個数が出る。`,
  };
});

add("adv-mod-poly", "int", "式の値が倍数になる個数", 2, (t, F) => {
  const m = t.pick([3, 5, 7, 9, 11]), k = t.ri(1, m), N = t.ri(50, 200);
  const rs = []; for (let r = 0; r < m; r++) if ((r * r + r + k) % m === 0) rs.push(r);
  need(rs.length > 0);
  let cnt = 0; for (let n = 1; n <= N; n++) if ((n * n + n + k) % m === 0) cnt++;
  const q = Math.floor(N / m), s = N % m;
  // 1〜N を、m で割った余りで分ける
  const per = rs.length, full = q * per, tail = cnt - full;
  need(tail === rs.filter(r => r >= 1 && r <= s).length);
  return {
    q: `$1\\le n\\le ${N}$ の整数 $n$ のうち、$n^2+n+${k}$ が $${m}$ の倍数になるものはいくつあるか。`,
    form: `$${F.n(cnt)}$ 個`,
    steps: [
      `$n$ を $${m}$ で割った余り $r$ だけで決まる。$r=0,\\ 1,\\ \\ldots,\\ ${m - 1}$ を代入して調べると、条件を満たす余りは ${rs.join("、")}（${per}個）`,
      `$${N}=${m}\\times ${q}+${s}$。余りがひとまわりする ${q} 組で $${q}\\times ${per}=${full}$ 個`,
      s ? `残りの $${N - s + 1}$ 〜 $${N}$ に ${tail} 個。合計 $${cnt}$ 個` : `余りは出ないので、合計 $${cnt}$ 個`,
    ],
    point: `「$f(n)$ が $m$ の倍数か」は $n$ を $m$ で割った余りだけで決まる。余りを全部調べてから、ひとまわりの回数を掛ける。`,
  };
});

add("adv-egypt", "int", "1/x+1/y=1/n の解の個数", 3, (t, F) => {
  const n = t.ri(2, 30);
  let cnt = 0; for (let x = n + 1; x <= n + n * n; x++) if ((n * n) % (x - n) === 0) cnt++;
  let d = 0; for (let k = 1; k <= n * n; k++) if ((n * n) % k === 0) d++;
  need(cnt === d && cnt >= 3);
  return {
    q: `$\\dfrac{1}{x}+\\dfrac{1}{y}=\\dfrac{1}{${n}}$ を満たす正の整数の組 $(x,\\ y)$ の個数と、$x$ の最大値を求めよ。`,
    form: `$${F.n(cnt)}$ 組、$x$ の最大値 $${F.n(n + n * n)}$`,
    steps: [
      `分母を払う：$${n}y+${n}x=xy$、$(x-${n})(y-${n})=${n * n}$`,
      `$\\dfrac{1}{x}<\\dfrac{1}{${n}}$ より $x>${n}$、同様に $y>${n}$。よって $x-${n}$ と $y-${n}$ は $${n * n}$ の正の約数の組`,
      `$${n * n}$ の正の約数は $${cnt}$ 個なので $${cnt}$ 組。$x$ が最大なのは $x-${n}=${n * n}$ のとき $x=${n + n * n}$`,
    ],
    point: `分数の不定方程式は分母を払って「(　)(　)＝定数」に。変数の範囲（ここでは $x,\\ y>n$）を確かめてから約数を数える。`,
  };
});

add("adv-square-val", "int", "平方数になる条件", 3, (t, F) => {
  const a = t.ri(1, 10), b = t.ri(-20, 40), D = a * a - 4 * b; need(D !== 0);
  const sols = []; for (let n = 1; n <= 3000; n++) { const v = n * n + a * n + b; if (v >= 0) { const r = Math.round(Math.sqrt(v)); if (r * r === v) sols.push(n); } }
  need(sols.length >= 1 && sols.length <= 6);
  const mx = Math.max(...sols);
  return {
    q: `$n^2${cfn(a, "n")}${cfn(b, "")}$ が平方数（$0$ も含む）になる自然数 $n$ はいくつあるか。また、その最大値を求めよ。`,
    form: `$${F.n(sols.length)}$ 個、最大値 $${F.n(mx)}$`,
    steps: [
      `$n^2${cfn(a, "n")}${cfn(b, "")}=m^2$（$m\\ge 0$）とおき、4倍して平方完成：$(2n+${a})^2-(2m)^2=${D}$`,
      `$(2n+${a}-2m)(2n+${a}+2m)=${D}$。左の2つのかっこは偶奇が同じで、積が $${D}$ になる組は有限個`,
      `組を調べると $n=$ ${sols.join("、")}。個数 $${sols.length}$、最大値 $${mx}$`,
    ],
    point: `「平方数になる」は $=m^2$ とおき、平方完成して「平方の差＝定数」→「積＝定数」にする。2つの因数の偶奇がそろうことにも注意。`,
  };
});

const MS = [6, 10, 12, 15, 18, 20, 30, 36, 60];
add("adv-gcd-lcm", "int", "最大公約数と最小公倍数", 2, (t, F) => {
  const G = t.ri(2, 12), M = t.pick(MS), L = G * M;
  const pairs = []; for (let x = 1; x * x <= M; x++) if (M % x === 0 && gcd(x, M / x) === 1) pairs.push([G * x, G * M / x]);
  const best = pairs.reduce((s, p) => (p[0] + p[1] < s[0] + s[1] ? p : s));
  let bc = 0; for (let a = G; a <= L; a += G) for (let b = a; b <= L; b += G) if (gcd(a, b) === G && a * b / G === L) bc++;
  need(bc === pairs.length);
  return {
    q: `最大公約数が $${G}$、最小公倍数が $${L}$ である2つの自然数 $a,\\ b$（$a\\le b$）の組の個数と、$a+b$ の最小値を求めよ。`,
    form: `$${F.n(pairs.length)}$ 組、$a+b$ の最小値 $${F.n(best[0] + best[1])}$`,
    steps: [
      `$a=${G}x$、$b=${G}y$（$x,\\ y$ は互いに素、$x\\le y$）とおくと、最小公倍数は $${G}xy=${L}$、$xy=${M}$`,
      `$xy=${M}$ で互いに素な組は ${pairs.map(([p, q]) => `(${p / G}, ${q / G})`).join("、")} の ${pairs.length} 組`,
      `$a+b=${G}(x+y)$ が最小なのは $(a,\\ b)=(${best[0]},\\ ${best[1]})$ のとき $${best[0] + best[1]}$`,
    ],
    point: `最大公約数 $G$ で割った $x,\\ y$ は互いに素、最小公倍数は $Gxy$。「互いに素」を忘れると組を多く数えてしまう。`,
  };
});

/* ---------- 場合の数・確率（追加） ---------- */
add("adv-dice-prod", "comb", "目の積が倍数になる確率", 1, (t, F) => {
  const n = t.ri(2, 3), k = t.pick([3, 4, 6]);
  let c = 0; const all = 6 ** n;
  for (let i = 0; i < all; i++) { let p = 1, x = i; for (let j = 0; j < n; j++) { p *= x % 6 + 1; x = Math.floor(x / 6); } if (p % k === 0) c++; }
  const comp = all - c;
  const how = k === 3 ? `3の倍数でない ⇔ どの目も 1, 2, 4, 5：$4^{${n}}=${comp}$ 通り`
    : k === 6 ? `6の倍数でない ⇔「偶数の目がない」か「3の倍数の目がない」：$3^{${n}}+4^{${n}}-2^{${n}}=${comp}$ 通り`
      : `4の倍数でない ⇔「全部奇数」か「2か6がちょうど1個で残りは奇数」：$3^{${n}}+${n}\\cdot 2\\cdot 3^{${n - 1}}=${comp}$ 通り`;
  return {
    q: `さいころを $${n}$ 個投げるとき、出た目の積が $${k}$ の倍数になる確率を求めよ。`,
    form: `$${F.fr(c, all)}$`,
    steps: [`余事象を考える。全部で $6^{${n}}=${all}$ 通り`, how, `求める確率は $1-\\dfrac{${comp}}{${all}}=${frT(c, all)}$`],
    point: `「積が倍数」は、倍数にならない場合（余事象）の方が数えやすい。4の倍数は「2の因数が2個以上」と考える。`,
  };
});

add("adv-nonadj", "comb", "隣り合わない並べ方", 1, (t, F) => {
  const n = t.ri(3, 5), m = t.ri(2, n + 1), P = fact(n + 1) / fact(n + 1 - m), v = fact(n) * P;
  return {
    q: `男子 $${n}$ 人と女子 $${m}$ 人が1列に並ぶとき、女子どうしが隣り合わない並び方は何通りか。`,
    form: `$${F.n(v)}$ 通り`,
    steps: [
      `まず男子 $${n}$ 人を並べる：$${n}!=${fact(n)}$ 通り`,
      `男子の間と両端の $${n + 1}$ か所から $${m}$ か所を選んで女子を1人ずつ並べる：$${n + 1}\\cdot\\cdots\\cdot ${n + 2 - m}=${P}$ 通り`,
      `$${fact(n)}\\times ${P}=${v}$ 通り`,
    ],
    point: `「隣り合わない」は、ほかの人を先に並べて、その間（すき間）に入れる。すき間は人数＋1か所。`,
  };
});

add("adv-bounded", "comb", "上限つきの分け方", 2, (t, F) => {
  const k = t.ri(3, 4), c = t.ri(2, 5), n = t.ri(c + 1, k * c - 1);
  let cnt = 0; const rec = (i, s) => { if (i === k) { if (s === n) cnt++; return; } for (let x = 0; x <= c && s + x <= n; x++) rec(i + 1, s + x); }; rec(0, 0);
  const terms = []; for (let i = 0; i <= k && n - i * (c + 1) >= 0; i++) terms.push([(-1) ** i * comb(k, i), comb(n - i * (c + 1) + k - 1, k - 1)]);
  need(terms.reduce((s, [a, b]) => s + a * b, 0) === cnt && terms.length >= 2);
  const boxes = "ABCD".slice(0, k).split("").join("、");
  return {
    q: `区別のない $${n}$ 個の玉を、箱 ${boxes} に入れる。どの箱にも $${c}$ 個までしか入らないとき、入れ方は何通りか（空の箱があってもよい）。`,
    form: `$${F.n(cnt)}$ 通り`,
    steps: [
      `上限なしなら、$${n}$ 個と仕切り $${k - 1}$ 本の並べ方で $\\nCr{${n + k - 1}}{${k - 1}}=${terms[0][1]}$ 通り`,
      `$${c + 1}$ 個以上入る箱がある場合を包除原理で引く（その箱に先に $${c + 1}$ 個入れておく）`,
      `$${terms.map(([a, b], i) => `${i === 0 ? "" : a < 0 ? "-" : "+"}${Math.abs(a) === 1 ? "" : Math.abs(a) + "\\cdot "}${b}`).join("")}=${cnt}$ 通り`,
    ],
    point: `上限つきの重複組合せは「上限をこえる箱」を包除原理で引く。こえた箱には先に (上限＋1) 個入れておくと数えやすい。`,
  };
});

add("adv-exp-max", "comb", "最大値の期待値", 2, (t, F) => {
  const n = t.ri(2, 3), s = t.pick([4, 6]);
  const pw = Array.from({ length: s }, (_, j) => j ** n), sumPw = pw.reduce((a, b) => a + b, 0), D = s ** n;
  const E = red(s * D - sumPw, D);
  let bn = 0; for (let i = 0; i < D; i++) { let m = 0, x = i; for (let j = 0; j < n; j++) { m = Math.max(m, x % s + 1); x = Math.floor(x / s); } bn += m; }
  need(E[0] * D === bn * E[1]);
  return {
    q: `$1$ から $${s}$ までの目が等しい確率で出るさいころを $${n}$ 回投げる。出た目の最大値の期待値を求めよ。`,
    form: `$${F.fr(...E)}$`,
    steps: [
      `最大値を $X$ とすると $E(X)=\\displaystyle\\sum_{k=1}^{${s}}P(X\\ge k)$（$X\\ge k$ の回数を足すと $X$ になる）`,
      `$P(X\\ge k)=1-\\left(\\dfrac{k-1}{${s}}\\right)^{${n}}$ なので $E(X)=${s}-\\dfrac{${pw.join("+")}}{${D}}$`,
      `$=${s}-\\dfrac{${sumPw}}{${D}}=${fT(E)}$`,
    ],
    point: `値が $1,\\ 2,\\ \\ldots$ の確率変数は $E(X)=\\sum P(X\\ge k)$ で計算できる。最大値は「$k$ 以上」の確率が出しやすい。`,
  };
});

add("adv-walk", "comb", "数直線上のランダムウォーク", 2, (t, F) => {
  const coin = t.ri(0, 1) === 1, n = t.ri(4, 8), up = t.ri(0, n), k = 2 * up - n;
  const [pa, pb] = coin ? [1, 2] : [1, 3];
  const N = comb(n, up) * pa ** up * (pb - pa) ** (n - up), D = pb ** n;
  const rule = coin ? `硬貨を投げて表なら $+1$、裏なら $-1$ 動く` : `さいころを投げて1か2の目なら $+1$、それ以外なら $-1$ 動く`;
  return {
    q: `数直線上の原点に点 P がある。${rule}。これを $${n}$ 回くり返したとき、P が $x=${k}$ にある確率を求めよ。`,
    form: `$${F.fr(N, D)}$`,
    steps: [
      `$+1$ が $a$ 回、$-1$ が $b$ 回とすると $a+b=${n}$、$a-b=${k}$ より $a=${up}$、$b=${n - up}$`,
      `どの回に $+1$ が出るかで $\\nCr{${n}}{${up}}=${comb(n, up)}$ 通り。確率は $${comb(n, up)}\\left(\\dfrac{${pa}}{${pb}}\\right)^{${up}}\\left(\\dfrac{${pb - pa}}{${pb}}\\right)^{${n - up}}=${frT(N, D)}$`,
    ],
    point: `ランダムウォークは「$+1$ の回数」を連立方程式で決め、反復試行の確率 $\\nCr{n}{a}p^aq^{n-a}$ にする。偶奇が合わない位置には行けない。`,
  };
});

add("adv-three-players", "comb", "3人で順番に行う試行", 3, (t, F) => {
  const [a, b] = t.pick([[1, 2], [1, 3], [1, 4], [2, 5], [1, 6], [2, 3]]), c = b - a;
  const den = b ** 3 - c ** 3, PA = red(a * b * b, den), PC = red(a * c * c, den);
  return {
    q: `A, B, C の3人がこの順に、1回で成功する確率が $\\dfrac{${a}}{${b}}$ の試行を1回ずつ行い、最初に成功した人を勝ちとする（だれかが勝つまでくり返す）。A が勝つ確率と C が勝つ確率を求めよ。`,
    form: `A：$${F.fr(...PA)}$、C：$${F.fr(...PC)}$`,
    steps: [
      `成功 $p=\\dfrac{${a}}{${b}}$、失敗 $q=\\dfrac{${c}}{${b}}$。A が勝つのは1巡目・2巡目・…の1人目で成功：$p+q^3p+q^6p+\\cdots=\\dfrac{p}{1-q^3}$`,
      `$\\dfrac{p}{1-q^3}=\\dfrac{${a}/${b}}{1-${c ** 3}/${b ** 3}}=${fT(PA)}$`,
      `C は A・B が失敗したあとなので $\\dfrac{q^2p}{1-q^3}=${fT(PC)}$`,
    ],
    point: `「勝つまでくり返す」は無限等比級数。1巡（3人とも失敗）で $q^3$ 倍になるので、和は $\\dfrac{\\text{1巡目で勝つ確率}}{1-q^3}$。`,
  };
});

add("adv-fixed-points", "comb", "ちょうど k 人が自分のものを受け取る", 3, (t, F) => {
  const n = t.ri(4, 7), k = t.ri(0, n - 2), v = comb(n, k) * DERA[n - k], P = red(v, fact(n));
  return {
    q: `$${n}$ 人がプレゼントを1つずつ持ち寄り、くじで1つずつ受け取る。自分のプレゼントを受け取る人がちょうど $${k}$ 人になる受け取り方の数と、その確率を求めよ。`,
    form: `$${F.n(v)}$ 通り、確率 $${F.fr(...P)}$`,
    steps: [
      `自分のものを受け取る $${k}$ 人を選ぶ：$\\nCr{${n}}{${k}}=${comb(n, k)}$ 通り`,
      `残りの $${n - k}$ 人は全員が自分以外を受け取る（完全順列）：$${DERA[n - k]}$ 通り（完全順列の数は $1,\\ 0,\\ 1,\\ 2,\\ 9,\\ 44,\\ 265,\\ \\ldots$）`,
      `$${comb(n, k)}\\times ${DERA[n - k]}=${v}$ 通り。確率は $\\dfrac{${v}}{${n}!}=${fT(P)}$`,
    ],
    point: `「ちょうど $k$ 個が一致」は「一致する $k$ 個を選ぶ」×「残りは完全順列」。完全順列の数 $W_n$ は $W_n=(n-1)(W_{n-1}+W_{n-2})$ で作れる。`,
  };
});

/* ---------- 数列・漸化式（追加） ---------- */
add("adv-sum-kk1", "seq", "連続する整数の積の和", 1, (t, F) => {
  const three = t.ri(0, 1) === 1, n = three ? t.ri(5, 15) : t.ri(5, 30);
  const v = three ? n * (n + 1) * (n + 2) * (n + 3) / 4 : n * (n + 1) * (n + 2) / 3;
  let b = 0; for (let k = 1; k <= n; k++) b += three ? k * (k + 1) * (k + 2) : k * (k + 1); need(b === v);
  return {
    q: `$\\displaystyle\\sum_{k=1}^{${n}}${three ? "k(k+1)(k+2)" : "k(k+1)"}$ を求めよ。`,
    form: `$${F.n(v)}$`,
    steps: three ? [
      `$k(k+1)(k+2)=\\dfrac{1}{4}\\{k(k+1)(k+2)(k+3)-(k-1)k(k+1)(k+2)\\}$`,
      `足すと中が消えて $\\dfrac{1}{4}\\cdot ${n}\\cdot ${n + 1}\\cdot ${n + 2}\\cdot ${n + 3}=${v}$`,
    ] : [
      `$k(k+1)=\\dfrac{1}{3}\\{k(k+1)(k+2)-(k-1)k(k+1)\\}$`,
      `足すと中が消えて $\\dfrac{1}{3}\\cdot ${n}\\cdot ${n + 1}\\cdot ${n + 2}=${v}$`,
    ],
    point: `連続する整数の積は「1つ多い積の差」に分けると打ち消し合う。$\\sum k(k+1)=\\dfrac{n(n+1)(n+2)}{3}$。`,
  };
});

add("adv-sn-an", "seq", "和から一般項", 1, (t, F) => {
  const a = t.ri(1, 4), b = t.ri(-5, 5), c = t.ri(-5, 5); need(c !== 0 && b - a !== 0);
  const a1 = a + b + c;
  return {
    q: `数列 $\\{a_n\\}$ の初項から第 $n$ 項までの和が $S_n=${poly([a, b, c], "n")}$ である。$a_1$ と、$n\\ge 2$ のときの $a_n$ を求めよ。`,
    form: `$a_1=${F.n(a1)}$、$a_n=${F.n(2 * a)}n${sgnBox(F, b - a)}$`,
    steps: [
      `$a_1=S_1=${a}${cfn(b, "")}${cfn(c, "")}=${a1}$`,
      `$n\\ge 2$ のとき $a_n=S_n-S_{n-1}=${poly([a, b, c], "n")}-\\{${a === 1 ? "" : a}(n-1)^2${cfn(b, "(n-1)")}${cfn(c, "")}\\}$`,
      `$=${poly([2 * a, b - a], "n")}$。$n=1$ を代入すると $${2 * a + b - a}$ で $a_1$ と${a1 === a + b ? "一致する" : "一致しない（定数項があるため）"}`,
    ],
    point: `$a_n=S_n-S_{n-1}$ は $n\\ge 2$ のときだけ。$a_1=S_1$ は別に求め、式が $n=1$ でも成り立つかを確かめる。`,
  };
});

add("adv-recip-recur", "seq", "逆数をとる漸化式", 2, (t, F) => {
  const u = t.ri(1, 5), p = t.ri(1, 4), N = t.ri(5, 20); need(u !== p);
  const a1T = u === 1 ? "1" : `\\dfrac{1}{${u}}`;
  return {
    q: `$a_1=${a1T}$、$a_{n+1}=\\dfrac{a_n}{${p}a_n+1}$ で定められる数列について、$\\dfrac{1}{a_n}$ を $n$ の式で表し、$a_{${N}}$ を求めよ。`,
    form: `$\\dfrac{1}{a_n}=${F.n(p)}n${sgnBox(F, u - p)}$、$a_{${N}}=${F.fr(1, u + p * (N - 1))}$`,
    steps: [
      `両辺の逆数をとる：$\\dfrac{1}{a_{n+1}}=\\dfrac{${p}a_n+1}{a_n}=\\dfrac{1}{a_n}+${p}$`,
      `$\\left\\{\\dfrac{1}{a_n}\\right\\}$ は初項 $${u}$、公差 $${p}$ の等差数列：$\\dfrac{1}{a_n}=${u}+${p}(n-1)=${poly([p, u - p], "n")}$`,
      `$a_{${N}}=\\dfrac{1}{${u + p * (N - 1)}}$`,
    ],
    point: `分数の形の漸化式は逆数をとると、等差数列や $a_{n+1}=pa_n+q$ の形になることが多い。`,
  };
});

add("adv-recur-pow", "seq", "a(n+1)=ra(n)+r^(n+1)", 2, (t, F) => {
  const r = t.pick([2, 3]), s = t.ri(-3, 3); need(s - 1 !== 0);
  const a1 = s * r, a4 = (3 + s) * r ** 4;
  return {
    q: `$a_1=${a1}$、$a_{n+1}=${r}a_n+${r}^{n+1}$ で定められる数列の一般項と $a_4$ を求めよ。`,
    form: `$a_n=(n${sgnBox(F, s - 1)})\\cdot ${r}^n$、$a_4=${F.n(a4)}$`,
    steps: [
      `両辺を $${r}^{n+1}$ で割る：$\\dfrac{a_{n+1}}{${r}^{n+1}}=\\dfrac{a_n}{${r}^n}+1$`,
      `$b_n=\\dfrac{a_n}{${r}^n}$ は初項 $\\dfrac{${a1}}{${r}}=${s}$、公差 $1$ の等差数列：$b_n=n${cfn(s - 1, "")}$`,
      `$a_n=(n${cfn(s - 1, "")})\\cdot ${r}^n$。$a_4=${3 + s}\\cdot ${r ** 4}=${a4}$`,
    ],
    point: `$a_{n+1}=ra_n+r^{n+1}$ は両辺を $r^{n+1}$ で割ると等差数列になる。$r^n$ の部分を「割ってそろえる」のがコツ。`,
  };
});

add("adv-fib-mod", "seq", "フィボナッチ数列の余り", 2, (t, F) => {
  const m = t.pick([3, 4, 5, 7, 8]), N = t.ri(50, 500);
  const fib = [0, 1, 1]; let P = 0;
  for (let i = 3; i < 200; i++) { fib.push((fib[i - 1] + fib[i - 2]) % m); if (!P && fib[i] === 1 && fib[i - 1] === 0) P = i - 1; }
  need(P > 0);
  const r = N % P === 0 ? P : N % P, ans = fib[r] % m;
  let x = 1, y = 1; for (let i = 3; i <= N; i++) [x, y] = [y, (x + y) % m]; need((N <= 2 ? 1 : y) === ans);
  return {
    q: `$a_1=a_2=1$、$a_{n+2}=a_{n+1}+a_n$ で定められる数列について、$a_{${N}}$ を $${m}$ で割った余りを求めよ。`,
    form: `$${F.n(ans)}$`,
    steps: [
      `余りだけで漸化式を計算できる。$a_1,\\ a_2,\\ \\ldots$ を $${m}$ で割った余り：${fib.slice(1, P + 3).join("、")}`,
      `$a_{${P + 1}},\\ a_{${P + 2}}$ の余りが $1,\\ 1$ に戻るので、周期 $${P}$`,
      `$${N}=${P}\\times ${Math.floor((N - 1) / P)}+${r}$ より、$a_{${N}}$ の余りは $a_{${r}}$ と同じ $${ans}$`,
    ],
    point: `隣り合う2項の余りの組が最初と同じになれば、そこから先はくり返す。余りだけで計算すると数が大きくならない。`,
  };
});

const STEPS = [[1, 2], [1, 2, 3], [1, 3], [2, 3]];
add("adv-stairs", "seq", "階段の上り方（漸化式）", 2, (t, F) => {
  const S = t.pick(STEPS), n = t.ri(6, 12);
  const c = [1]; for (let i = 1; i <= n; i++) c.push(S.reduce((s, k) => s + (i - k >= 0 ? c[i - k] : 0), 0));
  need(c[n] > 0);
  return {
    q: `$${n}$ 段の階段を、1回に ${S.join("段か")}段 ずつ上る。上り方は何通りか。`,
    form: `$${F.n(c[n])}$ 通り`,
    steps: [
      `$k$ 段の上り方を $c_k$ とする。最後の1回で何段上ったかで分けると $c_k=${S.map(s => `c_{k-${s}}`).join("+")}$（$c_0=1$、負の番号は $0$）`,
      `$c_1$ から順に：${c.slice(1).join("、")}`,
      `$c_{${n}}=${c[n]}$ 通り`,
    ],
    point: `「最後の1手」で場合分けすると漸化式が立つ。小さい段数から表にして順に計算する。`,
  };
});

add("adv-conj-pow", "seq", "(p+q√d)^n の係数", 3, (t, F) => {
  const d = t.pick([2, 3, 5]), p = t.ri(1, 2), q = t.ri(1, 2), N = t.ri(3, 5);
  let a = 1, b = 0; for (let i = 0; i < N; i++) [a, b] = [p * a + d * q * b, q * a + p * b];
  const nm = (p * p - d * q * q) ** N; need(a * a - d * b * b === nm && Math.abs(a) <= 5000);
  const base = `${p}+${q === 1 ? "" : q}\\sqrt{${d}}`;
  return {
    q: `$(${base})^{${N}}=a+b\\sqrt{${d}}$（$a,\\ b$ は整数）とする。$a,\\ b$ と $a^2-${d}b^2$ の値を求めよ。`,
    form: `$a=${F.n(a)}$、$b=${F.n(b)}$、$a^2-${d}b^2=${F.n(nm)}$`,
    steps: [
      `$(${base})^n=a_n+b_n\\sqrt{${d}}$ とおくと、もう1回掛けて $a_{n+1}=${p}a_n+${d * q}b_n$、$b_{n+1}=${q}a_n+${p}b_n$`,
      `$a_1=${p},\\ b_1=${q}$ から順に計算して $a_{${N}}=${a}$、$b_{${N}}=${b}$`,
      `共役 $(${p}-${q === 1 ? "" : q}\\sqrt{${d}})^{${N}}=a-b\\sqrt{${d}}$ と掛けると $a^2-${d}b^2=(${p * p}-${d * q * q})^{${N}}=${nm}$`,
    ],
    point: `$(p+q\\sqrt{d})^n$ は連立漸化式で計算できる。共役な数との積を使うと $a^2-db^2$ が一気に求まる（検算にも使える）。`,
  };
});

add("adv-floor-log", "seq", "log の整数部分の和", 3, (t, F) => {
  const N = t.ri(20, 200), M = Math.floor(Math.log2(N));
  let v = 0; for (let k = 1; k <= N; k++) v += Math.floor(Math.log2(k) + 1e-12);
  let full = 0; for (let m = 1; m < M; m++) full += m * 2 ** m;
  const rest = N - 2 ** M + 1; need(full + M * rest === v);
  return {
    q: `$\\displaystyle\\sum_{k=1}^{${N}}\\lfloor\\log_2 k\\rfloor$ を求めよ（$\\lfloor x\\rfloor$ は $x$ を超えない最大の整数）。`,
    form: `$${F.n(v)}$`,
    steps: [
      `$\\lfloor\\log_2 k\\rfloor=m$ ⇔ $2^m\\le k\\le 2^{m+1}-1$。この $k$ は $2^m$ 個`,
      `$m=1$ から $${M - 1}$ まで：$\\displaystyle\\sum_{m=1}^{${M - 1}}m\\cdot 2^m=${full}$`,
      `$m=${M}$ は $k=${2 ** M}$ 〜 $${N}$ の $${rest}$ 個で $${M * rest}$。合計 $${v}$`,
    ],
    point: `ガウス記号の和は「値ごとにまとめる」。$\\sum m\\cdot 2^m$ は $(m-1)2^{m+1}+2$ の形（S−2S）で計算できる。`,
  };
});

add("adv-root-telescope", "seq", "有理化で消える和", 1, (t, F) => {
  const m = t.ri(3, 12), n = m * m - 1;
  return {
    q: `$\\displaystyle\\sum_{k=1}^{${n}}\\dfrac{1}{\\sqrt{k}+\\sqrt{k+1}}$ を求めよ。`,
    form: `$${F.n(m - 1)}$`,
    steps: [
      `分母を有理化：$\\dfrac{1}{\\sqrt{k}+\\sqrt{k+1}}=\\sqrt{k+1}-\\sqrt{k}$`,
      `足すと中が消えて $\\sqrt{${n + 1}}-\\sqrt{1}=${m}-1=${m - 1}$`,
    ],
    point: `根号の差の形にすると、となり合う項が打ち消し合う（望遠鏡和）。`,
  };
});

add("adv-root-floor", "seq", "和の整数部分（はさみうち）", 3, (t, F) => {
  const m = t.ri(10, 60), n = m * m;
  let S = 0; for (let k = 1; k <= n; k++) S += 1 / Math.sqrt(k);
  need(Math.floor(S) === 2 * m - 2);
  return {
    q: `$S=\\displaystyle\\sum_{k=1}^{${n}}\\dfrac{1}{\\sqrt{k}}$ の整数部分を求めよ。`,
    form: `$${F.n(2 * m - 2)}$`,
    steps: [
      `$\\dfrac{1}{\\sqrt{k}}>\\dfrac{2}{\\sqrt{k}+\\sqrt{k+1}}=2(\\sqrt{k+1}-\\sqrt{k})$ を足して $S>2(\\sqrt{${n + 1}}-1)>2\\cdot ${m}-2=${2 * m - 2}$`,
      `$k\\ge 2$ で $\\dfrac{1}{\\sqrt{k}}<2(\\sqrt{k}-\\sqrt{k-1})$。$k=2$ から足して $S<1+2(\\sqrt{${n}}-1)=${2 * m - 1}$`,
      `$${2 * m - 2}<S<${2 * m - 1}$ なので整数部分は $${2 * m - 2}$`,
    ],
    point: `計算できない和は、望遠鏡和になる式で上下からはさむ。$\\dfrac{1}{\\sqrt{k}}$ は $2(\\sqrt{k+1}-\\sqrt{k})$ と $2(\\sqrt{k}-\\sqrt{k-1})$ の間。`,
  };
});

const RATIOS2 = [[2, 3], [3, 4], [4, 5], [1, 2], [5, 6]];
add("adv-max-term", "seq", "最大の項", 3, (t, F) => {
  const [p, q] = t.pick(RATIOS2), k = t.ri(1, 2);
  // a_{n+1}/a_n = ((n+1)/n)^k p/q と 1 の比較（整数で）
  const cmp = (n) => (n + 1) ** k * p - n ** k * q;
  let n = 1; while (cmp(n) > 0) n++;
  need(cmp(n) < 0 && n >= 2);
  const nk = k === 1 ? "n" : "n^2";
  return {
    q: `$a_n=${nk}\\left(\\dfrac{${p}}{${q}}\\right)^n$（$n=1,\\ 2,\\ \\ldots$）が最大となる $n$ を求めよ。`,
    form: `$n=${F.n(n)}$`,
    steps: [
      `比をとる：$\\dfrac{a_{n+1}}{a_n}=${k === 1 ? "\\dfrac{n+1}{n}" : "\\left(\\dfrac{n+1}{n}\\right)^2"}\\cdot\\dfrac{${p}}{${q}}$`,
      `$\\dfrac{a_{n+1}}{a_n}>1 \\iff ${p}(n+1)${k === 2 ? "^2" : ""}>${q}n${k === 2 ? "^2" : ""}$。これは $n\\le ${n - 1}$ で成り立ち、$n\\ge ${n}$ で成り立たない（等号もない）`,
      `$a_1<a_2<\\cdots<a_{${n}}>a_{${n + 1}}>\\cdots$ なので最大は $n=${n}$`,
    ],
    point: `「(多項式)×(1より小さい数)$^n$」の最大は、隣り合う項の比と1の大小で調べる。比が1になる $n$ があると最大が2つになる。`,
  };
});

add("adv-common-terms", "seq", "2つの等差数列の共通項", 2, (t, F) => {
  const d1 = t.ri(2, 7), d2 = t.ri(2, 7), c1 = t.ri(0, d1 - 1), c2 = t.ri(0, d2 - 1), N = t.ri(100, 300);
  need(d1 < d2 && gcd(d1, d2) === 1);
  const A = new Set(); for (let n = 1; d1 * n + c1 <= N; n++) A.add(d1 * n + c1);
  const com = []; for (let m = 1; d2 * m + c2 <= N; m++) if (A.has(d2 * m + c2)) com.push(d2 * m + c2);
  need(com.length >= 2);
  return {
    q: `数列 $${d1}n${cfn(c1, "")}$ と $${d2}m${cfn(c2, "")}$（$n,\\ m=1,\\ 2,\\ \\ldots$）の両方に現れる数を小さい順に並べる。最初の数、公差、$${N}$ 以下の個数を求めよ。`,
    form: `最初 $${F.n(com[0])}$、公差 $${F.n(d1 * d2)}$、$${F.n(com.length)}$ 個`,
    steps: [
      `$${d2}m${cfn(c2, "")}$ の数を小さい順に調べ、$${d1}$ で割った余りが $${c1}$ になる最初の数は $${com[0]}$`,
      `$${d1}$ と $${d2}$ は互いに素なので、共通の数は $${d1 * d2}$ ごとに現れる：$${com[0]}+${d1 * d2}(k-1)$`,
      `$${com[0]}+${d1 * d2}(k-1)\\le ${N}$ より $k\\le ${com.length}$。$${com.length}$ 個`,
    ],
    point: `2つの等差数列の共通項は、公差の最小公倍数ごとに現れる等差数列。最初の1つは小さい方から書き出して見つける。`,
  };
});

/* ---------- 微分・積分（追加） ---------- */
add("adv-cubic-k", "calc", "3次方程式の実数解の個数", 1, (t, F) => {
  const p = t.ri(-3, 2), q = t.ri(p + 1, 3); need((p + q) % 2 === 0);
  const A = -3 * (p + q) / 2, B = 3 * p * q, f = (x) => x ** 3 + A * x * x + B * x;
  return {
    q: `$x$ の方程式 $${poly([1, A, B, 0])}=k$ が異なる3つの実数解をもつような定数 $k$ の値の範囲を求めよ。`,
    form: `$${F.n(f(q))}<k<${F.n(f(p))}$`,
    steps: [
      `$f(x)=${poly([1, A, B, 0])}$ とおくと $f'(x)=3${xm(p)}${xm(q)}$`,
      `極大値 $f(${p})=${f(p)}$、極小値 $f(${q})=${f(q)}$`,
      `$y=f(x)$ と直線 $y=k$ が3点で交わる条件：$${f(q)}<k<${f(p)}$`,
    ],
    point: `「$f(x)=k$ の実数解の個数」は、$y=f(x)$ のグラフと横線 $y=k$ の交点の個数。定数を右辺に分けるのがコツ。`,
  };
});

add("adv-two-parabolas", "calc", "2つの放物線で囲む面積", 1, (t, F) => {
  const be = t.ri(1, 4), m = t.ri(-3, 3), n = m + 2 * be;
  return {
    q: `2つの放物線 $y=${poly([1, m, 0])}$ と $y=${poly([-1, n, 0])}$ の交点の $x$ 座標と、2つの放物線で囲まれた部分の面積を求めよ。`,
    form: `$x=0,\\ ${F.n(be)}$、面積 $${F.fr(be ** 3, 3)}$`,
    steps: [
      `$${poly([1, m, 0])}=${poly([-1, n, 0])}$ より $2x^2${cfn(-2 * be, "x")}=0$、$x=0,\\ ${be}$`,
      `$0\\le x\\le ${be}$ では2つめが上。差は $-2x^2+${2 * be}x=-2x(x-${be})$`,
      `面積 $=\\displaystyle\\int_0^{${be}}-2x(x-${be})\\,dx=2\\cdot\\dfrac{${be}^3}{6}=${frT(be ** 3, 3)}$`,
    ],
    point: `2つの放物線の差も2次式。$\\int_\\alpha^\\beta(x-\\alpha)(x-\\beta)dx=-\\dfrac{(\\beta-\\alpha)^3}{6}$ に差の $x^2$ の係数を掛ける。`,
  };
});

add("adv-common-tangent", "calc", "2つの放物線の共通接線", 2, (t, F) => {
  const p = t.ri(-4, 4), r = t.ri(1, 3); need(p !== 0 && (p - r) % 2 === 0 && p - r !== 0 && p + r !== 0);
  const q = (p * p - r * r) / 2, m1 = p - r, m2 = p + r;
  return {
    q: `放物線 $y=x^2$ と $y=-${xm(p)}^2${cfn(q, "")}$ の両方に接する直線の傾きを、小さい順に求めよ。`,
    form: `$${F.n(m1)},\\ ${F.n(m2)}$`,
    steps: [
      `$y=x^2$ 上の点 $(s,\\ s^2)$ での接線は $y=2sx-s^2$。傾きを $m=2s$ とおくと $y=mx-\\dfrac{m^2}{4}$`,
      `これが2つめの放物線に接する：$-${xm(p)}^2${cfn(q, "")}=mx-\\dfrac{m^2}{4}$ が重解をもつ。判別式を整理して $m^2${cfn(-2 * p, "m")}${cfn(2 * q, "")}=0$`,
      `$(m${cfn(-m1, "")})(m${cfn(-m2, "")})=0$ より $m=${m1},\\ ${m2}$`,
    ],
    point: `共通接線は「片方の接線の式」を作り、もう片方と連立して重解（判別式 0）の条件を立てる。`,
  };
});

add("adv-int-min-param", "calc", "定積分を最小にする定数", 3, (t, F) => {
  const v2 = t.ri(0, 1) === 1, k = v2 ? t.ri(2, 4) : t.ri(1, 4);
  const a = v2 ? red(3, k + 2) : red(1, k + 1);
  const mn = v2 ? fsub([1, 2 * k + 1], [3, (k + 2) ** 2]) : fsub([1, 2 * k + 1], [1, (k + 1) ** 2]);
  const xk = k === 1 ? "x" : `x^{${k}}`;
  const ex = v2 ? `(${xk}-ax)^2` : `(${xk}-a)^2`;
  return {
    q: `$I(a)=\\displaystyle\\int_0^1 ${ex}\\,dx$ を最小にする定数 $a$ と、$I(a)$ の最小値を求めよ。`,
    form: `$a=${F.fr(...a)}$、最小値 $${F.fr(...mn)}$`,
    steps: v2 ? [
      `展開して積分：$I(a)=\\dfrac{1}{${2 * k + 1}}-\\dfrac{2a}{${k + 2}}+\\dfrac{a^2}{3}$`,
      `$a$ の2次関数。軸は $a=\\dfrac{3}{${k + 2}}=${fT(a)}$`,
      `最小値 $\\dfrac{1}{${2 * k + 1}}-\\dfrac{3}{${(k + 2) ** 2}}=${fT(mn)}$`,
    ] : [
      `展開して積分：$I(a)=\\dfrac{1}{${2 * k + 1}}-\\dfrac{2a}{${k + 1}}+a^2$`,
      `$a$ の2次関数。軸は $a=${fT(a)}$`,
      `最小値 $\\dfrac{1}{${2 * k + 1}}-\\dfrac{1}{${(k + 1) ** 2}}=${fT(mn)}$`,
    ],
    point: `定積分の中に定数 $a$ があっても、積分すると $a$ の式になる。あとは $a$ の2次関数の最小。`,
  };
});

add("adv-int-sym", "calc", "対称な区間の定積分", 1, (t, F) => {
  const a = t.ri(1, 3), p = t.pick([-3, -2, -1, 1, 2, 3]), q = t.ri(-4, 4), r = t.pick([-4, -2, -1, 1, 3, 5]), s = t.ri(-4, 4);
  need(q !== 0 || s !== 0);
  const N = 2 * q * a ** 3 + 6 * s * a;
  return {
    q: `$\\displaystyle\\int_{-${a}}^{${a}}(${poly([p, q, r, s])})\\,dx$ を求めよ。`,
    form: `$${F.fr(N, 3)}$`,
    steps: [
      `$-${a}$ から $${a}$ までの積分では、奇関数（$x^3,\\ x$ の項）は $0$、偶関数は $2\\displaystyle\\int_0^{${a}}$ になる`,
      `$2\\displaystyle\\int_0^{${a}}(${poly([q, 0, s])})\\,dx=2\\left(${frT(q * a ** 3, 3)}${cfn(s * a, "")}\\right)=${frT(N, 3)}$`,
    ],
    point: `対称な区間 $[-a,\\ a]$ の積分は、奇数次の項が消え、偶数次の項は $0$ から $a$ の2倍。計算がかなり減る。`,
  };
});

add("adv-int-eq2", "calc", "定積分を含む関数（2つの定数）", 3, (t, F) => {
  const p = t.ri(1, 3), c = t.pick([-1, -2, 1, 2]);
  const det = 36 + 42 * c, A = red(24 * p - 6 * p * c, det), B = red(17 * p, det), K = fmul([-c, 1], B);
  need(A[0] !== 0 && K[0] !== 0);
  const ct = c === 1 ? "t" : c === -1 ? "t" : `${Math.abs(c)}t`, op = c > 0 ? "-" : "+";
  // 確かめ：A=∫f、B=∫tf
  const fA = p / 3 + A[0] / A[1] / 2 + K[0] / K[1], fB = p / 4 + A[0] / A[1] / 3 + K[0] / K[1] / 2;
  need(Math.abs(fA - A[0] / A[1]) < 1e-9 && Math.abs(fB - B[0] / B[1]) < 1e-9);
  return {
    q: `関数 $f(x)$ が $f(x)=${p === 1 ? "" : p}x^2+\\displaystyle\\int_0^1(x${op}${ct})f(t)\\,dt$ を満たすとき、$f(x)$ を求めよ。`,
    form: `$f(x)=${p === 1 ? "" : p}x^2${A[0] < 0 ? "-" : "+"}${F.fr(Math.abs(A[0]), A[1])}x${K[0] < 0 ? "-" : "+"}${F.fr(Math.abs(K[0]), K[1])}$`,
    steps: [
      `$A=\\displaystyle\\int_0^1 f(t)dt$、$B=\\int_0^1 tf(t)dt$ とおくと $f(x)=${p === 1 ? "" : p}x^2+Ax${c > 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}B$`,
      `$f$ を代入して $A$、$B$ を計算すると、$A$ と $B$ の連立1次方程式になる`,
      `解くと $A=${fT(A)}$、$B=${fT(B)}$。よって $f(x)=${p === 1 ? "" : p}x^2${fTerm(A, "x")}${fTerm(K, "")}$`,
    ],
    point: `$\\int_0^1(x-t)f(t)dt=x\\int_0^1 f(t)dt-\\int_0^1 tf(t)dt$ と、$x$ を積分の外に出してから定数とおく。定数が2つなら連立方程式。`,
  };
});

add("adv-shell", "calc", "y軸まわりの回転体", 2, (t, F) => {
  const k = t.ri(1, 3), a = t.ri(1, 4);
  return {
    q: `曲線 $y=${k === 1 ? "" : k}x(${a}-x)\\ (0\\le x\\le ${a})$ と $x$ 軸で囲まれた部分を、$y$ 軸のまわりに1回転してできる立体の体積を求めよ。`,
    form: `$${F.fr(k * a ** 4, 6)}\\pi$`,
    steps: [
      `幅 $dx$ の縦の帯を回すと、半径 $x$、高さ $y$ の筒（バウムクーヘン）になる：$dV=2\\pi x\\cdot y\\,dx$`,
      `$V=2\\pi\\displaystyle\\int_0^{${a}}${k === 1 ? "" : k}x^2(${a}-x)\\,dx=2\\pi\\cdot ${k === 1 ? "" : k}\\left(\\dfrac{${a ** 4}}{3}-\\dfrac{${a ** 4}}{4}\\right)$`,
      `$=${frT(k * a ** 4, 6)}\\pi$`,
    ],
    point: `$y$ 軸まわりの回転体は $V=2\\pi\\int x\\,f(x)\\,dx$（バウムクーヘン積分）を使うと、$x$ について解き直さなくてよい。`,
  };
});

add("adv-box", "calc", "箱の容積の最大", 1, (t, F) => {
  const a = t.pick([6, 12, 18, 24, 30]), x = a / 6, V = 2 * a ** 3 / 27;
  return {
    q: `1辺 $${a}$ の正方形の紙の四すみから、1辺 $x$ の正方形を切り取って、ふたのない箱を作る。容積が最大になる $x$ と、その容積を求めよ。`,
    form: `$x=${F.n(x)}$、容積 $${F.n(V)}$`,
    steps: [
      `容積 $V=x(${a}-2x)^2\\ \\left(0<x<${a / 2}\\right)$`,
      `$V'=(${a}-2x)^2-4x(${a}-2x)=(${a}-2x)(${a}-6x)$。$x=${x}$ の前後で $V'$ は正から負`,
      `$x=${x}$ のとき $V=${x}\\times ${a - 2 * x}^2=${V}$`,
    ],
    point: `最大・最小の文章題は、変数の範囲を書いてから微分。端点で最大にならないかも確かめる。`,
  };
});

add("adv-sol-count-exp", "calc", "超越方程式の解の個数", 2, (t, F) => {
  const lg = t.ri(0, 1) === 1, k = t.pick([[1, 2], [1, 3], [1, 4], [1, 5], [-1, 1], [0, 1], [-1, 2]]);
  const kv = k[0] / k[1], E = 1 / Math.E;
  const cnt = kv > E ? 0 : kv > 0 ? 2 : 1;
  const kT = frT(k[0], k[1]);
  return lg ? {
    q: `$x$ の方程式 $\\dfrac{\\log x}{x}=${kT}$ の実数解の個数を求めよ（$e=2.718\\cdots$）。`,
    form: `$${F.n(cnt)}$ 個`,
    steps: [
      `$f(x)=\\dfrac{\\log x}{x}\\ (x>0)$、$f'(x)=\\dfrac{1-\\log x}{x^2}$。$x=e$ で最大値 $\\dfrac{1}{e}=0.367\\cdots$`,
      `$x\\to +0$ で $f(x)\\to -\\infty$、$x\\to\\infty$ で $f(x)\\to +0$。$0<x<1$ で負、$x>1$ で正`,
      `$y=${kT}$ との交点：${kv > E ? "$\\dfrac{1}{e}$ より大きいので交わらない" : kv > 0 ? "$0$ と $\\dfrac{1}{e}$ の間なので、$x<e$ と $x>e$ で1つずつ" : "$0$ 以下なので、$0<x\\le 1$ で1つ"}。$${cnt}$ 個`,
    ],
    point: `「$f(x)=k$ の解の個数」はグラフと横線の交点。端での極限（$\\to 0$ に近づくが届かない など）まで調べることが大切。`,
  } : {
    q: `$x$ の方程式 $xe^{-x}=${kT}$ の実数解の個数を求めよ（$e=2.718\\cdots$）。`,
    form: `$${F.n(cnt)}$ 個`,
    steps: [
      `$f(x)=xe^{-x}$、$f'(x)=(1-x)e^{-x}$。$x=1$ で最大値 $\\dfrac{1}{e}=0.367\\cdots$`,
      `$x\\to -\\infty$ で $f(x)\\to -\\infty$、$x\\to\\infty$ で $f(x)\\to +0$。$x<0$ で負、$x>0$ で正`,
      `$y=${kT}$ との交点：${kv > E ? "$\\dfrac{1}{e}$ より大きいので交わらない" : kv > 0 ? "$0$ と $\\dfrac{1}{e}$ の間なので、$0<x<1$ と $x>1$ で1つずつ" : "$0$ 以下なので、$x\\le 0$ で1つ"}。$${cnt}$ 個`,
    ],
    point: `「$f(x)=k$ の解の個数」はグラフと横線の交点。端での極限（$\\to 0$ に近づくが届かない など）まで調べることが大切。`,
  };
});

add("adv-tangent-exp", "calc", "点から曲線に引く接線の本数", 3, (t, F) => {
  const a = t.ri(-1, 2), b = t.ri(-2, 8), ea = Math.exp(a);
  need(Math.abs(b - ea) > 0.15 || (a === 0 && b === 1));
  const cnt = b > ea + 1e-9 ? 0 : Math.abs(b - ea) < 1e-9 ? 1 : b > 0 ? 2 : 1;
  return {
    q: `点 $(${a},\\ ${b})$ から曲線 $y=e^x$ に引ける接線の本数を求めよ（$e=2.718\\cdots$）。`,
    form: `$${F.n(cnt)}$ 本`,
    steps: [
      `接点を $(t,\\ e^t)$ とすると接線は $y=e^t(x-t+1)$。$(${a},\\ ${b})$ を通る：$${b}=e^t(${a + 1}-t)$`,
      `$g(t)=e^t(${a + 1}-t)$ とおくと $g'(t)=e^t(${a}-t)$。$t=${a}$ で最大値 $e^{${a}}=${ea.toFixed(3)}$。$t\\to -\\infty$ で $g\\to +0$、$t\\to\\infty$ で $g\\to -\\infty$`,
      `$y=g(t)$ と $y=${b}$ の交点の数が接線の本数（接点が違えば接線も違う）：$${cnt}$ 本`,
    ],
    point: `接線の本数は「接点 $t$ の方程式の解の個数」。$t$ の関数のグラフと横線の交点で数える。`,
  };
});

add("adv-arc", "calc", "曲線の長さ", 2, (t, F) => {
  const m = t.ri(2, 5), a = m * m - 1;
  return {
    q: `曲線 $y=\\dfrac{2}{3}x^{\\frac{3}{2}}\\ (0\\le x\\le ${a})$ の長さを求めよ。`,
    form: `$${F.fr(2 * (m ** 3 - 1), 3)}$`,
    steps: [
      `$y'=x^{\\frac{1}{2}}$ なので $\\sqrt{1+(y')^2}=\\sqrt{1+x}$`,
      `長さ $=\\displaystyle\\int_0^{${a}}\\sqrt{1+x}\\,dx=\\left[\\dfrac{2}{3}(1+x)^{\\frac{3}{2}}\\right]_0^{${a}}$`,
      `$=\\dfrac{2}{3}(${m}^3-1)=${frT(2 * (m ** 3 - 1), 3)}$`,
    ],
    point: `曲線の長さは $\\int\\sqrt{1+(y')^2}\\,dx$。根号の中が簡単になる曲線が出題される。`,
  };
});

add("adv-int-rec", "calc", "部分積分の漸化式", 3, (t, F) => {
  const neg = t.ri(0, 1) === 1, n = t.ri(3, 5);
  if (!neg) {
    let c = 1, d = -1; const hist = [];
    for (let i = 1; i <= n; i++) { [c, d] = [1 - i * c, -i * d]; hist.push([i, c, d]); }
    const vT = (c, d) => `${c === 0 ? "" : c === 1 ? "e" : c === -1 ? "-e" : `${c}e`}${c === 0 ? d : (d < 0 ? d : `+${d}`)}`;
    return {
      q: `$I_n=\\displaystyle\\int_0^1 x^ne^x\\,dx$ とする。$I_{${n}}$ を求めよ。`,
      form: `$I_{${n}}=${F.n(c)}e${sgnBox(F, d)}$`,
      steps: [
        `部分積分：$I_n=\\left[x^ne^x\\right]_0^1-n\\displaystyle\\int_0^1 x^{n-1}e^x\\,dx=e-nI_{n-1}$`,
        `$I_0=e-1$ から：${hist.map(([i, c, d]) => `$I_{${i}}=${vT(c, d)}$`).join("、")}`,
      ],
      point: `$x^n$ と $e^x$ の積は部分積分で次数が1つ下がる。漸化式 $I_n=e-nI_{n-1}$ を作って順に下ろす。`,
    };
  }
  let c = -1, d = 1; const hist = [];
  for (let i = 1; i <= n; i++) { [c, d] = [-1 + i * c, i * d]; hist.push([i, c, d]); }
  return {
    q: `$J_n=\\displaystyle\\int_0^1 x^ne^{-x}\\,dx$ とする。$J_{${n}}$ を求めよ。`,
    form: `$J_{${n}}=${F.n(d)}-\\dfrac{${F.n(-c)}}{e}$`,
    steps: [
      `部分積分：$J_n=\\left[-x^ne^{-x}\\right]_0^1+n\\displaystyle\\int_0^1 x^{n-1}e^{-x}\\,dx=-\\dfrac{1}{e}+nJ_{n-1}$`,
      `$J_0=1-\\dfrac{1}{e}$ から：${hist.map(([i, c, d]) => `$J_{${i}}=${d}-\\dfrac{${-c}}{e}$`).join("、")}`,
    ],
    point: `$x^n$ と $e^{-x}$ の積は部分積分で次数が1つ下がる。漸化式 $J_n=-\\dfrac{1}{e}+nJ_{n-1}$ を作って順に下ろす。`,
  };
});

/* ---------- 図形・ベクトル（追加） ---------- */
add("adv-locus-mid", "geo", "中点の軌跡", 1, (t, F) => {
  const a = t.ri(-4, 4), b = t.ri(-4, 4), r = t.ri(1, 6), qx = t.ri(-5, 5), qy = t.ri(-5, 5);
  need((qx - a) ** 2 + (qy - b) ** 2 > r * r);
  return {
    q: `点 P が円 $${xm(a)}^2+${xm(b, "y")}^2=${r * r}$ 上を動くとき、点 $\\mathrm{Q}(${qx},\\ ${qy})$ と P を結ぶ線分の中点 M の軌跡は円になる。その中心と半径を求めよ。`,
    form: `中心 $(${F.fr(a + qx, 2)},\\ ${F.fr(b + qy, 2)})$、半径 $${F.fr(r, 2)}$`,
    steps: [
      `$\\mathrm{M}(x,\\ y)$、$\\mathrm{P}(s,\\ t)$ とすると $x=\\dfrac{s+${par(qx)}}{2}$、$y=\\dfrac{t+${par(qy)}}{2}$。$s=2x${cfn(-qx, "")}$、$t=2y${cfn(-qy, "")}$`,
      `P は円上なので $(2x${cfn(-qx - a, "")})^2+(2y${cfn(-qy - b, "")})^2=${r * r}$`,
      `4で割って $\\left(x${frS(-(a + qx), 2)}\\right)^2+\\left(y${frS(-(b + qy), 2)}\\right)^2=\\left(${frT(r, 2)}\\right)^2$`,
    ],
    point: `軌跡は「求める点を $(x,\\ y)$、動く点を別の文字」でおき、動く点を $x,\\ y$ で表して条件式に代入する。`,
  };
});

add("adv-lp", "geo", "領域と1次式の最大", 2, (t, F) => {
  const X = t.ri(1, 5), Y = t.ri(1, 5), a1 = t.ri(1, 3), b1 = t.ri(1, 3), a2 = t.ri(1, 3), b2 = t.ri(1, 3), p = t.ri(1, 5), q = t.ri(1, 5);
  need(a1 * b2 - a2 * b1 !== 0);
  const c1 = a1 * X + b1 * Y, c2 = a2 * X + b2 * Y;
  const lines = [[1, 0, 0], [0, 1, 0], [a1, b1, c1], [a2, b2, c2]];
  const pts = [];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const [A, B, C] = lines[i], [D, E, G] = lines[j], det = A * E - B * D; if (!det) continue;
    const x = red(C * E - B * G, det), y = red(A * G - C * D, det), xv = x[0] / x[1], yv = y[0] / y[1];
    if (xv < -1e-9 || yv < -1e-9 || a1 * xv + b1 * yv > c1 + 1e-9 || a2 * xv + b2 * yv > c2 + 1e-9) continue;
    if (!pts.some(([u, v]) => u[0] * x[1] === x[0] * u[1] && v[0] * y[1] === y[0] * v[1])) pts.push([x, y]);
  }
  const val = ([x, y]) => fadd(fmul([p, 1], x), fmul([q, 1], y));
  const vs = pts.map(val), best = Math.max(...vs.map(v => v[0] / v[1]));
  const bi = vs.map((v, i) => [v, i]).filter(([v]) => Math.abs(v[0] / v[1] - best) < 1e-9);
  need(bi.length === 1 && pts.length >= 3 && !(pts[bi[0][1]][0][0] === 0 && pts[bi[0][1]][1][0] === 0));
  const [bx, by] = pts[bi[0][1]], bv = vs[bi[0][1]];
  return {
    q: `連立不等式 $x\\ge 0$、$y\\ge 0$、$${cf1(a1, "x")}+${cf1(b1, "y")}\\le ${c1}$、$${cf1(a2, "x")}+${cf1(b2, "y")}\\le ${c2}$ の表す領域を点 $(x,\\ y)$ が動くとき、$${cf1(p, "x")}+${cf1(q, "y")}$ の最大値と、そのときの $(x,\\ y)$ を求めよ。`,
    form: `最大値 $${F.fr(...bv)}$、$(x,\\ y)=(${F.fr(...bx)},\\ ${F.fr(...by)})$`,
    steps: [
      `領域は多角形で、頂点は ${pts.map(([x, y]) => `$(${fT(x)},\\ ${fT(y)})$`).join("、")}`,
      `1次式 $${cf1(p, "x")}+${cf1(q, "y")}=k$ は傾き一定の直線。最大は頂点のどれかでとる`,
      `頂点での値は ${vs.map(v => `$${fT(v)}$`).join("、")}。最大は $(${fT(bx)},\\ ${fT(by)})$ で $${fT(bv)}$`,
    ],
    point: `領域での1次式の最大・最小は、$=k$ とおいた直線を平行に動かす。答えは必ず領域の頂点（か辺全体）になる。`,
  };
});

add("adv-shoelace", "geo", "座標で三角形の面積", 1, (t, F) => {
  const P = [[t.ri(-4, 5), t.ri(-4, 5)], [t.ri(-4, 5), t.ri(-4, 5)], [t.ri(-4, 5), t.ri(-4, 5)]];
  const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], cr = ux * vy - uy * vx;
  need(cr !== 0);
  return {
    q: `3点 $\\mathrm{A}(${P[0][0]},\\ ${P[0][1]})$、$\\mathrm{B}(${P[1][0]},\\ ${P[1][1]})$、$\\mathrm{C}(${P[2][0]},\\ ${P[2][1]})$ を頂点とする三角形の面積を求めよ。`,
    form: `$${F.fr(Math.abs(cr), 2)}$`,
    steps: [
      `$\\overrightarrow{\\mathrm{AB}}=(${ux},\\ ${uy})$、$\\overrightarrow{\\mathrm{AC}}=(${vx},\\ ${vy})$`,
      `面積 $=\\dfrac{1}{2}|${par(ux)}\\cdot ${par(vy)}-${par(uy)}\\cdot ${par(vx)}|=\\dfrac{1}{2}\\cdot ${Math.abs(cr)}=${frT(Math.abs(cr), 2)}$`,
    ],
    point: `$\\overrightarrow{\\mathrm{AB}}=(a,\\ b)$、$\\overrightarrow{\\mathrm{AC}}=(c,\\ d)$ なら面積は $\\dfrac{1}{2}|ad-bc|$。1つの頂点を基準にしたベクトルで計算する。`,
  };
});

const NORM2 = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]];
add("adv-circle-line", "geo", "円周上の点と直線の距離", 1, (t, F) => {
  let [a, b, L] = t.pick(NORM2); a *= t.pick([1, -1]); b *= t.pick([1, -1]);
  const r = t.ri(1, 4), k = t.ri(r + 1, r + 5), c = k * L * t.pick([1, -1]);
  return {
    q: `点 P が円 $x^2+y^2=${r * r}$ 上を動くとき、P と直線 $${cf1(a, "x")}${cfn(b, "y")}${cfn(c, "")}=0$ の距離の最小値と最大値を求めよ。`,
    form: `最小値 $${F.n(k - r)}$、最大値 $${F.n(k + r)}$`,
    steps: [
      `円の中心 $(0,\\ 0)$ と直線の距離は $\\dfrac{|${c}|}{\\sqrt{${a * a}+${b * b}}}=${k}$。半径 $${r}$ より大きいので、円と直線は交わらない`,
      `中心から直線に下ろした垂線と円の交点で最小・最大：最小 $${k}-${r}=${k - r}$、最大 $${k}+${r}=${k + r}$`,
    ],
    point: `円周上の点と直線の距離は「中心と直線の距離 ± 半径」。図をかいて、垂線の上で考える。`,
  };
});

add("adv-tetra", "geo", "四面体の体積（座標）", 2, (t, F) => {
  const A = [t.ri(-2, 3), t.ri(-2, 3), t.ri(-2, 3)], B = [t.ri(-2, 3), t.ri(-2, 3), t.ri(-2, 3)], C = [t.ri(-2, 3), t.ri(-2, 3), t.ri(-2, 3)];
  const det = A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]);
  need(det !== 0);
  const cr = [B[1] * C[2] - B[2] * C[1], B[2] * C[0] - B[0] * C[2], B[0] * C[1] - B[1] * C[0]];
  const vT = (v) => `(${v.join(",\\ ")})`;
  return {
    q: `$\\mathrm{O}(0,\\ 0,\\ 0)$、$\\mathrm{A}${vT(A)}$、$\\mathrm{B}${vT(B)}$、$\\mathrm{C}${vT(C)}$ を頂点とする四面体の体積を求めよ。`,
    form: `$${F.fr(Math.abs(det), 6)}$`,
    steps: [
      `$\\overrightarrow{\\mathrm{OB}}$ と $\\overrightarrow{\\mathrm{OC}}$ の両方に垂直なベクトル（外積）は $\\vec{n}=${vT(cr)}$。$|\\vec{n}|$ は OB・OC でできる平行四辺形の面積`,
      `$\\overrightarrow{\\mathrm{OA}}\\cdot\\vec{n}=${det}$。体積は $\\dfrac{1}{6}|\\overrightarrow{\\mathrm{OA}}\\cdot\\vec{n}|=\\dfrac{${Math.abs(det)}}{6}${frT(Math.abs(det), 6) === `\\dfrac{${Math.abs(det)}}{6}` ? "" : `=${frT(Math.abs(det), 6)}`}$`,
    ],
    point: `四面体の体積は「底面の三角形 × 高さ ÷ 3」。座標なら、垂直なベクトルとの内積で高さを出すと計算が1回で済む。`,
  };
});

add("adv-foot", "geo", "垂線の足と距離", 2, (t, F) => {
  const A = [t.ri(-4, 4), t.ri(-4, 4)], B = [t.ri(-4, 4), t.ri(-4, 4)], P = [t.ri(-4, 5), t.ri(-4, 5)];
  const u = [B[0] - A[0], B[1] - A[1]], w = [P[0] - A[0], P[1] - A[1]], D = u[0] ** 2 + u[1] ** 2, dt = u[0] * w[0] + u[1] * w[1], cr = u[0] * w[1] - u[1] * w[0];
  need(D > 0 && cr !== 0 && dt !== 0);
  const tt = red(dt, D), hx = red(A[0] * D + dt * u[0], D), hy = red(A[1] * D + dt * u[1], D);
  return {
    q: `点 $\\mathrm{P}(${P[0]},\\ ${P[1]})$ から、2点 $\\mathrm{A}(${A[0]},\\ ${A[1]})$、$\\mathrm{B}(${B[0]},\\ ${B[1]})$ を通る直線に下ろした垂線の足 H の座標と、PH の長さを求めよ。`,
    form: `$\\mathrm{H}(${F.fr(...hx)},\\ ${F.fr(...hy)})$、$\\mathrm{PH}=${F.rad(Math.abs(cr), D, D)}$`,
    steps: [
      `$\\overrightarrow{\\mathrm{AH}}=t\\overrightarrow{\\mathrm{AB}}$、$\\overrightarrow{\\mathrm{AB}}=(${u[0]},\\ ${u[1]})$。$\\overrightarrow{\\mathrm{PH}}\\perp\\overrightarrow{\\mathrm{AB}}$ より $t=\\dfrac{\\overrightarrow{\\mathrm{AP}}\\cdot\\overrightarrow{\\mathrm{AB}}}{|\\overrightarrow{\\mathrm{AB}}|^2}=\\dfrac{${dt}}{${D}}${fT(tt) === `\\dfrac{${dt}}{${D}}` ? "" : `=${fT(tt)}`}$`,
      `$\\mathrm{H}=\\mathrm{A}+t\\overrightarrow{\\mathrm{AB}}=(${fT(hx)},\\ ${fT(hy)})$`,
      `三角形 ABP の面積の2倍は $|${par(u[0])}\\cdot ${par(w[1])}-${par(u[1])}\\cdot ${par(w[0])}|=${Math.abs(cr)}$。これを底辺 $\\mathrm{AB}=\\sqrt{${D}}$ で割って $\\mathrm{PH}=${radT(Math.abs(cr), D, D)}$`,
    ],
    point: `垂線の足は「直線上の点を $t$ で表す → 垂直（内積 0）」で $t$ を決める。距離は面積÷底辺でも出せる。`,
  };
});

add("adv-incenter", "geo", "角の二等分線と内心のベクトル", 3, (t, F) => {
  const p = t.ri(2, 9), q = t.ri(2, 9), r = t.ri(2, 9); need(p + q > r && q + r > p && r + p > q);
  const s = p + q + r;
  return {
    q: `三角形 OAB で $\\mathrm{OA}=${p}$、$\\mathrm{OB}=${q}$、$\\mathrm{AB}=${r}$ とする。$\\angle\\mathrm{AOB}$ の二等分線と辺 AB の交点を D、内心を I とするとき、$\\overrightarrow{\\mathrm{OD}}$、$\\overrightarrow{\\mathrm{OI}}$ を $\\vec{a}=\\overrightarrow{\\mathrm{OA}}$、$\\vec{b}=\\overrightarrow{\\mathrm{OB}}$ で表せ。`,
    form: `$\\overrightarrow{\\mathrm{OD}}=${F.fr(q, p + q)}\\vec{a}+${F.fr(p, p + q)}\\vec{b}$、$\\overrightarrow{\\mathrm{OI}}=${F.fr(q, s)}\\vec{a}+${F.fr(p, s)}\\vec{b}$`,
    steps: [
      `角の二等分線の性質：$\\mathrm{AD}:\\mathrm{DB}=\\mathrm{OA}:\\mathrm{OB}=${p}:${q}$。$\\overrightarrow{\\mathrm{OD}}=\\dfrac{${q}\\vec{a}+${p}\\vec{b}}{${p + q}}$`,
      `$\\mathrm{AD}=${r}\\times\\dfrac{${p}}{${p + q}}=${frT(r * p, p + q)}$。I は $\\angle\\mathrm{OAB}$ の二等分線上なので $\\mathrm{OI}:\\mathrm{ID}=\\mathrm{AO}:\\mathrm{AD}=${p}:${frT(r * p, p + q)}=${p + q}:${r}$`,
      `$\\overrightarrow{\\mathrm{OI}}=\\dfrac{${p + q}}{${s}}\\overrightarrow{\\mathrm{OD}}=${frT(q, s)}\\vec{a}+${frT(p, s)}\\vec{b}$`,
    ],
    point: `内心は角の二等分線の交点。「二等分線は向かい合う辺を、はさむ2辺の比に分ける」を2回使う。`,
  };
});

add("adv-common-chord", "geo", "2円の共通弦", 2, (t, F) => {
  const d = t.ri(2, 6), R1 = t.ri(4, 36), R2 = t.ri(4, 36);
  const N = d * d + R1 - R2, G = 4 * d * d * R1 - N * N; need(G > 0 && N !== 0);
  return {
    q: `2つの円 $x^2+y^2=${R1}$ と $(x-${d})^2+y^2=${R2}$ の2つの交点を通る直線の方程式と、共通弦の長さを求めよ。`,
    form: `$x=${F.fr(N, 2 * d)}$、長さ $${F.rad(1, G, d)}$`,
    steps: [
      `2つの式を引くと $x^2$、$y^2$ が消える：$${2 * d}x-${d * d}=${R1 - R2}$、$x=${frT(N, 2 * d)}$（交点を通る直線）`,
      `原点からこの直線までの距離は $${frT(Math.abs(N), 2 * d)}$。半分の弦は $\\sqrt{${R1}-\\left(${frT(N, 2 * d)}\\right)^2}$`,
      `長さは $2\\sqrt{${frT(G, 4 * d * d)}}=${radT(1, G, d)}$`,
    ],
    point: `2円の方程式を引き算すると、2つの交点を通る直線（共通弦）が出る。長さは中心からの距離と三平方の定理。`,
  };
});

add("adv-cyclic", "geo", "円に内接する四角形", 3, (t, F) => {
  const a = t.ri(2, 8), b = t.ri(2, 8), c = t.ri(2, 8), d = t.ri(2, 8);
  const cosB = red(a * a + b * b - c * c - d * d, 2 * (a * b + c * d)); need(Math.abs(cosB[0]) < cosB[1]);
  const BD = fsub([a * a + b * b, 1], fmul([2 * a * b, 1], cosB));
  const BD2 = fadd([c * c + d * d, 1], fmul([2 * c * d, 1], cosB)); need(BD[0] * BD2[1] === BD2[0] * BD[1]);
  return {
    q: `円に内接する四角形 ABCD で、$\\mathrm{AB}=${a}$、$\\mathrm{BC}=${b}$、$\\mathrm{CD}=${c}$、$\\mathrm{DA}=${d}$ である。$\\cos\\angle\\mathrm{ABC}$ と $\\mathrm{AC}^2$ を求めよ。`,
    form: `$\\cos\\angle\\mathrm{ABC}=${F.fr(...cosB)}$、$\\mathrm{AC}^2=${F.fr(...BD)}$`,
    steps: [
      `円に内接するので $\\angle\\mathrm{ADC}=180^\\circ-\\angle\\mathrm{ABC}$、$\\cos\\angle\\mathrm{ADC}=-\\cos\\angle\\mathrm{ABC}$。$\\cos\\angle\\mathrm{ABC}=x$ とおく`,
      `AC² を2通りに：$${a * a}+${b * b}-${2 * a * b}x=${c * c}+${d * d}+${2 * c * d}x$ より $x=${fT(cosB)}$`,
      `$\\mathrm{AC}^2=${a * a + b * b}-${2 * a * b}\\cdot\\left(${fT(cosB)}\\right)=${fT(BD)}$`,
    ],
    point: `円に内接する四角形は「向かい合う角の和が $180^\\circ$」。対角線を2つの三角形の余弦定理で2回表して等しいとおく。`,
  };
});

add("adv-cube-plane", "geo", "立方体を切る平面", 2, (t, F) => {
  const a = t.ri(1, 6);
  return {
    q: `1辺 $${a}$ の立方体 ABCD-EFGH で、頂点 A に隣り合う3頂点 B, D, E を通る平面を考える。三角形 BDE の面積と、A からこの平面までの距離を求めよ。`,
    form: `面積 $${F.rad(a * a, 3, 2)}$、距離 $${F.rad(a, 3, 3)}$`,
    steps: [
      `BD, DE, EB はどれも面の対角線で長さ $${a === 1 ? "" : a}\\sqrt{2}$。正三角形なので面積は $\\dfrac{\\sqrt{3}}{4}(${a === 1 ? "" : a}\\sqrt{2})^2=${radT(a * a, 3, 2)}$`,
      `四面体 ABDE の体積は $\\dfrac{1}{3}\\cdot\\dfrac{${a * a}}{2}\\cdot ${a}=${frT(a ** 3, 6)}$`,
      `距離を $h$ とすると $\\dfrac{1}{3}\\cdot ${radT(a * a, 3, 2)}\\cdot h=${frT(a ** 3, 6)}$ より $h=${radT(a, 3, 3)}$`,
    ],
    point: `点と平面の距離は、四面体の体積を2通り（底面を変えて）表すと求めやすい。`,
  };
});

add("adv-locus-sumsq", "geo", "距離の2乗の和が一定の軌跡", 3, (t, F) => {
  const A = [t.ri(-4, 4), t.ri(-4, 4)], B = [t.ri(-4, 4), t.ri(-4, 4)], AB2 = (A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2;
  need(AB2 > 0);
  const k = Math.ceil(AB2 / 2) + t.ri(1, 20), G = 2 * k - AB2;
  return {
    q: `2点 $\\mathrm{A}(${A[0]},\\ ${A[1]})$、$\\mathrm{B}(${B[0]},\\ ${B[1]})$ に対して、$\\mathrm{PA}^2+\\mathrm{PB}^2=${k}$ を満たす点 P の軌跡は円になる。中心と半径を求めよ。`,
    form: `中心 $(${F.fr(A[0] + B[0], 2)},\\ ${F.fr(A[1] + B[1], 2)})$、半径 $${F.rad(1, G, 2)}$`,
    steps: [
      `AB の中点を M とすると、中線定理より $\\mathrm{PA}^2+\\mathrm{PB}^2=2\\mathrm{PM}^2+\\dfrac{\\mathrm{AB}^2}{2}$`,
      `$\\mathrm{AB}^2=${AB2}$ なので $2\\mathrm{PM}^2=${k}-${frT(AB2, 2)}$、$\\mathrm{PM}^2=${frT(G, 4)}$`,
      `中心 $\\mathrm{M}(${frT(A[0] + B[0], 2)},\\ ${frT(A[1] + B[1], 2)})$、半径 $${radT(1, G, 2)}$`,
    ],
    point: `2点からの距離の2乗の和は、中点を使う（中線定理）と一気に整理できる。座標で展開しても同じ円になる。`,
  };
});

const SUMV = [[3, 4], [4, 3], [0, 5], [5, 0], [6, 8], [8, 6], [5, 12], [-3, 4], [4, -3]];
add("adv-dot-circle", "geo", "円周上の点と内積の最大・最小", 3, (t, F) => {
  const S = t.pick(SUMV), A = [t.ri(-3, 4), t.ri(-3, 4)], B = [S[0] - A[0], S[1] - A[1]], r = t.ri(1, 3);
  const s = Math.round(Math.hypot(...S)), ab = A[0] * B[0] + A[1] * B[1];
  return {
    q: `$\\mathrm{A}(${A[0]},\\ ${A[1]})$、$\\mathrm{B}(${B[0]},\\ ${B[1]})$ とする。点 P が円 $x^2+y^2=${r * r}$ 上を動くとき、$\\overrightarrow{\\mathrm{PA}}\\cdot\\overrightarrow{\\mathrm{PB}}$ の最大値と最小値を求めよ。`,
    form: `最大値 $${F.n(r * r + r * s + ab)}$、最小値 $${F.n(r * r - r * s + ab)}$`,
    steps: [
      `$\\overrightarrow{\\mathrm{PA}}\\cdot\\overrightarrow{\\mathrm{PB}}=(\\vec{a}-\\vec{p})\\cdot(\\vec{b}-\\vec{p})=|\\vec{p}|^2-\\vec{p}\\cdot(\\vec{a}+\\vec{b})+\\vec{a}\\cdot\\vec{b}$`,
      `$|\\vec{p}|^2=${r * r}$、$\\vec{a}\\cdot\\vec{b}=${ab}$、$\\vec{a}+\\vec{b}=(${S[0]},\\ ${S[1]})$ で $|\\vec{a}+\\vec{b}|=${s}$`,
      `$\\vec{p}\\cdot(\\vec{a}+\\vec{b})$ は $-${r * s}$ から $${r * s}$ まで動くので、最大 $${r * r}+${r * s}${cfn(ab, "")}=${r * r + r * s + ab}$、最小 $${r * r}-${r * s}${cfn(ab, "")}=${r * r - r * s + ab}$`,
    ],
    point: `動く点 P を含む内積は、$\\vec{p}$ について展開して「$|\\vec{p}|$ 一定」と「$\\vec{p}\\cdot\\vec{c}$ の範囲（$\\pm|\\vec{p}||\\vec{c}|$）」に分ける。`,
  };
});

/* ---------- 不等式・最大最小（追加） ---------- */
add("adv-amgm1", "ineq", "相加平均・相乗平均", 1, (t, F) => {
  const g = t.ri(1, 3), u = t.ri(1, 4), v = t.ri(1, 4), a = g * u * u, b = g * v * v; need(u !== v && a <= 50 && b <= 50);
  return {
    q: `$x>0$ のとき、$${a}x+\\dfrac{${b}}{x}$ の最小値と、そのときの $x$ を求めよ。`,
    form: `最小値 $${F.n(2 * g * u * v)}$（$x=${F.fr(v, u)}$）`,
    steps: [
      `$${a}x>0$、$\\dfrac{${b}}{x}>0$ なので相加平均・相乗平均：$${a}x+\\dfrac{${b}}{x}\\ge 2\\sqrt{${a}x\\cdot\\dfrac{${b}}{x}}=2\\sqrt{${a * b}}=${2 * g * u * v}$`,
      `等号は $${a}x=\\dfrac{${b}}{x}$、$x^2=${frT(b, a)}$、$x=${frT(v, u)}$ のとき`,
    ],
    point: `「積が一定」なら和の最小は相加・相乗平均。等号が成り立つ $x$ が範囲内にあることを必ず確かめる。`,
  };
});

add("adv-abs-sum", "ineq", "絶対値の和の最小", 1, (t, F) => {
  const k = t.ri(4, 5), pts = [...new Set(Array.from({ length: k }, () => t.ri(-6, 9)))].sort((a, b) => a - b); need(pts.length === k);
  const f = (x) => pts.reduce((s, a) => s + Math.abs(x - a), 0);
  let mn = Infinity; for (let x = -10; x <= 12; x += 0.5) mn = Math.min(mn, f(x));
  const med = pts[Math.floor((k - 1) / 2)]; need(f(med) === mn);
  return {
    q: `$f(x)=${pts.map(a => `|x${cfn(-a, "")}|`).join("+")}$ の最小値を求めよ。`,
    form: `$${F.n(mn)}$`,
    steps: [
      `$|x-a|$ は数直線上の $x$ と $a$ の距離。$f(x)$ は ${pts.join("、")} からの距離の和`,
      k % 2 ? `点が奇数個なので、真ん中の点 $x=${med}$ で最小` : `点が偶数個なので、真ん中の2点 $${pts[1]}\\le x\\le ${pts[2]}$ で最小（一定）`,
      `$f(${med})=${pts.map(a => Math.abs(med - a)).join("+")}=${mn}$`,
    ],
    point: `距離の和 $\\sum|x-a_i|$ は中央値で最小。外側の2点の組ごとに「間にいれば距離の和は一定」と考える。`,
  };
});

add("adv-xy-range", "ineq", "実数条件で範囲を求める", 2, (t, F) => {
  const m = t.ri(1, 4), K = 3 * m * m;
  return {
    q: `実数 $x,\\ y$ が $x^2+xy+y^2=${K}$ を満たすとき、$x+y$ の最大値と、$xy$ の最小値・最大値を求めよ。`,
    form: `$x+y$ の最大値 $${F.n(2 * m)}$、$xy$ の最小値 $${F.n(-K)}$、最大値 $${F.n(m * m)}$`,
    steps: [
      `$s=x+y$、$p=xy$ とおくと $s^2-p=${K}$、$p=s^2-${K}$`,
      `$x,\\ y$ は $t^2-st+p=0$ の2つの実数解。判別式 $s^2-4p\\ge 0$ に代入して $s^2-4(s^2-${K})\\ge 0$、$s^2\\le ${4 * m * m}$、$-${2 * m}\\le s\\le ${2 * m}$`,
      `$x+y$ の最大は $${2 * m}$。$p=s^2-${K}$ で $0\\le s^2\\le ${4 * m * m}$ より $-${K}\\le p\\le ${m * m}$`,
    ],
    point: `対称式の条件は $x+y$ と $xy$ に直す。$x,\\ y$ が実数という条件は「2次方程式の判別式 $\\ge 0$」で表す。`,
  };
});

add("adv-cauchy3", "ineq", "1次の条件と2乗の和の最小", 2, (t, F) => {
  const a = t.ri(1, 3), b = t.ri(1, 3), c = t.ri(1, 3), d = t.ri(1, 12), S = a * a + b * b + c * c;
  return {
    q: `実数 $x,\\ y,\\ z$ が $${cf1(a, "x")}+${cf1(b, "y")}+${cf1(c, "z")}=${d}$ を満たすとき、$x^2+y^2+z^2$ の最小値と、そのときの $x$ を求めよ。`,
    form: `最小値 $${F.fr(d * d, S)}$（$x=${F.fr(a * d, S)}$）`,
    steps: [
      `コーシー・シュワルツの不等式：$(${a * a}+${b * b}+${c * c})(x^2+y^2+z^2)\\ge(${cf1(a, "x")}+${cf1(b, "y")}+${cf1(c, "z")})^2=${d * d}$`,
      `よって $x^2+y^2+z^2\\ge ${frT(d * d, S)}$`,
      `等号は $x:y:z=${a}:${b}:${c}$ のとき。$x=${a}k$ などを条件に入れて $k=${frT(d, S)}$、$x=${frT(a * d, S)}$`,
    ],
    point: `「1次式が一定のとき2乗の和の最小」はコーシー・シュワルツ。図形的には、原点から平面までの距離の2乗。`,
  };
});

add("adv-abs-ineq-count", "ineq", "絶対値の不等式と整数の個数", 1, (t, F) => {
  const a = t.ri(-5, 3), b = t.ri(a + 1, 6), c = t.ri(b - a, b - a + 8);
  let cnt = 0; for (let x = -40; x <= 40; x++) if (Math.abs(x - a) + Math.abs(x - b) <= c) cnt++;
  const lo = red(a + b - c, 2), hi = red(a + b + c, 2);
  return {
    q: `不等式 $|x${cfn(-a, "")}|+|x${cfn(-b, "")}|\\le ${c}$ を解け。また、これを満たす整数 $x$ の個数を求めよ。`,
    form: `$${F.fr(...lo)}\\le x\\le ${F.fr(...hi)}$、整数は $${F.n(cnt)}$ 個`,
    steps: [
      `$${a}\\le x\\le ${b}$ では左辺は一定で $${b - a}$（$\\le ${c}$ なので成り立つ）`,
      `$x>${b}$ では $2x${cfn(-(a + b), "")}\\le ${c}$、$x\\le ${fT(hi)}$。$x<${a}$ では $${a + b}-2x\\le ${c}$、$x\\ge ${fT(lo)}$`,
      `合わせて $${fT(lo)}\\le x\\le ${fT(hi)}$。整数は $${cnt}$ 個`,
    ],
    point: `絶対値が2つあれば、中身が0になる点で区間を3つに分ける。数直線の「距離の和」と考えると見通しがよい。`,
  };
});

add("adv-always-pos", "ineq", "すべての x で成り立つ条件", 1, (t, F) => {
  const r1 = t.ri(-4, 3), r2 = t.ri(r1 + 1, 5), p = r1 + r2, q = -r1 * r2;
  return {
    q: `すべての実数 $x$ について $x^2-2ax${cfn(p, "a")}${cfn(q, "")}>0$ が成り立つような定数 $a$ の値の範囲を求めよ。`,
    form: `$${F.n(r1)}<a<${F.n(r2)}$`,
    steps: [
      `下に凸の放物線なので、$x$ 軸と共有点をもたなければよい：判別式 $\\dfrac{D}{4}<0$`,
      `$\\dfrac{D}{4}=a^2-(${poly([p, q], "a")})=${poly([1, -p, -q], "a")}<0$`,
      `$${xm(r1, "a")}${xm(r2, "a")}<0$ より $${r1}<a<${r2}$`,
    ],
    point: `「すべての $x$ で正」は、グラフが $x$ 軸より上にあること。下に凸なら判別式 $<0$ だけでよい。`,
  };
});

add("adv-interval-pos", "ineq", "区間で成り立つ条件（場合分け）", 3, (t, F) => {
  const s = t.ri(1, 5), m = t.ri(1, 5), b = s * s; need(s !== m);
  const T = s < m ? [s, 1] : red(m * m + b, 2 * m);
  // 数値で確かめる
  const ok = (a) => { for (let x = 0; x <= m + 1e-9; x += m / 400) if (x * x - 2 * a * x + b < -1e-9) return false; return true; };
  const tv = T[0] / T[1]; need(ok(tv - 1e-6) && !ok(tv + 0.01));
  return {
    q: `$0\\le x\\le ${m}$ のすべての $x$ について $x^2-2ax+${b}\\ge 0$ が成り立つような定数 $a$ の値の範囲を求めよ。`,
    form: `$a\\le ${F.fr(...T)}$`,
    steps: [
      `$f(x)=(x-a)^2+${b}-a^2$。軸 $x=a$ の位置で場合分けして、区間での最小値 $\\ge 0$ を考える`,
      `$a\\le 0$：最小 $f(0)=${b}>0$ で成り立つ。$0<a<${m}$：最小 $${b}-a^2\\ge 0$ より $a\\le ${s}$。$a\\ge ${m}$：最小 $f(${m})=${m * m + b}-${2 * m}a\\ge 0$ より $a\\le ${frT(m * m + b, 2 * m)}$`,
      s < m ? `$${s}<${m}$ なので、$0<a\\le ${s}$ が成り立ち、$a\\ge ${m}$ では成り立たない（$${frT(m * m + b, 2 * m)}<${m}$）。合わせて $a\\le ${s}$`
        : `$0<a<${m}$ はすべて成り立ち、$${m}\\le a\\le ${frT(m * m + b, 2 * m)}$ も成り立つ。合わせて $a\\le ${fT(T)}$`,
    ],
    point: `区間つきの「つねに成り立つ」は、区間での最小値 $\\ge 0$。軸が区間の左・中・右のどこにあるかで場合分けし、最後にまとめる。`,
  };
});

const WEIGHTS = [[2, 2], [2, 3], [3, 2], [3, 3], [2, 4], [4, 2]];
add("adv-weighted-amgm", "ineq", "重みつきの相加・相乗平均", 3, (t, F) => {
  const [a, b] = t.pick(WEIGHTS), k = t.ri(1, 2), n = 1 + a + b, S = n * k, mx = k ** n * a ** a * b ** b;
  need(mx <= 200000);
  // 数値で確かめる（格子で探す）
  let best = 0; for (let x = 0.05; x < S; x += S / 200) for (let y = 0.05; x + y < S; y += S / 200) best = Math.max(best, x * y ** a * (S - x - y) ** b);
  need(best <= mx * (1 + 1e-9) && best > mx * 0.97);
  const yz = `y${a === 1 ? "" : `^{${a}}`}z${b === 1 ? "" : `^{${b}}`}`;
  return {
    q: `正の数 $x,\\ y,\\ z$ が $x+y+z=${S}$ を満たすとき、$x${yz}$ の最大値と、そのときの $y$ を求めよ。`,
    form: `最大値 $${F.n(mx)}$（$y=${F.n(a * k)}$）`,
    steps: [
      `$y$ を $${a}$ 等分、$z$ を $${b}$ 等分して、$x$ と合わせて $${n}$ 個の正の数で相加・相乗平均：$\\dfrac{x+${a}\\cdot\\frac{y}{${a}}+${b}\\cdot\\frac{z}{${b}}}{${n}}\\ge\\sqrt[${n}]{x\\left(\\frac{y}{${a}}\\right)^{${a}}\\left(\\frac{z}{${b}}\\right)^{${b}}}$`,
      `左辺は $\\dfrac{${S}}{${n}}=${k}$ なので $x${yz}\\le ${k}^{${n}}\\cdot ${a}^{${a}}\\cdot ${b}^{${b}}=${mx}$`,
      `等号は $x=\\dfrac{y}{${a}}=\\dfrac{z}{${b}}=${k}$、つまり $y=${a * k}$、$z=${b * k}$ のとき`,
    ],
    point: `指数がちがう積の最大は、指数の数だけ等分して相加・相乗平均。等号の条件「等分したものが全部等しい」から最大になる点が出る。`,
  };
});

add("adv-lattice-abs", "ineq", "絶対値の不等式の格子点", 1, (t, F) => {
  const c = t.ri(1, 2), n = t.ri(3, 12);
  let cnt = 0; for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) if (Math.abs(x) + c * Math.abs(y) <= n) cnt++;
  const Y = Math.floor(n / c);
  return {
    q: `$|x|+${c === 1 ? "" : c}|y|\\le ${n}$ を満たす整数の組 $(x,\\ y)$ の個数を求めよ。`,
    form: `$${F.n(cnt)}$ 個`,
    steps: [
      `$y$ を固定すると $|x|\\le ${n}-${c === 1 ? "" : c}|y|$ で、$x$ は $2(${n}-${c === 1 ? "" : c}|y|)+1$ 個（$|y|\\le ${Y}$）`,
      `$y=0$ で $${2 * n + 1}$ 個。$y=\\pm 1,\\ \\ldots,\\ \\pm ${Y}$ はそれぞれ2倍して足す`,
      `合計 $${cnt}$ 個`,
    ],
    point: `格子点は1つの文字を固定して、もう1つの文字の個数を数えて足す。図形の対称性（上下・左右）を使うと計算が半分になる。`,
  };
});

add("adv-int-triangle", "ineq", "整数の辺の三角形の個数", 2, (t, F) => {
  const n = t.ri(9, 30), by = {};
  let cnt = 0; for (let a = 1; a <= n; a++) for (let b = a; a + b < n; b++) { const c = n - a - b; if (c >= b && a + b > c) { cnt++; by[c] = (by[c] ?? 0) + 1; } }
  need(cnt >= 2);
  return {
    q: `3辺の長さがすべて整数で、周の長さが $${n}$ の三角形は何種類あるか（合同なものは同じとする）。`,
    form: `$${F.n(cnt)}$ 種類`,
    steps: [
      `3辺を $a\\le b\\le c$ とすると、三角形の条件は $a+b>c$。$a+b=${n}-c$ なので $${n}-c>c$、$c<${n / 2}$。また $c\\ge\\dfrac{${n}}{3}$`,
      `最大の辺 $c$ ごとに $(a,\\ b)$ を数える：${Object.entries(by).map(([c, v]) => `$c=${c}$ で ${v} 個`).join("、")}`,
      `合計 $${cnt}$ 種類`,
    ],
    point: `三角形の条件は「いちばん長い辺 < 残り2辺の和」だけ確かめればよい。最大の辺で場合分けすると数えもれが出にくい。`,
  };
});

const LOGP = { 2: [0.3010, Math.log10(2)], 3: [0.4771, Math.log10(3)], 5: [0.6990, Math.log10(5)], 7: [0.8451, Math.log10(7)] };
add("adv-compare-powers", "ineq", "累乗の大小", 3, (t, F) => {
  const Tg = t.ri(8, 20), items = [2, 3, 5, 7].map(p => { const e = Math.round(Tg / LOGP[p][1]); return { p, e, ap: e * LOGP[p][0], tr: e * LOGP[p][1] }; });
  const sa = [...items].sort((x, y) => x.ap - y.ap), st = [...items].sort((x, y) => x.tr - y.tr);
  need(sa.every((x, i) => x === st[i]) && sa.every((x, i) => i === 0 || x.ap - sa[i - 1].ap > 0.02));
  const ch = t.shuffle(items), big = ch.indexOf(sa[3]), small = ch.indexOf(sa[0]);
  return {
    q: `次の4つの数のうち、最も大きいものと最も小さいものを選べ。ただし $\\log_{10}2=0.3010$、$\\log_{10}3=0.4771$、$\\log_{10}7=0.8451$ とする。`,
    choices: ch.map(x => `$${x.p}^{${x.e}}$`),
    form: `最も大きい ${F.ch(big, 4)}、最も小さい ${F.ch(small, 4)}`,
    steps: [
      `常用対数で比べる（$\\log_{10}5=1-\\log_{10}2=0.6990$）`,
      ch.map(x => `$\\log_{10}${x.p}^{${x.e}}=${x.e}\\times ${LOGP[x.p][0].toFixed(4)}=${x.ap.toFixed(4)}$`).join("、"),
      `最大は $${sa[3].p}^{${sa[3].e}}$、最小は $${sa[0].p}^{${sa[0].e}}$`,
    ],
    point: `底も指数もちがう累乗は、対数をとって「指数×log」で比べる。指数をそろえる（$2^{30}=(2^3)^{10}=8^{10}$ など）方法も使える。`,
  };
});

add("adv-sqrt-ineq", "ineq", "無理不等式", 3, (t, F) => {
  const b = t.ri(0, 4), r2 = t.ri(b + 2, b + 5), r1 = 2 * b + 1 - r2, a = b * b - r1 * r2;
  need(-a < b);
  const ok = (x) => x + a >= 0 && Math.sqrt(x + a) > x - b;
  for (let x = -a - 5; x <= r2 + 5; x += 0.25) need(ok(x) === (x >= -a && x < r2));
  return {
    q: `不等式 $\\sqrt{x${cfn(a, "")}}>x${cfn(-b, "")}$ を解け。`,
    form: `$${F.n(-a)}\\le x<${F.n(r2)}$`,
    steps: [
      `根号の中は $0$ 以上：$x\\ge ${-a}$`,
      `右辺が負（$x<${b}$）なら、左辺 $\\ge 0$ なのでつねに成り立つ：$${-a}\\le x<${b}$`,
      `右辺が $0$ 以上（$x\\ge ${b}$）なら両辺を2乗：$x${cfn(a, "")}>${xm(b)}^2$、$${poly([1, -(2 * b + 1), b * b - a])}<0$、$${r1}<x<${r2}$。$x\\ge ${b}$ と合わせて $${b}\\le x<${r2}$`,
      `まとめて $${-a}\\le x<${r2}$`,
    ],
    point: `$\\sqrt{A}>B$ は「$B<0$（と $A\\ge 0$）」と「$B\\ge 0$ かつ $A>B^2$」に分ける。2乗してよいのは両辺が0以上のときだけ。`,
  };
});

add("adv-log-ineq", "ineq", "対数不等式", 2, (t, F) => {
  const a = t.ri(-3, 3), i = t.ri(0, 2), j = t.ri(i + 1, 4), u = 2 ** i, v = 2 ** j, b = a + v - u, r = b + u, c = i + j;
  return {
    q: `不等式 $\\log_2(x${cfn(-a, "")})+\\log_2(x${cfn(-b, "")})\\le ${c}$ を解け。`,
    form: `$${F.n(b)}<x\\le ${F.n(r)}$`,
    steps: [
      `真数条件：$x>${a}$ かつ $x>${b}$ より $x>${b}$`,
      `左辺をまとめて $\\log_2(x${cfn(-a, "")})(x${cfn(-b, "")})\\le\\log_2 ${2 ** c}$。底 $2>1$ なので $(x${cfn(-a, "")})(x${cfn(-b, "")})\\le ${2 ** c}$`,
      `$${poly([1, -(a + b), a * b - 2 ** c])}\\le 0$、$${xm(a + b - r)}${xm(r)}\\le 0$ より $${a + b - r}\\le x\\le ${r}$。真数条件と合わせて $${b}<x\\le ${r}$`,
    ],
    point: `対数不等式は、まず真数条件。底が1より大きければ真数の大小は同じ向き（1より小さければ逆）。`,
  };
});

export const COURSE = makeCourse({ key: "math-adv", name: "難関大数学", short: "難関大数学", fields: FIELDS, levels: LEVELS, types: T });
