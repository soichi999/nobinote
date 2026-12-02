// 毎日の難関大数学：2次試験で差がつく考え方（整数・場合の数・漸化式・微積・図形）の短い問題。
// 問題文・解説はすべてこのアプリ用に自作。数値は seed（種）から決まる。作りは math_kit.js を参照。
import { collector, makeCourse, need, gcd, comb, red, poly, cf1, cfn, par, frT, radT, sgnBox } from "./math_kit.js";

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
  const m = t.ri(1, 3), N1 = 2 * m ** 3, N2 = m ** 3, g = gcd(gcd(N1, N2), 6), n1 = N1 / g, n2 = N2 / g, d = 6 / g;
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

export const COURSE = makeCourse({ key: "math-adv", name: "難関大数学", short: "難関大数学", fields: FIELDS, levels: LEVELS, types: T });
