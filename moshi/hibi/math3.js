// 日々トレ（juken_app/app/lib）からコピー。直すときは元を直して tools/hibi/sync.mjs を動かす
// 数学の追加単元（集合と命題・式と証明・軌跡と領域・三角関数のグラフ・曲線の長さ・推定と検定・媒介変数と極座標・n進法）の問題パターン。
// 形は math2.js と同じ（答えはア・イ…の枠に数字や「−」をマーク、選ぶ問題は ⓪〜 の枠）。問題文・解説はこのアプリ用に自作。
// 型：{ id, u(まとめた単元), c(もとの科目), lv(1〜5), title, gen(t, F) → { q, form, steps, point, choices? } }
import { rng } from "./mc.js";

const LBL = [..."アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモ"];
const CIRC = [..."⓪①②③④⑤⑥⑦⑧⑨"];
class Retry extends Error {}
const need = (c) => { if (!c) throw new Retry(); };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
// 分数 [分子, 分母]（約分ずみ・分母は正）
const fr = (n, d) => { need(d !== 0); const g = gcd(n, d) || 1; const s = d < 0 ? -1 : 1; return [(s * n) / g, (s * d) / g]; };
const fadd = ([a, b], [c, d]) => fr(a * d + b * c, b * d);
const ftex = ([n, d]) => (d === 1 ? `${n}` : `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${d}}`);

class Form {
  constructor() { this.k = 0; this.ans = {}; this.opts = {}; }
  box(ch) { const l = LBL[this.k++]; this.ans[l] = ch; return `[${l}]`; }
  // 整数：1けたずつ枠、負なら先頭の枠が「−」
  n(v) { need(Number.isInteger(v)); return (v < 0 ? this.box("−") : "") + [...String(Math.abs(v))].map((c) => this.box(c)).join(""); }
  // 分数（整数なら整数の枠）。符号は先頭の枠
  f([num, den]) { if (den === 1) return this.n(num); return (num < 0 ? this.box("−") : "") + `\\dfrac{${this.n(Math.abs(num))}}{${this.n(den)}}`; }
  // 数字の並び（n進法の答えなど）
  digits(s) { return [...String(s)].map((c) => this.box(c)).join(""); }
  // 小数：v は 10^k 倍した整数。k けたの小数で枠を作る（例 dec(4608, 2) → 46.08）
  dec(v, k) {
    need(Number.isInteger(v));
    const s = String(Math.abs(v)).padStart(k + 1, "0");
    return (v < 0 ? this.box("−") : "") + this.digits(s.slice(0, -k)) + "." + this.digits(s.slice(-k));
  }
  // 選ぶ問題の枠：⓪〜 の n 個から i 番を選ぶ
  ch(i, n) { const l = LBL[this.k++]; this.ans[l] = String(i); this.opts[l] = Array.from({ length: n }, (_, j) => String(j)); return `[${l}]`; }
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
// x-a の形（a=0 なら x）
const xm = (a, v = "x") => (a === 0 ? v : `${v}${a > 0 ? "-" : "+"}${Math.abs(a)}`);
// 符号つきの定数項（0なら空）
const sg = (v) => (v ? (v > 0 ? "+" : "-") + Math.abs(v) : "");
// かっこつきの数（負ならかっこ）
const pa = (v) => (v < 0 ? `(${v})` : `${v}`);
// 根号つきの項：coef·√root·s
const rt = (coef, root, s, first) => {
  if (!coef) return "";
  const a = Math.abs(coef);
  return (coef < 0 ? "-" : first ? "" : "+") + (a === 1 && (root || s) ? "" : a) + (root ? `\\sqrt{${root}}` : "") + s;
};
const rts = (list) => { let s = ""; for (const [c, r, v] of list) s += rt(c, r, v, !s); return s || "0"; };
// π の分数倍：[n, d] → \dfrac{n}{d}\pi
const pit = ([n, d]) => {
  const a = Math.abs(n), sgn = n < 0 ? "-" : "";
  if (d === 1) return `${sgn}${a === 1 ? "" : a}\\pi`;
  return `${sgn}\\dfrac{${a === 1 ? "" : a}\\pi}{${d}}`;
};
const pr = (s) => (/[+-]/.test(s) ? `(${s})` : s);
const sq = (s) => `${pr(s)}^2`;
const circTex = (p, q, r2) => `${sq(xm(p))}+${sq(xm(q, "y"))}=${r2}`.replace("(x)^2", "x^2").replace("(y)^2", "y^2");

const T = [];
const add = (id, u, c, lv, title, gen) => T.push({ id, u, c, lv, title, gen });

/* ================= 集合と命題（数学Ⅰ） ================= */
add("x6-setcount", "num", "Ⅰ", 1, "集合の要素の個数", (t, F) => {
  const a = t.pick([2, 3, 4, 5, 6]), b = t.pick([3, 4, 5, 6, 7, 9]), N = t.ri(50, 200);
  need(a < b && b % a !== 0);
  const L = lcm(a, b), na = Math.floor(N / a), nb = Math.floor(N / b), nab = Math.floor(N / L), u = na + nb - nab;
  const neither = t.ri(0, 1) === 1, ans = neither ? N - u : u;
  return {
    q: `$1$ から $${N}$ までの整数のうち、${neither ? `$${a}$ の倍数でも $${b}$ の倍数でもない` : `$${a}$ の倍数または $${b}$ の倍数である`}ものの個数を求めよ。`,
    form: `$${F.n(ans)}$ 個`,
    steps: [
      `$${a}$ の倍数の集合を $A$、$${b}$ の倍数の集合を $B$ とする。$n(A)=${na}$、$n(B)=${nb}$`,
      `$A\\cap B$ は $${L}$（最小公倍数）の倍数なので $n(A\\cap B)=${nab}$`,
      `$n(A\\cup B)=n(A)+n(B)-n(A\\cap B)=${na}+${nb}-${nab}=${u}$`,
      ...(neither ? [`どちらの倍数でもないものは補集合：$${N}-${u}=${ans}$`] : []),
    ],
    point: "「または」は和集合。重なり（共通部分）を2回数えないように引く。",
    v: { N, a, b, neither },
  };
});

// 必要条件・十分条件（p⇒q, q⇒p を調べる）
const NS_CHOICES = ["必要十分条件である", "必要条件であるが、十分条件ではない", "十分条件であるが、必要条件ではない", "必要条件でも十分条件でもない"];
add("x6-necsuf", "num", "Ⅰ", 2, "必要条件・十分条件", (t, F) => {
  const a = t.ri(1, 5), b = t.ri(1, 5), sa = t.pick([1, -1]);
  const quad = (r1, r2) => P([[1, "x^2"], [-(r1 + r2), "x"], [r1 * r2, ""]]);
  const lo = Math.min(a * sa, -b), hi = Math.max(a * sa, b);
  // [p の文, q の文, p(x[,y]), q(x[,y]), 変数の数, p⇒q, q⇒p]
  const all = [
    () => [`$x=${a * sa}$`, `$x^2=${a * a}$`, (x) => x === a * sa, (x) => x * x === a * a, 1, true, false],
    () => { need(a > b); return [`$x>${a}$`, `$x>${b}$`, (x) => x > a, (x) => x > b, 1, true, false]; },
    () => [`$|${xm(a * sa)}|<${b}$`, `$${a * sa - b}<x<${a * sa + b}$`, (x) => Math.abs(x - a * sa) < b, (x) => a * sa - b < x && x < a * sa + b, 1, true, true],
    () => { need(lo < hi); return [`$${quad(lo, hi)}=0$`, `$x=${lo}$`, (x) => (x - lo) * (x - hi) === 0, (x) => x === lo, 1, false, true]; },
    () => [`$x^2<${a * a}$`, `$x<${a}$`, (x) => x * x < a * a, (x) => x < a, 1, true, false],
    () => [`$x>${a}$`, `$x^2>${a * a}$`, (x) => x > a, (x) => x * x > a * a, 1, true, false],
    () => { need(lo < hi); return [`$x>${lo}$`, `$x<${hi}$`, (x) => x > lo, (x) => x < hi, 1, false, false]; },
    () => { need(lo < hi); return [`$${quad(lo, hi)}<0$`, `$${lo}<x<${hi}$`, (x) => (x - lo) * (x - hi) < 0, (x) => lo < x && x < hi, 1, true, true]; },
    () => [`$x\\ge ${a * sa}$`, `$x>${a * sa}$`, (x) => x >= a * sa, (x) => x > a * sa, 1, false, true],
    () => [`$x=0$ かつ $y=0$`, `$x^2+y^2=0$`, (x, y) => x === 0 && y === 0, (x, y) => x * x + y * y === 0, 2, true, true],
    () => [`$xy=0$`, `$x=0$`, (x, y) => x * y === 0, (x) => x === 0, 2, false, true],
    () => [`$x+y>0$ かつ $xy>0$`, `$x>0$ かつ $y>0$`, (x, y) => x + y > 0 && x * y > 0, (x, y) => x > 0 && y > 0, 2, true, true],
    () => [`$x>${a}$ かつ $y>${b}$`, `$x+y>${a + b}$`, (x, y) => x > a && y > b, (x, y) => x + y > a + b, 2, true, false],
  ];
  let [pt, qt, pf, qf, nv, pq, qp] = t.pick(all)();
  if (t.ri(0, 1)) [pt, qt, pf, qf, pq, qp] = [qt, pt, qf, pf, qp, pq];
  const ans = pq && qp ? 0 : qp ? 1 : pq ? 2 : 3;
  // 反例を整数でさがす
  const ce = (A, B) => {
    for (let s = 0; s <= 15; s++) for (const x of [s, -s]) {
      if (nv === 1) { if (A(x) && !B(x)) return `$x=${x}$`; continue; }
      for (let w = 0; w <= 8; w++) for (const y of [w, -w]) if (A(x, y) && !B(x, y)) return `$(x,\\ y)=(${x},\\ ${y})$`;
    }
    throw new Retry();
  };
  const line = (from, to, ok, A, B) => `$${from}\\Rightarrow ${to}$ は${ok ? "真" : `偽（反例：${ce(A, B)}）`}`;
  return {
    q: `${nv === 1 ? "実数 $x$" : "実数 $x,\\ y$"} についての条件 $p,\\ q$ を次のように定める。<br>$p$：${pt}<br>$q$：${qt}<br>$p$ は $q$ であるための何か。⓪〜③のうちから一つ選べ。`,
    choices: NS_CHOICES,
    form: `$p$ は $q$ であるための ${F.ch(ans, 4)}`,
    steps: [line("p", "q", pq, pf, qf), line("q", "p", qp, qf, pf), `$p\\Rightarrow q$ が真なら $p$ は十分条件、$q\\Rightarrow p$ が真なら $p$ は必要条件。よって ${CIRC[ans]}`],
    point: "矢印の出る側が十分条件、矢印の先が必要条件。「$p\\Rightarrow q$」なら $p$ は十分、$q$ は必要。",
    v: { pf, qf, nv, ans },
  };
});

// 否定・対偶
const REL = { ">": (x, a) => x > a, "\\ge": (x, a) => x >= a, "<": (x, a) => x < a, "\\le": (x, a) => x <= a };
const NEG = { ">": "\\le", "\\ge": "<", "<": "\\ge", "\\le": ">" };
const BAD = { ">": "<", "\\ge": "\\le", "<": ">", "\\le": "\\ge" }; // よくある「向きだけ逆にする」まちがい
add("x6-negate", "num", "Ⅰ", 2, "否定と対偶", (t, F) => {
  const a = t.ri(-4, 5), b = t.ri(-4, 5), kind = t.pick(["and", "or", "all", "contra"]);
  const r1 = t.pick(Object.keys(REL)), r2 = t.pick(Object.keys(REL));
  const ct = (v, r, c) => `$${v}${r} ${c}$`;
  const two = (ra, rb, j) => ({ text: `${ct("x", ra, a)} ${j === "and" ? "かつ" : "または"} ${ct("y", rb, b)}`, f: (x, y) => (j === "and" ? REL[ra](x, a) && REL[rb](y, b) : REL[ra](x, a) || REL[rb](y, b)) });
  let qtext, right, wrong, steps, point, v;
  if (kind === "and" || kind === "or") {
    const sw = kind === "and" ? "or" : "and";
    const orig = two(r1, r2, kind);
    right = two(NEG[r1], NEG[r2], sw);
    wrong = [two(NEG[r1], NEG[r2], kind), two(BAD[r1], BAD[r2], sw), two(r1, r2, sw)];
    qtext = `実数 $x,\\ y$ についての条件「${orig.text}」の否定として正しいものを、⓪〜③のうちから一つ選べ。`;
    steps = [`ド・モルガンの法則：「かつ」の否定は「または」、「または」の否定は「かつ」`, `$${r1}$ の否定は $${NEG[r1]}$、$${r2}$ の否定は $${NEG[r2]}$（等号がつくかどうかに注意）`, `よって「${right.text}」`];
    point = "$x>a$ の否定は $x\\le a$（$x<a$ ではない）。等号の行き先に気をつける。";
    v = { kind, orig: orig.f, ch: null };
  } else if (kind === "all") {
    const B = t.ri(-4, 4), Cc = t.ri(-5, 5), r = t.pick([">", "\\ge"]);
    const ftx = P([[1, "x^2"], [B, "x"], [Cc, ""]]);
    const mk = (qq, rr) => ({ text: `${qq === "all" ? "すべての" : "ある"}実数 $x$ について $${ftx}${rr} 0$`, Q: qq, rel: rr });
    right = mk("some", NEG[r]);
    wrong = [mk("all", NEG[r]), mk("some", r), mk("all", BAD[r])];
    qtext = `命題「すべての実数 $x$ について $${ftx}${r} 0$」の否定として正しいものを、⓪〜③のうちから一つ選べ。`;
    steps = [`「すべての $x$ で〜」の否定は「ある $x$ で〜でない」`, `$${r}0$ の否定は $${NEG[r]}0$`, `よって「${right.text}」`];
    point = "「すべて」⇔「ある」を入れかえ、後ろの条件も否定する。両方そろって否定になる。";
    v = { kind, rel: r, B, Cc };
  } else {
    need(a !== b);
    const imp = (A, Bt) => ({ text: `${A.t} ならば ${Bt.t}`, A: A.f, B: Bt.f });
    const c = (r, k) => ({ t: ct("x", r, k), f: (x) => REL[r](x, k) });
    const Pp = c(r1, a), Qq = c(r2, b);
    right = imp(c(NEG[r2], b), c(NEG[r1], a));
    wrong = [imp(Qq, Pp), imp(c(NEG[r1], a), c(NEG[r2], b)), imp(c(BAD[r2], b), c(BAD[r1], a))];
    qtext = `実数 $x$ についての命題「${Pp.t} ならば ${Qq.t}」の対偶として正しいものを、⓪〜③のうちから一つ選べ。`;
    steps = [`「$p\\Rightarrow q$」の対偶は「$\\overline{q}\\Rightarrow\\overline{p}$」（入れかえて、両方否定）`, `$\\overline{q}$：${c(NEG[r2], b).t}、$\\overline{p}$：${c(NEG[r1], a).t}`, `よって「${right.text}」`];
    point = "逆（入れかえるだけ）・裏（否定するだけ）・対偶（両方）を区別する。もとの命題と真偽が一致するのは対偶。";
    v = { kind, P: Pp.f, Q: Qq.f };
  }
  const list = t.shuffle([right, ...wrong]);
  need(new Set(list.map((x) => x.text)).size === 4);
  const ans = list.indexOf(right);
  v.ch = list;
  v.ans = ans;
  return { q: qtext, choices: list.map((x) => x.text), form: `正しいのは ${F.ch(ans, 4)}`, steps, point, v };
});

add("x6-incl", "num", "Ⅰ", 3, "条件と集合の包含（定数の範囲）", (t, F) => {
  const a = t.pick([-4, -3, -2, -1, 1, 2, 3, 4]), r = t.ri(1, 7), mode = t.pick(["suf", "nec"]);
  const k = mode === "suf" ? Math.abs(a) + r : r - Math.abs(a);
  need(k >= 1);
  return {
    q: `実数 $x$ についての条件 $p:\\ |${xm(a)}|<${r}$、$q:\\ |x|<k$（$k$ は自然数）を考える。$p$ が $q$ であるための${mode === "suf" ? "十分条件" : "必要条件"}となるような $k$ の${mode === "suf" ? "最小値" : "最大値"}を求めよ。`,
    form: `$k=${F.n(k)}$`,
    steps: [
      `$p$ を満たす $x$ の集合 $P$ は $${a - r}<x<${a + r}$、$q$ の集合 $Q$ は $-k<x<k$`,
      mode === "suf" ? `$p$ が十分条件 ⇔ $p\\Rightarrow q$ ⇔ $P\\subset Q$：$-k\\le ${a - r}$ かつ $${a + r}\\le k$` : `$p$ が必要条件 ⇔ $q\\Rightarrow p$ ⇔ $Q\\subset P$：$${a - r}\\le -k$ かつ $k\\le ${a + r}$`,
      mode === "suf" ? `$k\\ge ${Math.abs(a) + r}$ なので最小の $k$ は $${k}$` : `$k\\le ${k}$ なので最大の $k$ は $${k}$`,
    ],
    point: "「$p\\Rightarrow q$ が真」は「$p$ の集合が $q$ の集合にふくまれる」。数直線で、はしの等号が入るかも確かめる。",
    v: { a, r, mode },
  };
});

add("x6-incl2", "num", "Ⅰ", 4, "2次不等式と十分条件・必要条件", (t, F) => {
  const al = t.ri(-4, 2), be = al + t.ri(2, 6), m = t.ri(al - 2, be + 2), mode = t.pick(["suf", "nec"]);
  need(2 * m !== al + be);
  const k = mode === "suf" ? Math.max(be - m, m - al) : Math.min(m - al, be - m);
  need(k >= 1);
  return {
    q: `実数 $x$ についての条件 $p:\\ ${P([[1, "x^2"], [-(al + be), "x"], [al * be, ""]])}\\le 0$、$q:\\ |${xm(m)}|\\le k$（$k$ は自然数）を考える。$p$ が $q$ であるための${mode === "suf" ? "十分条件" : "必要条件"}となるような $k$ の${mode === "suf" ? "最小値" : "最大値"}を求めよ。`,
    form: `$k=${F.n(k)}$`,
    steps: [
      `$p$：$${pr(xm(al))}${pr(xm(be))}\\le0$ より $${al}\\le x\\le ${be}$`,
      `$q$：$${m}-k\\le x\\le ${m}+k$`,
      mode === "suf" ? `$p\\Rightarrow q$ となるには $${m}-k\\le ${al}$ かつ $${be}\\le ${m}+k$、つまり $k\\ge ${m - al}$ かつ $k\\ge ${be - m}$` : `$q\\Rightarrow p$ となるには $${al}\\le ${m}-k$ かつ $${m}+k\\le ${be}$、つまり $k\\le ${m - al}$ かつ $k\\le ${be - m}$`,
      `両方を満たす${mode === "suf" ? "最小" : "最大"}の自然数は $k=${k}$`,
    ],
    point: "2次不等式を解いて区間にし、区間どうしの「ふくまれる」関係で考える。両はしの条件を両方満たす必要がある。",
    detail: [
      `方針：条件を「それを満たす $x$ の集合（数直線の区間）」に直す。「$p\\Rightarrow q$ が真」は「$p$ の区間が $q$ の区間にすっぽり入る」と同じなので、区間のはしを比べればよい。`,
      `$p$ を解く：$${P([[1, "x^2"], [-(al + be), "x"], [al * be, ""]])}=${pr(xm(al))}${pr(xm(be))}$ と因数分解できる。$x^2$ の係数が正なので「$\\le0$」は2つの解のあいだで、$P:\\ ${al}\\le x\\le ${be}$。`,
      `$q$ を解く：$|${xm(m)}|\\le k$ は $-k\\le ${xm(m)}\\le k$ のことなので、$Q:\\ ${m}-k\\le x\\le ${m}+k$（中心 $${m}$、半径 $k$ の区間）。`,
      mode === "suf"
        ? `十分条件 ⇔ $p\\Rightarrow q$ ⇔ $P\\subset Q$。区間 $[${al},\\ ${be}]$ が $[${m}-k,\\ ${m}+k]$ に入るには、左はし $${m}-k\\le ${al}$ と右はし $${be}\\le ${m}+k$ の両方が必要。`
        : `必要条件 ⇔ $q\\Rightarrow p$ ⇔ $Q\\subset P$。区間 $[${m}-k,\\ ${m}+k]$ が $[${al},\\ ${be}]$ に入るには、左はし $${al}\\le ${m}-k$ と右はし $${m}+k\\le ${be}$ の両方が必要。`,
      mode === "suf"
        ? `計算：$k\\ge ${m}-(${al})=${m - al}$、$k\\ge ${be}-${pa(m)}=${be - m}$。両方を満たすのは $k\\ge ${k}$ なので、最小の自然数は $k=${k}$。`
        : `計算：$k\\le ${m}-(${al})=${m - al}$、$k\\le ${be}-${pa(m)}=${be - m}$。両方を満たすのは $k\\le ${k}$ なので、最大の自然数は $k=${k}$。`,
      `確かめ：$k=${k}$ のとき $Q$ は $${m - k}\\le x\\le ${m + k}$。$P$ は $${al}\\le x\\le ${be}$ なので、${mode === "suf" ? "$P$ が $Q$ の中に入っている" : "$Q$ が $P$ の中に入っている"}。不等号に等号がついているので、はしが重なってもよい。`,
      `よくあるまちがい：十分条件と必要条件の向き（どちらがどちらにふくまれるか）を逆にする。また、はしの条件を片方だけ見て、もう片方を忘れる。`,
    ],
    v: { al, be, m, mode },
  };
});

/* ================= 式と証明（数学Ⅱ） ================= */
add("x6-identity", "num", "Ⅱ", 2, "恒等式の係数決定", (t, F) => {
  const h = t.pick([1, 2, -1, -2, 3]), a = t.pick([1, 2, 3, -1, -2]), b = t.ri(-5, 5), c = t.ri(-6, 6);
  const p = a, q = -2 * a * h + b, r = a * h * h - b * h + c;
  return {
    q: `等式 $${P([[p, "x^2"], [q, "x"], [r, ""]])}=a${sq(xm(h))}+b(${xm(h)})+c$ が $x$ についての恒等式となるように、定数 $a,\\ b,\\ c$ の値を定めよ。`,
    form: `$a=${F.n(a)},\\ b=${F.n(b)},\\ c=${F.n(c)}$`,
    steps: [
      `$x=${h}$ を代入すると右辺は $c$ だけ残る：$c=${pa(p)}\\cdot${pa(h)}^2+${pa(q)}\\cdot${pa(h)}+${pa(r)}=${c}$`,
      `$x^2$ の係数を比べて $a=${a}$`,
      `$x$ の係数を比べて $${P([[-2 * h, "a"]])}+b=${q}$ より $b=${q}${sg(2 * h * a)}=${b}$`,
    ],
    point: "恒等式は「すべての $x$ で成り立つ」。都合のよい値を代入するか、両辺の係数を比べる。",
    v: { p, q, r, h },
  };
});

add("x6-partfrac", "num", "Ⅱ", 2, "分数式の恒等式（部分分数分解）", (t, F) => {
  const al = t.ri(-3, 3), be = t.ri(-3, 3), A = t.pick([-3, -2, -1, 1, 2, 3, 4]), B = t.pick([-3, -2, -1, 1, 2, 3, 4]);
  need(al < be);
  const p = A + B, q = -(A * be + B * al);
  need(p !== 0 || q !== 0);
  return {
    q: `等式 $\\dfrac{${P([[p, "x"], [q, ""]])}}{${pr(xm(al))}${pr(xm(be))}}=\\dfrac{a}{${xm(al)}}+\\dfrac{b}{${xm(be)}}$ が $x$ についての恒等式となるように、定数 $a,\\ b$ の値を定めよ。`,
    form: `$a=${F.n(A)},\\ b=${F.n(B)}$`,
    steps: [
      `両辺に $${pr(xm(al))}${pr(xm(be))}$ を掛ける：$${P([[p, "x"], [q, ""]])}=a${pr(xm(be))}+b${pr(xm(al))}$`,
      `$x=${al}$ を代入：$${p * al + q}=${al - be}a$ より $a=${A}$`,
      `$x=${be}$ を代入：$${p * be + q}=${be - al}b$ より $b=${B}$`,
    ],
    point: "分母を払ってから、分母が0になる $x$ を代入すると1文字ずつ求まる。",
    v: { p, q, al, be },
  };
});

add("x6-amgmshift", "num", "Ⅱ", 3, "相加・相乗平均（ずらして使う）", (t, F) => {
  const c = t.pick([-3, -2, -1, 1, 2, 3, 4]), s = t.ri(1, 5), k = s * s;
  return {
    q: `$x>${c}$ のとき、$x+\\dfrac{${k}}{${xm(c)}}$ の最小値と、そのときの $x$ の値を求めよ。`,
    form: `最小値 $${F.n(c + 2 * s)}$（$x=${F.n(c + s)}$ のとき）`,
    steps: [
      `$x${c > 0 ? "-" : "+"}${Math.abs(c)}>0$ なので、$x=(${xm(c)})${sg(c)}$ と分けて $(${xm(c)})+\\dfrac{${k}}{${xm(c)}}${sg(c)}$ とする`,
      `相加平均と相乗平均の関係：$(${xm(c)})+\\dfrac{${k}}{${xm(c)}}\\ge 2\\sqrt{${k}}=${2 * s}$`,
      `等号は $${xm(c)}=\\dfrac{${k}}{${xm(c)}}$、つまり $${xm(c)}=${s}$、$x=${c + s}$ のとき。最小値は $${2 * s}${sg(c)}=${c + 2 * s}$`,
    ],
    point: "そのままでは積が定数にならないときは、分母と同じ形 $x-c$ を作ってから相加・相乗平均を使う。",
    v: { c, k },
  };
});

add("x6-amgm2", "num", "Ⅱ", 4, "積の形の最小値（相加・相乗平均）", (t, F) => {
  const d = t.pick([1, 2, 3]), u = t.ri(1, 3), w = t.ri(1, 3), m = d * u * u, k = d * w * w;
  need(m !== k || m > 1);
  const r = d * u * w, ans = m + k + 2 * r;
  return {
    q: `$x>0,\\ y>0$ のとき、$\\left(x+\\dfrac{${m}}{y}\\right)\\left(y+\\dfrac{${k}}{x}\\right)$ の最小値を求めよ。`,
    form: `$${F.n(ans)}$`,
    steps: [
      `展開する：$xy+${k}+${m}+\\dfrac{${m * k}}{xy}$`,
      `$xy>0$ なので $xy+\\dfrac{${m * k}}{xy}\\ge 2\\sqrt{${m * k}}=${2 * r}$`,
      `等号は $xy=${r}$ のとき成り立つ。最小値は $${m + k}+${2 * r}=${ans}$`,
    ],
    point: "それぞれのかっこに相加・相乗平均を使って掛けると、等号が同時に成り立たず答えがずれることがある。展開して1回で使う。",
    detail: [
      `方針：かっこごとに相加・相乗平均を使いたくなるが、2つの等号が同時に成り立つとは限らない。そこで先に展開し、「積が一定になる2つの正の数」の組を1つだけ作る。`,
      `展開：$x\\cdot y+x\\cdot\\dfrac{${k}}{x}+\\dfrac{${m}}{y}\\cdot y+\\dfrac{${m}}{y}\\cdot\\dfrac{${k}}{x}=xy+${k}+${m}+\\dfrac{${m * k}}{xy}$。`,
      `$xy=s$ とおくと、$x>0,\\ y>0$ より $s>0$。式は $s+\\dfrac{${m * k}}{s}+${m + k}$ になる。$s$ と $\\dfrac{${m * k}}{s}$ の積は $${m * k}$ で一定。`,
      `相加・相乗平均：$s+\\dfrac{${m * k}}{s}\\ge 2\\sqrt{s\\cdot\\dfrac{${m * k}}{s}}=2\\sqrt{${m * k}}=2\\times${r}=${2 * r}$。`,
      `等号は $s=\\dfrac{${m * k}}{s}$、つまり $s^2=${m * k}$、$xy=${r}$ のとき。たとえば $x=1,\\ y=${r}$ で実際に成り立つ。`,
      `よって最小値は $${m + k}+${2 * r}=${ans}$。`,
      `確かめ：$x=1,\\ y=${r}$ を代入すると $\\left(1+${ftex(fr(m, r))}\\right)(${r}+${k})=${ftex(fr(r + m, r))}\\times${r + k}=${ans}$ となり一致する。`,
      `よくあるまちがい：$x+\\dfrac{${m}}{y}\\ge2\\sqrt{\\dfrac{${m === 1 ? "" : m}x}{y}}$、$y+\\dfrac{${k}}{x}\\ge2\\sqrt{\\dfrac{${k === 1 ? "" : k}y}{x}}$ を掛けて $4\\sqrt{${m * k}}=${4 * r}$ とする。2つの等号の条件がそろわないので、${4 * r === ans ? "この数値ではたまたま一致するが、" : ""}一般には最小値にならない。`,
    ],
    v: { m, k },
  };
});

add("x6-amgmcond", "num", "Ⅱ", 4, "条件つきの最小値", (t, F) => {
  const u = t.ri(1, 4), w = t.ri(1, 4), s = t.pick([1, 2, 3]);
  need(u !== w);
  const A = u * u, B = w * w, v = fr((u + w) ** 2, s);
  return {
    q: `$x>0,\\ y>0,\\ x+y=${s}$ のとき、$\\dfrac{${A}}{x}+\\dfrac{${B}}{y}$ の最小値を求めよ。`,
    form: `$${F.f(v)}$`,
    steps: [
      `$x+y=${s}$ を使い、$\\left(\\dfrac{${A}}{x}+\\dfrac{${B}}{y}\\right)(x+y)$ を考える`,
      `展開：$${A}+${B}+\\dfrac{${A}y}{x}+\\dfrac{${B}x}{y}\\ge ${A + B}+2\\sqrt{${A * B}}=${(u + w) ** 2}$`,
      `等号は $${u === 1 ? "" : u}y=${w === 1 ? "" : w}x$ のとき（$x=\\dfrac{${s * u}}{${u + w}}$）成り立つ`,
      `よって $\\dfrac{${A}}{x}+\\dfrac{${B}}{y}\\ge${s === 1 ? `${(u + w) ** 2}` : `\\dfrac{${(u + w) ** 2}}{${s}}${v[1] === s ? "" : `=${ftex(v)}`}`}$`,
    ],
    point: "条件の式を掛けて「定数＋（積が定数の2項）」の形にしてから相加・相乗平均を使う。",
    detail: [
      `方針：$x,\\ y$ の2文字があり、条件 $x+y=${s}$ がある。条件の式を掛けて「定数＋（積が一定の2項）」の形にすれば、相加・相乗平均が1回で使える。`,
      s === 1
        ? `$x+y=1$ なので、$\\dfrac{${A}}{x}+\\dfrac{${B}}{y}=\\left(\\dfrac{${A}}{x}+\\dfrac{${B}}{y}\\right)(x+y)$ と書ける（$1$ を掛けても値は変わらない）。`
        : `$x+y=${s}$ なので、$\\dfrac{${A}}{x}+\\dfrac{${B}}{y}=\\dfrac{1}{${s}}\\left(\\dfrac{${A}}{x}+\\dfrac{${B}}{y}\\right)(x+y)$ と書ける（$${s}$ を掛けて $${s}$ で割っただけ）。`,
      `展開：$\\left(\\dfrac{${A}}{x}+\\dfrac{${B}}{y}\\right)(x+y)=${A}+\\dfrac{${A}y}{x}+\\dfrac{${B}x}{y}+${B}=${A + B}+\\dfrac{${A}y}{x}+\\dfrac{${B}x}{y}$。`,
      `$\\dfrac{${A}y}{x}$ と $\\dfrac{${B}x}{y}$ は正で、積は $${A}\\times${B}=${A * B}$ で一定。相加・相乗平均より $\\dfrac{${A}y}{x}+\\dfrac{${B}x}{y}\\ge2\\sqrt{${A * B}}=${2 * u * w}$。`,
      `よって $\\left(\\dfrac{${A}}{x}+\\dfrac{${B}}{y}\\right)(x+y)\\ge ${A + B}+${2 * u * w}=${(u + w) ** 2}$${s === 1 ? "。つまり" : `、両辺を $${s}$ で割って`} $\\dfrac{${A}}{x}+\\dfrac{${B}}{y}\\ge ${ftex(v)}$。`,
      `等号は $\\dfrac{${A}y}{x}=\\dfrac{${B}x}{y}$、つまり $${A}y^2=${B}x^2$、$${u === 1 ? "" : u}y=${w === 1 ? "" : w}x$ のとき。$x+y=${s}$ と合わせて $x=${ftex(fr(s * u, u + w))},\\ y=${ftex(fr(s * w, u + w))}$（どちらも正）なので、本当に等号が成り立つ。`,
      `確かめ：このとき $\\dfrac{${A}}{x}=${ftex(fr(A * (u + w), s * u))}$、$\\dfrac{${B}}{y}=${ftex(fr(B * (u + w), s * w))}$ で、和は $${ftex(v)}$。`,
      `よくあるまちがい：$\\dfrac{${A}}{x}+\\dfrac{${B}}{y}\\ge2\\sqrt{\\dfrac{${A * B}}{xy}}$ と $xy\\le\\left(\\dfrac{${s}}{2}\\right)^2$ を組み合わせる。2つの等号の条件（$${u}y=${w}x$ と $x=y$）がそろわないので、正しい最小値にならない。`,
    ],
    v: { A, B, s },
  };
});

/* ================= 軌跡と領域（数学Ⅱ） ================= */
add("x6-perpbis", "fig", "Ⅱ", 1, "2点から等距離にある点の軌跡", (t, F) => {
  const x1 = t.ri(-4, 4), y1 = t.ri(-4, 4), x2 = t.ri(-4, 4), y2 = t.ri(-4, 4);
  need(x1 !== x2 && y1 !== y2);
  let a = 2 * (x2 - x1), b = 2 * (y2 - y1), c = x2 * x2 + y2 * y2 - x1 * x1 - y1 * y1;
  const g = gcd(gcd(a, b), c) * (a < 0 ? -1 : 1);
  a /= g; b /= g; c /= g;
  return {
    q: `2点 $\\mathrm{A}(${x1},\\ ${y1}),\\ \\mathrm{B}(${x2},\\ ${y2})$ から等しい距離にある点 P の軌跡を、$ax+by=c$ の形で求めよ。ただし $a$ は正の整数で、$a,\\ b,\\ c$ は最大公約数が $1$ の整数とする。`,
    form: `$${F.n(a)}x+(${F.n(b)})y=${F.n(c)}$`,
    steps: [
      `P$(x,\\ y)$ とおくと $\\mathrm{PA}^2=\\mathrm{PB}^2$：$${sq(xm(x1))}+${sq(xm(y1, "y"))}=${sq(xm(x2))}+${sq(xm(y2, "y"))}$`,
      `$x^2,\\ y^2$ は消える。整理すると $${2 * (x2 - x1)}x+${pa(2 * (y2 - y1))}y=${x2 * x2 + y2 * y2 - x1 * x1 - y1 * y1}$`,
      `係数を簡単にして $${P([[a, "x"], [b, "y"]])}=${c}$（線分 AB の垂直二等分線）`,
    ],
    point: "軌跡は「P$(x,y)$ とおく → 条件を式にする → 整理」。2点から等距離なら垂直二等分線になる。",
    v: { x1, y1, x2, y2 },
  };
});

add("x6-locusmid", "fig", "Ⅱ", 2, "円上を動く点と内分点の軌跡", (t, F) => {
  const [m, n] = t.pick([[1, 1], [1, 2], [2, 1]]);
  const p = t.ri(-4, 4), q = t.ri(-4, 4), r = t.ri(1, 6), a = t.ri(-5, 5), b = t.ri(-5, 5);
  const X = (n * a + m * p) / (m + n), Y = (n * b + m * q) / (m + n), R = (m * r) / (m + n);
  need(Number.isInteger(X) && Number.isInteger(Y) && Number.isInteger(R) && (a !== p || b !== q));
  const mid = m === n;
  return {
    q: `点 Q が円 $${circTex(p, q, r * r)}$ 上を動くとき、点 $\\mathrm{A}(${a},\\ ${b})$ と Q を結ぶ線分 AQ ${mid ? "の中点" : `を $${m}:${n}$ に内分する点`} P の軌跡は円になる。その中心の座標と半径を求めよ。`,
    form: `中心 $(${F.n(X)},\\ ${F.n(Y)})$、半径 $${F.n(R)}$`,
    steps: [
      `P$(x,\\ y)$、Q$(s,\\ t)$ とおくと $x=\\dfrac{${n === 1 ? "" : n}\\cdot${pa(a)}+${m === 1 ? "" : m}s}{${m + n}}$、$y=\\dfrac{${n === 1 ? "" : n}\\cdot${pa(b)}+${m === 1 ? "" : m}t}{${m + n}}$`.replace(/\{\\cdot/g, "{"),
      m === 1 ? `$s=${m + n}x-${pa(n * a)},\\ t=${m + n}y-${pa(n * b)}$ を円の式に代入する` : `$s=\\dfrac{${m + n}x-${pa(n * a)}}{${m}},\\ t=\\dfrac{${m + n}y-${pa(n * b)}}{${m}}$ を円の式に代入する`,
      `整理すると $${circTex(X, Y, R * R)}$。中心 $(${X},\\ ${Y})$、半径 $${R}$`,
    ],
    point: "動く点 Q の座標を、軌跡を求める点 P の $x,\\ y$ で表し、Q が満たす式に代入する。",
    v: { m, n, p, q, r, a, b },
  };
});

add("x6-apollo", "fig", "Ⅱ", 3, "距離の比が一定の点の軌跡（アポロニウスの円）", (t, F) => {
  const [m, n] = t.pick([[2, 1], [1, 2], [3, 1], [1, 3], [3, 2]]);
  const [dx, dy] = t.pick([[3, 0], [0, 3], [-3, 0], [0, -3], [6, 0], [0, 6], [8, 0], [0, 8], [-8, 0], [5, 0], [0, 5], [-5, 0], [0, -5], [-6, 0]]);
  const ax = t.ri(-4, 4), ay = t.ri(-4, 4), bx = ax + dx, by = ay + dy, d = m * m - n * n;
  const X = (m * m * bx - n * n * ax) / d, Y = (m * m * by - n * n * ay) / d, R = (m * n * Math.hypot(dx, dy)) / Math.abs(d);
  need(Number.isInteger(X) && Number.isInteger(Y) && Number.isInteger(R) && Math.abs(X) <= 20 && Math.abs(Y) <= 20);
  return {
    q: `2点 $\\mathrm{A}(${ax},\\ ${ay}),\\ \\mathrm{B}(${bx},\\ ${by})$ に対して、$\\mathrm{AP}:\\mathrm{BP}=${m}:${n}$ を満たす点 P の軌跡は円になる。その中心の座標と半径を求めよ。`,
    form: `中心 $(${F.n(X)},\\ ${F.n(Y)})$、半径 $${F.n(R)}$`,
    steps: [
      `P$(x,\\ y)$ とおくと $${n === 1 ? "" : n}\\mathrm{AP}=${m === 1 ? "" : m}\\mathrm{BP}$、2乗して $${n * n === 1 ? "" : n * n}\\mathrm{AP}^2=${m * m === 1 ? "" : m * m}\\mathrm{BP}^2$`,
      `$${n * n === 1 ? "" : n * n}\\{${sq(xm(ax))}+${sq(xm(ay, "y"))}\\}=${m * m === 1 ? "" : m * m}\\{${sq(xm(bx))}+${sq(xm(by, "y"))}\\}$`,
      `$x^2+y^2$ の係数でわって平方完成：$${circTex(X, Y, R * R)}$`,
    ],
    point: "比の条件は「掛けて2乗」して距離の2乗の式に。比が $1:1$ でなければ円（アポロニウスの円）になる。",
    v: { ax, ay, bx, by, m, n },
  };
});

// 連立1次不等式の領域で px+qy の最大
add("x6-lp", "fig", "Ⅱ", 3, "領域と1次式の最大値", (t, F) => {
  const X = t.ri(1, 5), Y = t.ri(1, 5);
  const [a1, b1] = t.pick([[1, 2], [1, 3], [2, 3], [1, 4]]), [a2, b2] = t.pick([[2, 1], [3, 1], [3, 2], [4, 1]]);
  const [p, q] = t.pick([[1, 1], [2, 1], [1, 2], [3, 2], [2, 3], [3, 1], [1, 3]]);
  const c1 = a1 * X + b1 * Y, c2 = a2 * X + b2 * Y;
  const V = [[0, 0], [c2 / a2, 0], [X, Y], [0, c1 / b1]];
  const val = V.map(([x, y]) => p * x + q * y), M = Math.max(...val), idx = val.indexOf(M);
  need(val.filter((v) => Math.abs(v - M) < 1e-9).length === 1);
  const [MX, MY] = V[idx];
  need(Number.isInteger(MX) && Number.isInteger(MY));
  const obj = P([[p, "x"], [q, "y"]]);
  return {
    q: `$x,\\ y$ が4つの不等式 $x\\ge0,\\ y\\ge0,\\ ${P([[a1, "x"], [b1, "y"]])}\\le ${c1},\\ ${P([[a2, "x"], [b2, "y"]])}\\le ${c2}$ を同時に満たすとき、$${obj}$ の最大値と、そのときの $x,\\ y$ の値を求めよ。`,
    form: `最大値 $${F.n(M)}$（$x=${F.n(MX)},\\ y=${F.n(MY)}$ のとき）`,
    steps: [
      `領域は4点 $(0,\\ 0),\\ (${ftex(fr(c2, a2))},\\ 0),\\ (${X},\\ ${Y}),\\ (0,\\ ${ftex(fr(c1, b1))})$ を頂点とする四角形（2直線の交点は $(${X},\\ ${Y})$）`,
      `$${obj}=k$ とおくと直線 $y=${q === 1 ? `-${p === 1 ? "" : p}x+k` : `-\\dfrac{${p}}{${q}}x+\\dfrac{k}{${q}}`}$。傾きを境界の傾き $-\\dfrac{${a1}}{${b1}}$、$-\\dfrac{${a2}}{${b2}}$ と比べる`,
      `直線が領域と共有点をもつ範囲で $k$ が最大になるのは点 $(${MX},\\ ${MY})$ を通るとき：$k=${M}$`,
    ],
    point: "1次式の最大・最小は、領域の頂点のどれかでとる。$=k$ とおいて直線を平行に動かし、傾きを比べて頂点を選ぶ。",
    v: { a1, b1, c1, a2, b2, c2, p, q },
  };
});

add("x6-lpcircle", "fig", "Ⅱ", 4, "半円の領域と1次式の最大・最小", (t, F) => {
  const k = t.pick([1, 2]), R = 5 * k, [a0, b0] = t.pick([[3, 4], [4, 3]]);
  const a = a0 * t.pick([1, -1]), b = b0 * t.pick([1, -1]);
  const half = t.pick(["y\\ge0", "y\\le0", "x\\ge0", "x\\le0"]);
  const ok = { "y\\ge0": (x, y) => y >= 0, "y\\le0": (x, y) => y <= 0, "x\\ge0": (x) => x >= 0, "x\\le0": (x) => x <= 0 }[half];
  const ends = half[0] === "y" ? [[R, 0], [-R, 0]] : [[0, R], [0, -R]];
  const cand = [[k * a, k * b], [-k * a, -k * b], ...ends].filter(([x, y]) => ok(x, y));
  const vals = cand.map(([x, y]) => a * x + b * y), M = Math.max(...vals), m = Math.min(...vals);
  const obj = P([[a, "x"], [b, "y"]]);
  const at = (v) => cand[vals.indexOf(v)];
  return {
    q: `$x,\\ y$ が $x^2+y^2\\le ${R * R},\\ ${half}$ を満たすとき、$${obj}$ の最大値と最小値を求めよ。`,
    form: `最大値 $${F.n(M)}$、最小値 $${F.n(m)}$`,
    steps: [
      `領域は半径 $${R}$ の円の内部のうち $${half}$ の部分（半円）`,
      `$${obj}=k$ とおく。直線が円に接するのは、中心からの距離 $\\dfrac{|k|}{\\sqrt{${a * a + b * b}}}=${R}$ のとき：$k=\\pm${R * Math.hypot(a, b)}$。接点は $(${k * a},\\ ${k * b})$ と $(${-k * a},\\ ${-k * b})$`,
      `接点が領域に入るかを確かめ、入らない側は半円のはし $(${ends[0].join(",\\ ")}),\\ (${ends[1].join(",\\ ")})$ の値と比べる`,
      `最大は点 $(${at(M).join(",\\ ")})$ で $${M}$、最小は点 $(${at(m).join(",\\ ")})$ で $${m}$`,
    ],
    point: "円の領域では「接するとき」が候補。ただし接点が領域の外なら、かわりに境界のはしの点で最大・最小になる。",
    detail: [
      `方針：$${obj}=c$ とおくと、これは直線の式。$c$ を変えると直線が平行に動くので、「直線が領域と共有点をもつ $c$ の範囲」を調べれば、最大・最小がわかる。`,
      `領域：$x^2+y^2\\le ${R * R}$ は中心が原点、半径 $${R}$ の円の内部。そのうち $${half}$ の部分なので、半円になる。`,
      `直線が円に接するときを調べる。原点から直線 $${obj}-c=0$ までの距離は $\\dfrac{|c|}{\\sqrt{${a * a}+${b * b}}}=\\dfrac{|c|}{5}$。これが半径 $${R}$ に等しいので $c=\\pm${5 * R}$。`,
      `接点は、原点から直線に下ろした垂線の足。向き $(${a},\\ ${b})$ に長さ $${R}$ 進んだ点なので、$(${k * a},\\ ${k * b})$（$c=${5 * R}$）と $(${-k * a},\\ ${-k * b})$（$c=${-5 * R}$）。`,
      `接点が領域に入るか：$(${k * a},\\ ${k * b})$ は${ok(k * a, k * b) ? "入る" : "入らない"}、$(${-k * a},\\ ${-k * b})$ は${ok(-k * a, -k * b) ? "入る" : "入らない"}。入らない側では、直線が半円の弦（直径）のはしを通るときが限界になる。`,
      `はしの点の値：$(${ends[0].join(",\\ ")})$ で $${a * ends[0][0] + b * ends[0][1]}$、$(${ends[1].join(",\\ ")})$ で $${a * ends[1][0] + b * ends[1][1]}$。`,
      `候補をくらべる：${cand.map(([x, y], i) => `$(${x},\\ ${y})$ で $${vals[i]}$`).join("、")}。最大は $(${at(M).join(",\\ ")})$ で $${M}$、最小は $(${at(m).join(",\\ ")})$ で $${m}$。`,
      `よくあるまちがい：接点が領域の外なのに、円全体と同じように $\\pm${5 * R}$ を答えてしまう。半円のときは、接点が半円の側にあるか必ず確かめる。`,
    ],
    v: { R, a, b, half },
  };
});

/* ================= 三角関数のグラフ（数学Ⅱ） ================= */
add("x6-period", "trig", "Ⅱ", 1, "三角関数の周期と最大・最小", (t, F) => {
  const A = t.pick([1, 2, 3, -1, -2, -3]), b = t.pick([3, 4, 5, 6]), c = t.ri(-3, 3), fn = t.pick(["sin", "cos"]);
  const per = fr(2, b), M = Math.abs(A) + c, m = c - Math.abs(A);
  return {
    q: `関数 $y=${A === 1 ? "" : A === -1 ? "-" : A}\\${fn} ${b}\\theta${sg(c)}$ の正の周期のうち最小のものと、最大値・最小値を求めよ。`,
    form: `周期 $${F.f(per)}\\pi$、最大値 $${F.n(M)}$、最小値 $${F.n(m)}$`,
    steps: [
      `$\\${fn}\\theta$ の周期は $2\\pi$。$\\${fn} ${b}\\theta$ は $\\theta$ が $\\dfrac{1}{${b}}$ 倍の幅で1周するので、周期は $\\dfrac{2\\pi}{${b}}=${pit(per)}$`,
      `$-1\\le\\${fn} ${b}\\theta\\le1$ なので、$y$ は $${c}-${Math.abs(A)}$ 以上 $${c}+${Math.abs(A)}$ 以下`,
      `最大値 $${M}$、最小値 $${m}$`,
    ],
    point: "$y=a\\sin b\\theta+c$ の周期は $\\dfrac{2\\pi}{|b|}$、振幅は $|a|$。$a$ が負でも最大・最小は $c\\pm|a|$。",
    v: { A, b, c, fn },
  };
});

add("x6-shift", "trig", "Ⅱ", 2, "三角関数のグラフの平行移動", (t, F) => {
  const A = t.pick([1, 2, 3]), b = t.pick([2, 3]), c = t.pick([-3, -2, -1, 1, 2, 3]), s = t.pick([1, -1]);
  const [pn, pd] = t.pick([[1, 6], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [5, 6]]);
  const sh = fr(s * pn, pd * b);
  const inside = `${b}\\theta${s > 0 ? "-" : "+"}${pit([pn, pd])}`;
  return {
    q: `関数 $y=${A === 1 ? "" : A}\\sin\\left(${inside}\\right)${sg(c)}$ のグラフは、$y=${A === 1 ? "" : A}\\sin ${b}\\theta$ のグラフを $\\theta$ 軸方向と $y$ 軸方向にどれだけ平行移動したものか。`,
    form: `$\\theta$ 軸方向に $${F.f(sh)}\\pi$、$y$ 軸方向に $${F.n(c)}$`,
    steps: [
      `$\\theta$ の係数 $${b}$ でくくる：$${inside}=${b}\\left(\\theta${s > 0 ? "-" : "+"}${pit([Math.abs(sh[0]), sh[1]])}\\right)$`,
      `$\\theta$ を $\\theta-(${pit(sh)})$ におきかえた形なので、$\\theta$ 軸方向に $${pit(sh)}$`,
      `最後の $${sg(c)}$ で $y$ 軸方向に $${c}$`,
    ],
    point: `かっこの中を $\\theta$ の係数でくくってから読む。$\\sin(2\\theta-\\frac{\\pi}{3})$ のずれは $\\frac{\\pi}{3}$ ではなく $\\frac{\\pi}{6}$。`,
    v: { A, b, c, phi: (s * pn * Math.PI) / pd },
  };
});

// a sinθ + b cosθ（係数に√3）を範囲つきで合成
const SYN = [
  { S: [1, 3], C: [1, 0], al: 30 }, { S: [1, 0], C: [1, 3], al: 60 }, { S: [1, 3], C: [-1, 0], al: -30 },
  { S: [1, 0], C: [-1, 3], al: -60 }, { S: [-1, 0], C: [1, 3], al: 120 }, { S: [-1, 3], C: [1, 0], al: 150 },
];
const sinD = (d) => Math.sin((d * Math.PI) / 180);
add("x6-synthrange", "trig", "Ⅱ", 3, "合成と範囲つきの最大・最小", (t, F) => {
  const B = t.pick(SYN), k = t.ri(1, 3), [lo, hi] = t.pick([[0, 180], [0, 90], [90, 180]]);
  const ys = [];
  for (let d = lo; d <= hi; d++) ys.push([d, 2 * k * sinD(d + B.al)]);
  const M = Math.max(...ys.map((x) => x[1])), m = Math.min(...ys.map((x) => x[1]));
  const near = (u, w) => Math.abs(u - w) < 1e-9;
  need(near(M, Math.round(M)) && near(m, Math.round(m)));
  const AM = ys.filter((x) => near(x[1], M)), Am = ys.filter((x) => near(x[1], m));
  need(AM.length === 1 && Am.length === 1);
  const expr = rts([[B.S[0] * k, B.S[1] || "", "\\sin\\theta"], [B.C[0] * k, B.C[1] || "", "\\cos\\theta"]]);
  const al = B.al, ph = `\\theta${al > 0 ? "+" : "-"}${Math.abs(al)}^\\circ`;
  return {
    q: `$${lo}^\\circ\\le\\theta\\le${hi}^\\circ$ のとき、関数 $y=${expr}$ の最大値と最小値、およびそのときの $\\theta$ の値を求めよ。`,
    form: `最大値 $${F.n(Math.round(M))}$（$\\theta=${F.n(AM[0][0])}^\\circ$）、最小値 $${F.n(Math.round(m))}$（$\\theta=${F.n(Am[0][0])}^\\circ$）`,
    steps: [
      `合成する：$\\sqrt{(${B.S[1] ? `${k === 1 ? "" : k}\\sqrt3` : k})^2+(${B.C[1] ? `${k === 1 ? "" : k}\\sqrt3` : k})^2}=${2 * k}$ より $y=${2 * k}\\sin(${ph})$`,
      `$${lo}^\\circ\\le\\theta\\le${hi}^\\circ$ より $${lo + al}^\\circ\\le${ph}\\le${hi + al}^\\circ$`,
      `この範囲で $\\sin$ が最大になるのは $${ph}=${AM[0][0] + al}^\\circ$、最小になるのは $${ph}=${Am[0][0] + al}^\\circ$`,
      `最大値 $${Math.round(M)}$（$\\theta=${AM[0][0]}^\\circ$）、最小値 $${Math.round(m)}$（$\\theta=${Am[0][0]}^\\circ$）`,
    ],
    point: "合成したら、かっこの中の角の範囲を出してから、単位円で $\\sin$ の最大・最小を読む。範囲があると $\\pm r$ になるとは限らない。",
    v: { s: B.S[0] * k * (B.S[1] ? Math.sqrt(3) : 1), c: B.C[0] * k * (B.C[1] ? Math.sqrt(3) : 1), lo, hi },
  };
});

add("x6-synth2x", "trig", "Ⅱ", 4, "2次の三角関数を合成して最大・最小", (t, F) => {
  const m = t.pick([1, 2, -1, -2]), e = t.pick([1, -1]), d = t.ri(-2, 3), hi = t.pick([90, 180]);
  const A = d - e * m, C = d + e * m;
  const f = (th) => A * sinD(th) ** 2 + 2 * Math.sqrt(3) * m * sinD(th) * sinD(90 - th) + C * sinD(90 - th) ** 2;
  const ys = [];
  for (let th = 0; th <= hi; th++) ys.push(f(th));
  const M = Math.max(...ys), mn = Math.min(...ys);
  need(Math.abs(M - Math.round(M)) < 1e-9 && Math.abs(mn - Math.round(mn)) < 1e-9);
  const expr = rts([[A, "", "\\sin^2\\theta"], [2 * m, 3, "\\sin\\theta\\cos\\theta"], [C, "", "\\cos^2\\theta"]]);
  return {
    q: `$0^\\circ\\le\\theta\\le${hi}^\\circ$ のとき、関数 $y=${expr}$ の最大値と最小値を求めよ。`,
    form: `最大値 $${F.n(Math.round(M))}$、最小値 $${F.n(Math.round(mn))}$`,
    steps: [
      `半角の公式：$\\sin^2\\theta=\\dfrac{1-\\cos2\\theta}{2},\\ \\cos^2\\theta=\\dfrac{1+\\cos2\\theta}{2},\\ \\sin\\theta\\cos\\theta=\\dfrac{\\sin2\\theta}{2}$`,
      `$y=${rts([[m, 3, "\\sin2\\theta"], [e * m, "", "\\cos2\\theta"]])}${sg(d)}=${2 * m}\\sin(2\\theta${e > 0 ? "+" : "-"}30^\\circ)${sg(d)}$`,
      `$${e > 0 ? 30 : -30}^\\circ\\le2\\theta${e > 0 ? "+" : "-"}30^\\circ\\le${2 * hi + 30 * e}^\\circ$ の範囲で $\\sin$ の最大・最小を調べる`,
      `最大値 $${Math.round(M)}$、最小値 $${Math.round(mn)}$`,
    ],
    point: "$\\sin^2,\\ \\cos^2,\\ \\sin\\cos$ がまざった式は、2倍角に直して $2\\theta$ の1次式にしてから合成する。",
    detail: (() => {
      const sg30 = e > 0 ? "+" : "-", lo2 = 30 * e, hi2 = 2 * hi + 30 * e, sMin = hi === 90 ? "-\\dfrac{1}{2}" : "-1";
      const yAt1 = 2 * m + d, yAtMin = hi === 90 ? d - m : d - 2 * m;
      return [
        `方針：$\\sin^2\\theta,\\ \\sin\\theta\\cos\\theta,\\ \\cos^2\\theta$ がまざった「2次」の式は、そのままでは最大・最小が見えない。2倍角の公式で $2\\theta$ の1次式（$\\sin2\\theta$ と $\\cos2\\theta$ だけ）に直し、合成して $\\sin$ 1つにまとめる。`,
        `直す公式：$\\sin^2\\theta=\\dfrac{1-\\cos2\\theta}{2}$、$\\cos^2\\theta=\\dfrac{1+\\cos2\\theta}{2}$、$\\sin\\theta\\cos\\theta=\\dfrac{\\sin2\\theta}{2}$。`,
        `代入：$y=${pa(A)}\\cdot\\dfrac{1-\\cos2\\theta}{2}${m > 0 ? "+" : "-"}${2 * Math.abs(m)}\\sqrt{3}\\cdot\\dfrac{\\sin2\\theta}{2}+${pa(C)}\\cdot\\dfrac{1+\\cos2\\theta}{2}$。定数は $\\dfrac{${A}+${pa(C)}}{2}=${d}$、$\\cos2\\theta$ の係数は $\\dfrac{${C}-${pa(A)}}{2}=${e * m}$。`,
        `よって $y=${rts([[m, 3, "\\sin2\\theta"], [e * m, "", "\\cos2\\theta"]])}${sg(d)}$。合成すると、振幅は $\\sqrt{(${Math.abs(m) === 1 ? "" : Math.abs(m)}\\sqrt3)^2+${Math.abs(m)}^2}=\\sqrt{${4 * m * m}}=${2 * Math.abs(m)}$ で、$y=${2 * m}\\sin(2\\theta${sg30}30^\\circ)${sg(d)}$。`,
        `角の範囲：$0^\\circ\\le\\theta\\le${hi}^\\circ$ より $0^\\circ\\le2\\theta\\le${2 * hi}^\\circ$、$${lo2}^\\circ\\le2\\theta${sg30}30^\\circ\\le${hi2}^\\circ$。この範囲で $\\sin$ は $90^\\circ$ で最大 $1$、最小は $${sMin}$。`,
        `$${sMin}\\le\\sin(2\\theta${sg30}30^\\circ)\\le1$ の各辺に $${2 * m}$ を掛けて $${d}$ を足す${m < 0 ? "（負の数を掛けるので不等号の向きが逆になる）" : ""}。$\\sin=1$ のとき $y=${yAt1}$、$\\sin=${sMin}$ のとき $y=${yAtMin}$。`,
        `よって最大値 $${Math.round(M)}$、最小値 $${Math.round(mn)}$。`,
        `よくあるまちがい：角の範囲を $\\theta$ のまま考える（$2\\theta${sg30}30^\\circ$ の範囲に直す）。${m < 0 ? "係数が負なので、$\\sin$ が最大のとき $y$ は最小になることにも注意。" : "合成の振幅 $\\sqrt{a^2+b^2}$ の計算ミスにも注意。"}`,
      ];
    })(),
    v: { A, B: 2 * Math.sqrt(3) * m, C, hi },
  };
});

/* ================= 曲線の長さ（数学Ⅲ） ================= */
add("x6-cycloid", "integ", "Ⅲ", 2, "サイクロイド・アステロイドの長さ", (t, F) => {
  const a = t.ri(1, 4), kind = t.pick(["cy2", "cy1", "as1", "as4"]);
  const A = a === 1 ? "" : a, CY = a === 1 ? "x=t-\\sin t,\\ y=1-\\cos t" : `x=${a}(t-\\sin t),\\ y=${a}(1-\\cos t)`;
  const D = {
    cy2: [CY, "0\\le t\\le2\\pi", fr(8 * a, 1)],
    cy1: [CY, "0\\le t\\le\\pi", fr(4 * a, 1)],
    as1: [`x=${A}\\cos^3t,\\ y=${A}\\sin^3t`, "0\\le t\\le\\dfrac{\\pi}{2}", fr(3 * a, 2)],
    as4: [`x=${A}\\cos^3t,\\ y=${A}\\sin^3t`, "0\\le t\\le2\\pi", fr(6 * a, 1)],
  }[kind];
  const cy = kind[0] === "c";
  return {
    q: `曲線 $${D[0]}$（$${D[1]}$）の長さ $L$ を求めよ。`,
    form: `$L=${F.f(D[2])}$`,
    steps: cy ? [
      `$\\dfrac{dx}{dt}=${A}(1-\\cos t),\\ \\dfrac{dy}{dt}=${A}\\sin t$`,
      `$\\left(\\dfrac{dx}{dt}\\right)^2+\\left(\\dfrac{dy}{dt}\\right)^2=${a * a === 1 ? "" : a * a + "\\cdot "}2(1-\\cos t)=${4 * a * a}\\sin^2\\dfrac{t}{2}$`,
      `$0\\le t\\le${kind === "cy2" ? "2\\pi" : "\\pi"}$ で $\\sin\\dfrac t2\\ge0$ なので $L=\\displaystyle\\int ${2 * a}\\sin\\dfrac{t}{2}\\,dt=\\left[-${4 * a}\\cos\\dfrac t2\\right]=${ftex(D[2])}$`,
    ] : [
      `$\\dfrac{dx}{dt}=-${3 * a}\\cos^2t\\sin t,\\ \\dfrac{dy}{dt}=${3 * a}\\sin^2t\\cos t$`,
      `$\\sqrt{\\left(\\dfrac{dx}{dt}\\right)^2+\\left(\\dfrac{dy}{dt}\\right)^2}=${3 * a}|\\sin t\\cos t|$`,
      kind === "as1" ? `$L=\\displaystyle\\int_0^{\\frac{\\pi}{2}}${3 * a}\\sin t\\cos t\\,dt=${3 * a}\\left[\\dfrac{\\sin^2t}{2}\\right]_0^{\\frac{\\pi}{2}}=${ftex(D[2])}$` : `対称性から $0\\le t\\le\\dfrac\\pi2$ の部分 $\\dfrac{${3 * a}}{2}$ の4倍：$L=${ftex(D[2])}$`,
    ],
    point: "媒介変数表示の長さ：$L=\\displaystyle\\int_\\alpha^\\beta\\sqrt{\\left(\\frac{dx}{dt}\\right)^2+\\left(\\frac{dy}{dt}\\right)^2}\\,dt$。根号の中を2乗の形にして、絶対値の符号に注意する。",
    v: { a, kind },
  };
});

add("x6-arcfx", "integ", "Ⅲ", 2, "曲線 $y=f(x)$ の長さ", (t, F) => {
  const kind = t.pick(["p32", "sq"]);
  if (kind === "p32") {
    const sA = t.pick([1, 2, 3]), sB = t.pick([2, 3, 4, 5]);
    need(sA < sB);
    const a = sA * sA - 1, b = sB * sB - 1, L = fr(2 * (sB ** 3 - sA ** 3), 3);
    return {
      q: `曲線 $y=\\dfrac{2}{3}x\\sqrt{x}$ の $${a}\\le x\\le${b}$ の部分の長さ $L$ を求めよ。`,
      form: `$L=${F.f(L)}$`,
      steps: [`$y'=\\sqrt{x}$ なので $1+(y')^2=1+x$`, `$L=\\displaystyle\\int_{${a}}^{${b}}\\sqrt{1+x}\\,dx=\\left[\\dfrac{2}{3}(1+x)^{\\frac32}\\right]_{${a}}^{${b}}=\\dfrac23(${sB ** 3}-${sA ** 3})=${ftex(L)}$`],
      point: "$y=f(x)$ の長さ：$L=\\displaystyle\\int_a^b\\sqrt{1+\\{f'(x)\\}^2}\\,dx$。",
      v: { kind, a, b },
    };
  }
  const b = t.ri(1, 3), L = fr(b ** 3 + 3 * b, 3);
  return {
    q: `曲線 $y=\\dfrac{1}{3}(x^2+2)\\sqrt{x^2+2}$ の $0\\le x\\le${b}$ の部分の長さ $L$ を求めよ。`,
    form: `$L=${F.f(L)}$`,
    steps: [`$y=\\dfrac13(x^2+2)^{\\frac32}$ より $y'=x\\sqrt{x^2+2}$`, `$1+(y')^2=1+x^4+2x^2=(x^2+1)^2$`, `$L=\\displaystyle\\int_0^{${b}}(x^2+1)\\,dx=\\dfrac{${b ** 3}}{3}+${b}=${ftex(L)}$`],
    point: "$1+(y')^2$ が「何かの2乗」になるように作られていることが多い。展開して平方の形をさがす。",
    v: { kind, b },
  };
});

add("x6-arcpar", "integ", "Ⅲ", 3, "媒介変数表示の曲線の長さ", (t, F) => {
  const p = t.pick([3, 6]), lo = t.pick([0, 3]), hi = t.pick([3, 8, 15]);
  need(lo < hi);
  const rtx = (s) => (s === 0 ? "0" : s === 8 ? "2\\sqrt{2}" : `\\sqrt{${s}}`);
  const A = Math.sqrt(1 + lo), B = Math.sqrt(1 + hi), L = ((2 * p) / 3) * (B ** 3 - A ** 3);
  return {
    q: `曲線 $x=${p}t^2,\\ y=${(2 * p) / 3}t^3$（$${rtx(lo)}\\le t\\le${rtx(hi)}$）の長さ $L$ を求めよ。`,
    form: `$L=${F.n(L)}$`,
    steps: [
      `$\\dfrac{dx}{dt}=${2 * p}t,\\ \\dfrac{dy}{dt}=${2 * p}t^2$`,
      `$\\sqrt{(${2 * p}t)^2+(${2 * p}t^2)^2}=${2 * p}t\\sqrt{1+t^2}$（$t\\ge0$）`,
      `$1+t^2=u$ とおくと $${2 * p}t\\,dt=${p}\\,du$、$u$ は $${1 + lo}$ から $${1 + hi}$ まで`,
      `$L=\\displaystyle\\int_{${1 + lo}}^{${1 + hi}}${p}\\sqrt{u}\\,du=${p}\\left[\\dfrac23u^{\\frac32}\\right]_{${1 + lo}}^{${1 + hi}}=${(2 * p) / 3}(${B ** 3}-${A ** 3})=${L}$`,
    ],
    point: "根号の中を $t^2$ でくくると $t\\sqrt{1+t^2}$ の形になり、置換積分で計算できる。",
    v: { p, lo, hi },
  };
});

add("x6-catenary", "integ", "Ⅲ", 3, "懸垂線（カテナリー）の長さ", (t, F) => {
  const a = t.ri(2, 6), c = t.pick([1, 2]), L = fr(c * (a * a - 1), 2 * a);
  const ex = c === 1 ? "x" : "\\frac{x}{2}";
  return {
    q: `曲線 $y=${c === 1 ? "\\dfrac{e^x+e^{-x}}{2}" : "e^{\\frac{x}{2}}+e^{-\\frac{x}{2}}"}$ の $0\\le x\\le ${c === 1 ? "" : 2}\\log ${a}$ の部分の長さ $L$ を求めよ。`,
    form: `$L=${F.f(L)}$`,
    steps: [
      `$y'=\\dfrac{e^{${ex}}-e^{-${ex}}}{2}$ より $1+(y')^2=\\left(\\dfrac{e^{${ex}}+e^{-${ex}}}{2}\\right)^2$`,
      `$L=\\displaystyle\\int_0^{${c === 1 ? "" : 2}\\log ${a}}\\dfrac{e^{${ex}}+e^{-${ex}}}{2}\\,dx=${c === 1 ? "" : 2}\\left[\\dfrac{e^{${ex}}-e^{-${ex}}}{2}\\right]_0^{${c === 1 ? "" : 2}\\log ${a}}$`,
      `$e^{\\log ${a}}=${a},\\ e^{-\\log ${a}}=\\dfrac1{${a}}$ を使って $L=${c === 1 ? "" : "2\\cdot"}\\dfrac{1}{2}\\left(${a}-\\dfrac{1}{${a}}\\right)=${ftex(L)}$`,
    ],
    point: "$\\left(\\frac{e^x-e^{-x}}{2}\\right)^2+1=\\left(\\frac{e^x+e^{-x}}{2}\\right)^2$。$e^{\\log a}=a$ もよく使う。",
    v: { a, c },
  };
});

add("x6-arccubic", "integ", "Ⅲ", 4, "$1+(y')^2$ が平方になる曲線の長さ", (t, F) => {
  const kind = t.pick([3, 4]), a = kind === 3 ? t.ri(1, 3) : 1, b = t.ri(2, kind === 3 ? 4 : 3);
  need(a < b); // kind 4 は分母が大きくなりすぎないよう a=1 だけ
  // kind 3: y=x^3/6+1/(2x) → F=(x^4-3)/(6x)   kind 4: y=x^4/8+1/(4x^2) → F=(x^6-2)/(8x^2)
  const Fx = (x) => (kind === 3 ? fr(x ** 4 - 3, 6 * x) : fr(x ** 6 - 2, 8 * x * x));
  const L = fadd(Fx(b), fr(-Fx(a)[0], Fx(a)[1]));
  const y = kind === 3 ? "\\dfrac{x^3}{6}+\\dfrac{1}{2x}" : "\\dfrac{x^4}{8}+\\dfrac{1}{4x^2}";
  const yd = kind === 3 ? "\\dfrac{x^2}{2}-\\dfrac{1}{2x^2}" : "\\dfrac{x^3}{2}-\\dfrac{1}{2x^3}";
  const ys = kind === 3 ? "\\dfrac{x^2}{2}+\\dfrac{1}{2x^2}" : "\\dfrac{x^3}{2}+\\dfrac{1}{2x^3}";
  const prim = kind === 3 ? "\\dfrac{x^3}{6}-\\dfrac{1}{2x}" : "\\dfrac{x^4}{8}-\\dfrac{1}{4x^2}";
  return {
    q: `曲線 $y=${y}$ の $${a}\\le x\\le${b}$ の部分の長さ $L$ を求めよ。`,
    form: `$L=${F.f(L)}$`,
    steps: [
      `$y'=${yd}$`,
      `$1+(y')^2=\\left(${yd}\\right)^2+1=\\left(${ys}\\right)^2$（真ん中の項の符号が変わるだけ）`,
      `$L=\\displaystyle\\int_{${a}}^{${b}}\\left(${ys}\\right)dx=\\left[${prim}\\right]_{${a}}^{${b}}=${ftex(L)}$`,
    ],
    detail: (() => {
      const p = kind === 3 ? 4 : 6;
      const sqm = `\\dfrac{x^${p}}{4}-\\dfrac{1}{2}+\\dfrac{1}{4x^${p}}`, sqp = `\\dfrac{x^${p}}{4}+\\dfrac{1}{2}+\\dfrac{1}{4x^${p}}`;
      const Fa = Fx(a), Fb = Fx(b);
      return [
        `方針：曲線の長さは $L=\\displaystyle\\int_{${a}}^{${b}}\\sqrt{1+(y')^2}\\,dx$。ふつうは根号がはずれないが、この曲線は $1+(y')^2$ がちょうど平方の形になるように作られている。それに気づけば積分できる。`,
        `微分：$y=${y}$ より $y'=${yd}$。`,
        `2乗：$(y')^2=${sqm}$（$(u-v)^2=u^2-2uv+v^2$ の真ん中の項。$y'$ の2つの項の積 $uv$ が $\\dfrac14$ なので、真ん中は $-\\dfrac12$）。`,
        `$1$ を足す：$1+(y')^2=${sqp}=\\left(${ys}\\right)^2$。真ん中の符号が $-$ から $+$ に変わっただけで、また平方の形になる。`,
        `$x>0$ では $${ys}>0$ なので、$\\sqrt{1+(y')^2}=${ys}$（絶対値はいらない）。`,
        `積分：原始関数は $${prim}$。$x=${b}$ で $${ftex(Fb)}$、$x=${a}$ で $${ftex(Fa)}$。`,
        `よって $L=${ftex(Fb)}-${Fa[0] < 0 ? `\\left(${ftex(Fa)}\\right)` : ftex(Fa)}=${ftex(L)}$。`,
        `確かめ：$\\sqrt{1+(y')^2}\\ge1$ なので、$L$ は $x$ の幅 $${b - a}$ 以上になるはず。$${ftex(L)}\\approx${(L[0] / L[1]).toFixed(2)}$ で条件を満たす。よくあるまちがい：$\\sqrt{1+(y')^2}$ を $1+y'$ としてしまう、原始関数の $-$ の符号を落とす。`,
      ];
    })(),
    point: "$(u-v)^2+4uv=(u+v)^2$ の形。$y'$ の2つの項の積が $-\\frac14$ になるように作られた曲線は、根号がきれいにはずれる。",
    v: { kind, a, b },
  };
});

/* ================= 推定・検定（数学B） ================= */
const fx = (v, k) => (v / 10 ** k).toFixed(k);
add("x6-ci", "prob", "B", 2, "母平均の推定（信頼度95%）", (t, F) => {
  const rn = t.pick([4, 5, 6, 7, 8, 10, 12, 15, 20]), sd = t.ri(2, 30), n = rn * rn;
  need((196 * sd) % rn === 0);
  const w = (196 * sd) / rn, xb = t.ri(300, 900) * 10, lo = xb - w, hi = xb + w;
  need(lo > 0 && w < 1000);
  const [obj, unit] = t.pick([["ある工場で作る製品の重さ", "g"], ["ある町の高校生の通学時間", "分"], ["ある品種のリンゴ1個の重さ", "g"], ["ある試験の得点", "点"]]);
  return {
    q: `${obj}（${unit}）は、母標準偏差 $${sd}$ の分布に従うとする。大きさ $${n}$ の標本を無作為に抽出したところ、標本平均は $${fx(xb, 2).replace(/0$/, "")}$ であった。母平均 $m$ に対する信頼度 $95\\%$ の信頼区間を求めよ（小数第2位まで）。`,
    form: `$${F.dec(lo, 2)}\\le m\\le ${F.dec(hi, 2)}$`,
    steps: [
      `信頼度 $95\\%$ の信頼区間：$\\overline{X}-1.96\\cdot\\dfrac{\\sigma}{\\sqrt n}\\le m\\le\\overline{X}+1.96\\cdot\\dfrac{\\sigma}{\\sqrt n}$`,
      `$\\dfrac{\\sigma}{\\sqrt n}=\\dfrac{${sd}}{${rn}}$、$1.96\\times\\dfrac{${sd}}{${rn}}=${fx(w, 2)}$`,
      `$${fx(xb, 2)}\\pm${fx(w, 2)}$ より $${fx(lo, 2)}\\le m\\le${fx(hi, 2)}$`,
    ],
    point: "標本平均のばらつきは $\\dfrac{\\sigma}{\\sqrt n}$（$\\sigma$ そのものではない）。$95\\%$ なら $1.96$ 倍を足し引きする。",
    v: { sd, n, xb },
  };
});

add("x6-ciprop", "prob", "B", 3, "母比率の推定", (t, F) => {
  const p10 = t.pick([1, 2, 5, 8, 9]), rn = t.pick([10, 20, 30, 40, 50, 60]), n = rn * rn;
  const sqv = { 1: 3000, 2: 4000, 5: 5000, 8: 4000, 9: 3000 }[p10]; // √(p(1-p)) を 10^4 倍
  need(sqv % rn === 0);
  const s4 = sqv / rn;
  need(s4 % 25 === 0);
  const w4 = (196 * s4) / 100, p4 = p10 * 1000, lo = p4 - w4, hi = p4 + w4;
  need(Number.isInteger(w4) && lo > 0 && hi < 10000);
  const k = (p10 * n) / 10;
  const ctx = t.pick([["ある市の有権者", "人", "ある政策に賛成"], ["ある工場の製品", "個", "不良品"], ["ある池の魚", "匹", "印のついた魚"]]);
  const d4 = (v) => `0.${String(v).padStart(4, "0")}`;
  return {
    q: `${ctx[0]}から無作為に $${n}$ ${ctx[1]}を選んだところ、${ctx[2]}は $${k}$ ${ctx[1]}であった。${ctx[2]}の母比率 $p$ に対する信頼度 $95\\%$ の信頼区間を求めよ（小数第4位まで）。`,
    form: `$0.${F.digits(String(lo).padStart(4, "0"))}\\le p\\le 0.${F.digits(String(hi).padStart(4, "0"))}$`,
    steps: [
      `標本比率 $R=\\dfrac{${k}}{${n}}=${p10 / 10}$`,
      `$\\sqrt{\\dfrac{R(1-R)}{n}}=\\sqrt{\\dfrac{${p10 / 10}\\times${(10 - p10) / 10}}{${n}}}=${d4(s4).replace(/0+$/, "")}$`,
      `$1.96\\times${d4(s4).replace(/0+$/, "")}=${d4(w4)}$。$${p10 / 10}\\pm${d4(w4)}$ より $${d4(lo)}\\le p\\le${d4(hi)}$`,
    ],
    point: "母比率の推定は $R\\pm1.96\\sqrt{\\dfrac{R(1-R)}{n}}$。$n$ を4倍にすると区間の幅は半分になる。",
    v: { k, n },
  };
});

const NTAB = { 5: 1915, 10: 3413, 15: 4332, 20: 4772, 25: 4938, 30: 4987 }; // P(0≤Z≤z)×10^4（z×10 がキー）
const NTXT = "ただし、$Z$ が標準正規分布に従うとき、$P(0\\le Z\\le z)$ は $z=0.5$ で $0.1915$、$z=1.0$ で $0.3413$、$z=1.5$ で $0.4332$、$z=2.0$ で $0.4772$、$z=2.5$ で $0.4938$、$z=3.0$ で $0.4987$ とする。";
const BIN = [
  { n: 100, p: [1, 2], m: 50, s: 5, c: "1枚の硬貨を", e: "表が出る" }, { n: 400, p: [1, 2], m: 200, s: 10, c: "1枚の硬貨を", e: "表が出る" },
  { n: 900, p: [1, 2], m: 450, s: 15, c: "1枚の硬貨を", e: "表が出る" }, { n: 720, p: [1, 6], m: 120, s: 10, c: "1個のさいころを", e: "1の目が出る" },
  { n: 180, p: [1, 6], m: 30, s: 5, c: "1個のさいころを", e: "1の目が出る" }, { n: 450, p: [1, 3], m: 150, s: 10, c: "1個のさいころを", e: "3の倍数の目が出る" },
];
add("x6-normapprox", "prob", "B", 3, "二項分布の正規分布による近似", (t, F) => {
  const B = t.pick(BIN), kind = t.pick(["ge", "le", "bt"]), z1 = t.pick([5, 10, 15, 20, 25, 30]), z2 = t.pick([5, 10, 15, 20, 25, 30]);
  const d1 = (z1 * B.s) / 10, d2 = (z2 * B.s) / 10;
  need(Number.isInteger(d1) && Number.isInteger(d2));
  const ans = kind === "bt" ? NTAB[z1] + NTAB[z2] : 5000 - NTAB[z1];
  const ev = kind === "ge" ? `$X\\ge ${B.m + d1}$` : kind === "le" ? `$X\\le ${B.m - d1}$` : `$${B.m - d1}\\le X\\le ${B.m + d2}$`;
  const z = (v) => (v / 10).toFixed(1);
  return {
    q: `${B.c} $${B.n}$ 回投げるとき、${B.e}回数を $X$ とする。$X$ の分布を正規分布で近似して、${ev} となる確率を求めよ。<br>${NTXT}`,
    form: `$0.${F.digits(String(ans).padStart(4, "0"))}$`,
    steps: [
      `$X$ は二項分布 $B\\left(${B.n},\\ \\dfrac{${B.p[0]}}{${B.p[1]}}\\right)$ に従う。$m=${B.n}\\times\\dfrac{${B.p[0]}}{${B.p[1]}}=${B.m}$、$\\sigma=\\sqrt{${B.n}\\cdot\\dfrac{${B.p[0]}}{${B.p[1]}}\\cdot\\dfrac{${B.p[1] - B.p[0]}}{${B.p[1]}}}=${B.s}$`,
      `$Z=\\dfrac{X-${B.m}}{${B.s}}$ とおくと $Z$ は近似的に標準正規分布に従う`,
      kind === "ge" ? `$P(X\\ge${B.m + d1})=P(Z\\ge${z(z1)})=0.5-P(0\\le Z\\le${z(z1)})=0.5-0.${NTAB[z1]}=0.${String(ans).padStart(4, "0")}$`
        : kind === "le" ? `$P(X\\le${B.m - d1})=P(Z\\le-${z(z1)})=0.5-P(0\\le Z\\le${z(z1)})=0.${String(ans).padStart(4, "0")}$`
        : `$P(-${z(z1)}\\le Z\\le${z(z2)})=P(0\\le Z\\le${z(z1)})+P(0\\le Z\\le${z(z2)})=0.${NTAB[z1]}+0.${NTAB[z2]}=0.${String(ans).padStart(4, "0")}$`,
    ],
    point: "二項分布 $B(n,p)$ は $n$ が大きいとき $N(np,\\ np(1-p))$ で近似できる。標準化して表を使う。",
    v: { n: B.n, p: B.p[0] / B.p[1], kind, lo: B.m - d1, hi: kind === "bt" ? B.m + d2 : B.m + d1 },
  };
});

add("x6-test", "prob", "B", 4, "仮説検定（両側・片側）", (t, F) => {
  const B = t.pick(BIN), side = t.pick(["two", "one"]), d = t.ri(-30, 30);
  need((10 * d) % B.s === 0);
  const z10 = (10 * d) / B.s;
  need(Math.abs(z10) >= 6 && Math.abs(z10) <= 30 && (side === "two" || d > 0));
  const reject = side === "two" ? Math.abs(z10) >= 19.6 : z10 >= 16.4;
  const pp = `\\dfrac{${B.p[0]}}{${B.p[1]}}`;
  const claim = side === "two" ? `${B.e}確率は $${pp}$ ではない` : `${B.e}確率は $${pp}$ より大きい`;
  const choices = [`仮説は棄却され、${claim}と判断できる`, `仮説は棄却されず、${claim}とは判断できない`];
  const ans = reject ? 0 : 1;
  return {
    q: `${B.c} $${B.n}$ 回投げたところ、${B.e.replace("出る", "出た")}のは $${B.m + d}$ 回であった。${claim}といえるかを、有意水準 $5\\%$ で${side === "two" ? "両側" : "片側"}検定したい。「${B.e}確率は $${pp}$」を帰無仮説とし、${B.e}回数 $X$ の分布を正規分布で近似する。$z=\\dfrac{X-m}{\\sigma}$ の値（小数第1位まで）と、判断を⓪・①から選べ。<br>ただし、標準正規分布で $P(|Z|\\ge1.96)=0.05$、$P(Z\\ge1.64)=0.05$ とする。`,
    choices,
    form: `$z=${F.dec(z10, 1)}$、判断 ${F.ch(ans, 2)}`,
    steps: [
      `仮説が正しいとき $X$ は $B\\left(${B.n},\\ ${pp}\\right)$：$m=${B.m}$、$\\sigma=${B.s}$`,
      `$z=\\dfrac{${B.m + d}-${B.m}}{${B.s}}=${(z10 / 10).toFixed(1)}$`,
      side === "two" ? `両側検定の棄却域は $|z|\\ge1.96$。$|z|=${Math.abs(z10 / 10).toFixed(1)}$ は${reject ? "棄却域に入る" : "棄却域に入らない"}` : `片側検定（大きいほう）の棄却域は $z\\ge1.64$。$z=${(z10 / 10).toFixed(1)}$ は${reject ? "棄却域に入る" : "棄却域に入らない"}`,
      `よって ${CIRC[ans]}`,
    ],
    point: "「異なる」は両側（$|z|\\ge1.96$）、「大きい」「出やすい」は片側（$z\\ge1.64$）。棄却されないときは「正しい」ではなく「判断できない」。",
    detail: [
      `方針：「${B.e}確率は $${pp}$」と仮に決めて（帰無仮説）、そのもとで $${B.m + d}$ 回という結果が「めったに起きないこと」かどうかを調べる。めったに起きない（確率 $5\\%$ 以下の範囲に入る）なら仮説を捨てる（棄却する）。`,
      `仮説：帰無仮説は「確率 $=${pp}$」、対立仮説は${side === "two" ? `「確率 $\\ne${pp}$」（大きいか小さいかは問わない → 両側検定）` : `「確率 $>${pp}$」（大きいほうだけ → 片側検定）`}。`,
      `帰無仮説のもとで $X$ は二項分布 $B\\left(${B.n},\\ ${pp}\\right)$ にしたがう。平均 $m=${B.n}\\times${pp}=${B.m}$、標準偏差 $\\sigma=\\sqrt{${B.n}\\times${pp}\\times\\dfrac{${B.p[1] - B.p[0]}}{${B.p[1]}}}=\\sqrt{${B.s * B.s}}=${B.s}$。`,
      `$${B.n}$ 回は十分大きいので、$X$ は正規分布 $N(${B.m},\\ ${B.s}^2)$ で近似できる。標準化すると $z=\\dfrac{X-${B.m}}{${B.s}}$ は標準正規分布にしたがうとみなせる。`,
      `実際の値：$z=\\dfrac{${B.m + d}-${B.m}}{${B.s}}=\\dfrac{${d}}{${B.s}}=${(z10 / 10).toFixed(1)}$。`,
      side === "two"
        ? `有意水準 $5\\%$ の両側検定では、両はし $2.5\\%$ ずつが棄却域で $|z|\\ge1.96$。$|z|=${Math.abs(z10 / 10).toFixed(1)}$ は $1.96$ ${reject ? "以上なので棄却域に入る" : "より小さいので棄却域に入らない"}。`
        : `有意水準 $5\\%$ の片側検定（大きいほう）では、右はし $5\\%$ が棄却域で $z\\ge1.64$。$z=${(z10 / 10).toFixed(1)}$ は $1.64$ ${reject ? "以上なので棄却域に入る" : "より小さいので棄却域に入らない"}。`,
      reject ? `よって帰無仮説は棄却され、「${claim}」と判断できる（${CIRC[ans]}）。` : `よって帰無仮説は棄却されない。このとき「確率は $${pp}$ である」と証明されたわけではなく、「${claim}」とは判断できない、というだけ（${CIRC[ans]}）。`,
      `よくあるまちがい：両側と片側の基準（$1.96$ と $1.64$）を取りちがえる。標準偏差を $\\sqrt{np}$ や分散 $${B.s * B.s}$ のままで割ってしまう。`,
    ],
    v: { n: B.n, p: B.p[0] / B.p[1], x: B.m + d, side },
  };
});

add("x6-samplesize", "prob", "B", 4, "信頼区間の幅と標本の大きさ", (t, F) => {
  const sd = t.pick([4, 5, 6, 8, 10, 12, 15, 20]), w = t.pick([1, 2, 3, 4, 5]);
  const num = (392 * sd) ** 2, den = (100 * w) ** 2, n = Math.ceil(num / den - 1e-12);
  need(n >= 20 && n <= 5000 && num % den !== 0);
  const v = (3.92 * sd) / w;
  return {
    q: `母標準偏差が $${sd}$ の母集団から大きさ $n$ の標本をとり、母平均を信頼度 $95\\%$ で推定する。信頼区間の幅（上のはし − 下のはし）を $${w}$ 以下にするには、$n$ を少なくともいくつにすればよいか。`,
    form: `$n=${F.n(n)}$`,
    steps: [
      `信頼区間の幅は $2\\times1.96\\times\\dfrac{${sd}}{\\sqrt n}=\\dfrac{${(3.92 * sd).toFixed(2).replace(/\.?0+$/, "")}}{\\sqrt n}$`,
      `$\\dfrac{${(3.92 * sd).toFixed(2).replace(/\.?0+$/, "")}}{\\sqrt n}\\le ${w}$ より $\\sqrt n\\ge ${+v.toFixed(4)}$、$n\\ge ${+(v * v).toFixed(4)}$`,
      `これを満たす最小の整数は $n=${n}$`,
    ],
    point: "幅は $\\dfrac{1}{\\sqrt n}$ に比例する。不等式を2乗して $n$ の範囲を出し、整数に切り上げる。",
    detail: (() => {
      const c = (3.92 * sd).toFixed(2).replace(/\.?0+$/, "");
      const wid = (nn) => ((3.92 * sd) / Math.sqrt(nn)).toFixed(4);
      return [
        `方針：信頼区間の「幅」を $n$ の式で表し、それが $${w}$ 以下になる不等式を解く。答えは整数なので、最後に切り上げる。`,
        `母平均の信頼度 $95\\%$ の信頼区間は $\\left[\\overline{X}-1.96\\cdot\\dfrac{\\sigma}{\\sqrt n},\\ \\overline{X}+1.96\\cdot\\dfrac{\\sigma}{\\sqrt n}\\right]$。上のはしから下のはしを引くと、幅は $2\\times1.96\\cdot\\dfrac{\\sigma}{\\sqrt n}$。`,
        `$\\sigma=${sd}$ を入れると、幅は $\\dfrac{3.92\\times${sd}}{\\sqrt n}=\\dfrac{${c}}{\\sqrt n}$。`,
        `条件：$\\dfrac{${c}}{\\sqrt n}\\le ${w}$。両辺に $\\sqrt n$ を掛けて $${w}$ で割ると $\\sqrt n\\ge \\dfrac{${c}}{${w}}=${+v.toFixed(4)}$。`,
        `両辺とも正なので2乗してよい：$n\\ge ${+(v * v).toFixed(4)}$。`,
        `これを満たす最小の整数は $n=${n}$（四捨五入ではなく切り上げ）。`,
        `確かめ：$n=${n}$ のとき幅は $\\dfrac{${c}}{\\sqrt{${n}}}\\approx${wid(n)}\\le${w}$、$n=${n - 1}$ のとき $\\dfrac{${c}}{\\sqrt{${n - 1}}}\\approx${wid(n - 1)}>${w}$ で、$${n}$ がちょうど境目。`,
        `よくあるまちがい：幅を片側だけの $1.96\\cdot\\dfrac{\\sigma}{\\sqrt n}$ で計算する（答えが約 $\\dfrac14$ になってしまう）。また $n\\ge${+(v * v).toFixed(4)}$ を四捨五入して小さい値にしてしまう。`,
      ];
    })(),
    v: { sd, w },
  };
});

/* ================= 媒介変数表示と極座標（数学C） ================= */
// 角のセット：[θ/π の分子, 分母]
const ANG = { 3: [[1, 3], [2, 3], [4, 3], [5, 3]], 6: [[1, 6], [5, 6], [7, 6], [11, 6]], 4: [[1, 4], [3, 4], [5, 4], [7, 4]] };
const angTex = ([n, d]) => (n === 1 ? `\\dfrac{\\pi}{${d}}` : `\\dfrac{${n}}{${d}}\\pi`);
add("x6-polar2xy", "fig", "C", 1, "極座標を直交座標に", (t, F) => {
  const g = t.pick([3, 6, 4]), th = t.pick(ANG[g]), k = t.ri(2, 4), rad = (th[0] * Math.PI) / th[1];
  const sx = Math.sign(Math.cos(rad)), sy = Math.sign(Math.sin(rad));
  let rtx, form, X, Y;
  if (g === 3) { rtx = `${2 * k}`; X = sx * k; Y = sy * k; form = `$(${F.n(X)},\\ ${F.n(Y)}\\sqrt{3})$`; }
  else if (g === 6) { rtx = `${2 * k}`; X = sx * k; Y = sy * k; form = `$(${F.n(X)}\\sqrt{3},\\ ${F.n(Y)})$`; }
  else { rtx = `${k}\\sqrt{2}`; X = sx * k; Y = sy * k; form = `$(${F.n(X)},\\ ${F.n(Y)})$`; }
  return {
    q: `極座標が $\\left(${rtx},\\ ${angTex(th)}\\right)$ である点の直交座標を求めよ。`,
    form,
    steps: [`$x=r\\cos\\theta,\\ y=r\\sin\\theta$`, `$x=${rtx}\\cos${angTex(th)},\\ y=${rtx}\\sin${angTex(th)}$`, `$\\cos${angTex(th)}=${sx < 0 ? "-" : ""}${g === 3 ? "\\dfrac12" : g === 6 ? "\\dfrac{\\sqrt3}{2}" : "\\dfrac{1}{\\sqrt2}"}$、$\\sin${angTex(th)}=${sy < 0 ? "-" : ""}${g === 3 ? "\\dfrac{\\sqrt3}{2}" : g === 6 ? "\\dfrac12" : "\\dfrac{1}{\\sqrt2}"}$ を使って計算する`],
    point: "極座標 $(r,\\ \\theta)$ → 直交座標 $(r\\cos\\theta,\\ r\\sin\\theta)$。角がどの象限かで符号が決まる。",
    v: { g, r: g === 4 ? k * Math.SQRT2 : 2 * k, th: rad },
  };
});

add("x6-xy2polar", "fig", "C", 2, "直交座標を極座標に", (t, F) => {
  const g = t.pick([3, 6, 4]), th = t.pick(ANG[g]), k = t.ri(1, 4), rad = (th[0] * Math.PI) / th[1];
  const sx = Math.sign(Math.cos(rad)), sy = Math.sign(Math.sin(rad));
  const kk = k === 1 ? "" : k;
  const pt = g === 3 ? `${sx * k},\\ ${sy < 0 ? "-" : ""}${kk}\\sqrt{3}` : g === 6 ? `${sx < 0 ? "-" : ""}${kk}\\sqrt{3},\\ ${sy * k}` : `${sx * k},\\ ${sy * k}`;
  const rForm = g === 4 ? `$r=${F.n(k)}\\sqrt{2}$` : `$r=${F.n(2 * k)}$`;
  const form = `${rForm}、$\\theta=${F.f(th)}\\pi$`;
  return {
    q: `直交座標が $(${pt})$ である点を極座標 $(r,\\ \\theta)$ で表せ。ただし $r>0,\\ 0\\le\\theta<2\\pi$ とする。`,
    form,
    steps: [`$r=\\sqrt{x^2+y^2}=${g === 4 ? `\\sqrt{${2 * k * k}}=${kk}\\sqrt2` : `\\sqrt{${4 * k * k}}=${2 * k}`}$`, `$\\cos\\theta=\\dfrac{x}{r},\\ \\sin\\theta=\\dfrac{y}{r}$ の符号から、点は第${sx > 0 ? (sy > 0 ? "1" : "4") : sy > 0 ? "2" : "3"}象限`, `$\\theta=${angTex(th)}$`],
    point: "$\\tan\\theta$ だけで角を決めると、反対向き（$\\pi$ ずれた角）とまちがえる。$x,\\ y$ の符号で象限を確かめる。",
    v: { x: Math.cos(rad) * (g === 4 ? k * Math.SQRT2 : 2 * k), y: Math.sin(rad) * (g === 4 ? k * Math.SQRT2 : 2 * k), g },
  };
});

add("x6-elim", "fig", "C", 2, "媒介変数を消去する", (t, F) => {
  const kind = t.pick(["par", "ell", "hyp"]);
  if (kind === "par") {
    const h = t.ri(-3, 3), b = t.ri(-4, 4), c = t.ri(-5, 5);
    const p = b - 2 * h, q = h * h - b * h + c;
    return {
      q: `媒介変数 $t$ で $x=${P([[1, "t"], [h, ""]])},\\ y=${P([[1, "t^2"], [b, "t"], [c, ""]])}$ と表される曲線を、$y=x^2+px+q$ の形で表せ。`,
      form: `$y=x^2+(${F.n(p)})x+(${F.n(q)})$`,
      steps: [`$x=${P([[1, "t"], [h, ""]])}$ より $t=${P([[1, "x"], [-h, ""]])}$`, `$y$ の式に代入：$y=${sq(xm(h))}${b ? `${b > 0 ? "+" : "-"}${Math.abs(b) === 1 ? "" : Math.abs(b)}(${xm(h)})` : ""}${sg(c)}$`, `展開して $y=${P([[1, "x^2"], [p, "x"], [q, ""]])}$`],
      point: "1次の式から $t$ を $x$ で表して代入するのが基本。",
      v: { kind, h, b, c },
    };
  }
  if (kind === "ell") {
    const p = t.ri(-3, 3), q = t.ri(-3, 3), a = t.ri(2, 5), b = t.ri(2, 5);
    need(a !== b);
    return {
      q: `媒介変数 $\\theta$ で $x=${P([[p, ""], [a, "\\cos\\theta"]])},\\ y=${P([[q, ""], [b, "\\sin\\theta"]])}$ と表される曲線を $\\dfrac{(x-p)^2}{A}+\\dfrac{(y-q)^2}{B}=1$ の形で表すとき、$p,\\ q,\\ A,\\ B$ を求めよ。`,
      form: `$p=${F.n(p)},\\ q=${F.n(q)},\\ A=${F.n(a * a)},\\ B=${F.n(b * b)}$`,
      steps: [`$\\cos\\theta=\\dfrac{${xm(p)}}{${a}},\\ \\sin\\theta=\\dfrac{${xm(q, "y")}}{${b}}$`, `$\\cos^2\\theta+\\sin^2\\theta=1$ に代入：$\\dfrac{${sq(xm(p))}}{${a * a}}+\\dfrac{${sq(xm(q, "y"))}}{${b * b}}=1$`],
      point: "$\\cos\\theta,\\ \\sin\\theta$ の式は $\\cos^2\\theta+\\sin^2\\theta=1$ で消す。中心 $(p,q)$ の楕円になる。",
      v: { kind, p, q, a, b },
    };
  }
  const k = t.ri(1, 3), K = k === 1 ? "" : k;
  return {
    q: `媒介変数 $t$（$t\\ne0$）で $x=${K}\\left(t+\\dfrac{1}{t}\\right),\\ y=${K}\\left(t-\\dfrac{1}{t}\\right)$ と表される曲線を、$x^2-y^2=c$ の形で表せ。`,
    form: `$x^2-y^2=${F.n(4 * k * k)}$`,
    steps: [`$x^2=${k * k === 1 ? "" : k * k}\\left(t^2+2+\\dfrac{1}{t^2}\\right),\\ y^2=${k * k === 1 ? "" : k * k}\\left(t^2-2+\\dfrac{1}{t^2}\\right)$`, `引くと $t^2$ と $\\dfrac{1}{t^2}$ が消えて $x^2-y^2=${4 * k * k}$`],
    point: "$t$ を直接消しにくいときは、2乗して引く・足すなど、$t$ がまとめて消える組み合わせをさがす。",
    v: { kind, k },
  };
});

add("x6-polareq", "fig", "C", 3, "極方程式を直交座標の方程式に", (t, F) => {
  const kind = t.pick(["circ", "line3", "line6", "hyp", "hyp2"]);
  if (kind === "circ") {
    let [a, b] = t.pick([[3, 4], [4, 3], [0, 1], [1, 0], [0, 2], [2, 0], [0, 3], [3, 0], [6, 8], [8, 6]]);
    a *= t.pick([1, -1]); b *= t.pick([1, -1]);
    const R = Math.hypot(a, b);
    return {
      q: `極方程式 $r=${P([[2 * a, "\\cos\\theta"], [2 * b, "\\sin\\theta"]])}$ が表す円の中心の直交座標と半径を求めよ。`,
      form: `中心 $(${F.n(a)},\\ ${F.n(b)})$、半径 $${F.n(R)}$`,
      steps: [`両辺に $r$ を掛ける：$r^2=${P([[2 * a, "r\\cos\\theta"], [2 * b, "r\\sin\\theta"]])}$`, `$r^2=x^2+y^2,\\ r\\cos\\theta=x,\\ r\\sin\\theta=y$：$x^2+y^2=${P([[2 * a, "x"], [2 * b, "y"]])}$`, `平方完成：$${circTex(a, b, R * R)}$`],
      point: "$r\\cos\\theta=x,\\ r\\sin\\theta=y,\\ r^2=x^2+y^2$ が使える形にするため、まず両辺に $r$ を掛ける。",
      v: { kind, a, b },
    };
  }
  if (kind === "line3" || kind === "line6") {
    const d = t.ri(1, 5), s = t.pick([1, -1]), al = kind === "line3" ? [1, 3] : [1, 6];
    const inner = `\\theta${s > 0 ? "-" : "+"}${angTex(al)}`;
    const form = kind === "line3" ? `$x+(${F.n(s)})\\sqrt{3}\\,y=${F.n(2 * d)}$` : `$\\sqrt{3}\\,x+(${F.n(s)})y=${F.n(2 * d)}$`;
    return {
      q: `極方程式 $r\\cos\\left(${inner}\\right)=${d}$ を直交座標の方程式で表せ。`,
      form,
      steps: [
        `加法定理：$r\\cos\\theta\\cos${angTex(al)}${s > 0 ? "+" : "-"}r\\sin\\theta\\sin${angTex(al)}=${d}$`,
        kind === "line3" ? `$\\dfrac12x${s > 0 ? "+" : "-"}\\dfrac{\\sqrt3}{2}y=${d}$` : `$\\dfrac{\\sqrt3}{2}x${s > 0 ? "+" : "-"}\\dfrac12y=${d}$`,
        `両辺を2倍して ${kind === "line3" ? `$x${s > 0 ? "+" : "-"}\\sqrt3\\,y=${2 * d}$` : `$\\sqrt3\\,x${s > 0 ? "+" : "-"}y=${2 * d}$`}`,
      ],
      point: "$r\\cos(\\theta-\\alpha)=d$ は、原点からの距離が $d$ の直線。加法定理で $r\\cos\\theta,\\ r\\sin\\theta$ を作る。",
      v: { kind, d, s, al: (s * Math.PI) / al[1] },
    };
  }
  const c = t.pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
  if (kind === "hyp") return {
    q: `極方程式 $r^2\\sin2\\theta=${2 * c}$ を直交座標の方程式で表せ。`,
    form: `$xy=${F.n(c)}$`,
    steps: [`2倍角：$r^2\\sin2\\theta=2r\\cos\\theta\\cdot r\\sin\\theta=2xy$`, `$2xy=${2 * c}$ より $xy=${c}$`],
    point: "$\\sin2\\theta,\\ \\cos2\\theta$ があれば2倍角で $r\\cos\\theta,\\ r\\sin\\theta$ に分ける。",
    v: { kind, c },
  };
  return {
    q: `極方程式 $r^2\\cos2\\theta=${c}$ を直交座標の方程式で表せ。`,
    form: `$x^2-y^2=${F.n(c)}$`,
    steps: [`2倍角：$r^2\\cos2\\theta=r^2(\\cos^2\\theta-\\sin^2\\theta)=(r\\cos\\theta)^2-(r\\sin\\theta)^2$`, `$x^2-y^2=${c}$`],
    point: "$\\sin2\\theta,\\ \\cos2\\theta$ があれば2倍角で $r\\cos\\theta,\\ r\\sin\\theta$ に分ける。",
    v: { kind, c },
  };
});

add("x6-polarconic", "fig", "C", 4, "極方程式と2次曲線", (t, F) => {
  const kind = t.pick(["para", "ell"]), l = t.ri(1, 4), s = t.pick([1, -1]);
  if (kind === "para") return {
    q: `極方程式 $r=\\dfrac{${l}}{1${s > 0 ? "-" : "+"}\\cos\\theta}$ を直交座標の方程式で表すと、$y^2=ax+b$ の形になる。$a,\\ b$ を求めよ。`,
    form: `$y^2=${F.n(2 * s * l)}x+${F.n(l * l)}$`,
    steps: [`分母を払う：$r${s > 0 ? "-" : "+"}r\\cos\\theta=${l}$ より $r=${l}${s > 0 ? "+" : "-"}x$`, `両辺を2乗：$x^2+y^2=(${l}${s > 0 ? "+" : "-"}x)^2=${l * l}${s > 0 ? "+" : "-"}${2 * l}x+x^2$`, `$y^2=${2 * s * l}x+${l * l}$（放物線）`],
    point: "$r\\cos\\theta=x$ を使える形に分母を払い、$r=\\sqrt{x^2+y^2}$ を2乗して消す。",
    detail: [
      `方針：極座標と直交座標は $x=r\\cos\\theta,\\ y=r\\sin\\theta,\\ r^2=x^2+y^2$ でつながる。式の中に $r\\cos\\theta$ のかたまりを作れば $x$ に置きかえられるので、まず分母を払う。`,
      `分母を払う：両辺に $1${s > 0 ? "-" : "+"}\\cos\\theta$ を掛けて $r${s > 0 ? "-" : "+"}r\\cos\\theta=${l}$。`,
      `$r\\cos\\theta=x$ を入れると $r${s > 0 ? "-" : "+"}x=${l}$、つまり $r=${l}${s > 0 ? "+" : "-"}x$。`,
      `$r$ を消すために両辺を2乗し、$r^2=x^2+y^2$ を使う：$x^2+y^2=(${l}${s > 0 ? "+" : "-"}x)^2=${l * l}${s > 0 ? "+" : "-"}${2 * l}x+x^2$。`,
      `両辺の $x^2$ が消えて $y^2=${2 * s * l}x+${l * l}$。よって $a=${2 * s * l},\\ b=${l * l}$（放物線）。`,
      `確かめ：$\\theta=\\dfrac{\\pi}{2}$ のとき $r=${l}$ で、点は $(0,\\ ${l})$。$y^2=${l * l}$、右辺 $${2 * s * l}\\cdot0+${l * l}=${l * l}$ で一致する。`,
      `よくあるまちがい：$r=\\sqrt{x^2+y^2}$ のまま残して2乗を忘れる。$1+\\cos\\theta$ と $1-\\cos\\theta$ で $x$ の係数の符号が変わることに注意（$r=\\dfrac{l}{1-e\\cos\\theta}$ で $e=1$ なので放物線）。`,
    ],
    v: { kind, l, s },
  };
  return {
    q: `極方程式 $r=\\dfrac{${2 * l}}{2${s > 0 ? "-" : "+"}\\cos\\theta}$ を直交座標の方程式で表すと、$3x^2+4y^2+ax=b$ の形になる。$a,\\ b$ を求めよ。`,
    form: `$3x^2+4y^2+(${F.n(-4 * s * l)})x=${F.n(4 * l * l)}$`,
    steps: [`分母を払う：$2r${s > 0 ? "-" : "+"}r\\cos\\theta=${2 * l}$ より $2r=${2 * l}${s > 0 ? "+" : "-"}x$`, `両辺を2乗：$4(x^2+y^2)=${4 * l * l}${s > 0 ? "+" : "-"}${4 * l}x+x^2$`, `整理して $3x^2+4y^2${s > 0 ? "-" : "+"}${4 * l}x=${4 * l * l}$（楕円）`],
    point: "$r=\\dfrac{l}{1-e\\cos\\theta}$ の形で、$e=1$ なら放物線、$0<e<1$ なら楕円になる。",
    detail: [
      `方針：$x=r\\cos\\theta,\\ r^2=x^2+y^2$ を使う。分母を払って $r\\cos\\theta$ のかたまりを作り、$x$ に置きかえてから2乗して $r$ を消す。`,
      `分母を払う：両辺に $2${s > 0 ? "-" : "+"}\\cos\\theta$ を掛けて $2r${s > 0 ? "-" : "+"}r\\cos\\theta=${2 * l}$。`,
      `$r\\cos\\theta=x$ を入れると $2r=${2 * l}${s > 0 ? "+" : "-"}x$。`,
      `両辺を2乗：$4r^2=(${2 * l}${s > 0 ? "+" : "-"}x)^2$、つまり $4(x^2+y^2)=${4 * l * l}${s > 0 ? "+" : "-"}${4 * l}x+x^2$。`,
      `整理：$4x^2-x^2+4y^2${s > 0 ? "-" : "+"}${4 * l}x=${4 * l * l}$ より $3x^2+4y^2${s > 0 ? "-" : "+"}${4 * l}x=${4 * l * l}$。よって $a=${-4 * s * l},\\ b=${4 * l * l}$。`,
      `確かめ：$\\theta=\\dfrac{\\pi}{2}$ のとき $r=\\dfrac{${2 * l}}{2}=${l}$ で、点は $(0,\\ ${l})$。左辺 $3\\cdot0+4\\cdot${l * l}=${4 * l * l}$ で右辺と一致する。`,
      `形の見分け方：分母と分子を $2$ で割ると $r=\\dfrac{${l}}{1${s > 0 ? "-" : "+"}\\frac12\\cos\\theta}$ で、離心率 $e=\\dfrac12$（$0<e<1$）なので楕円。よくあるまちがい：2乗した右辺の $x^2$ を左辺に移し忘れて $4x^2$ のまま残す。`,
    ],
    v: { kind, l, s },
  };
});

/* ================= n進法（数学A） ================= */
const toB = (N, k) => N.toString(k);
const expand = (str, k) => [...str].map((d, i) => `${d}\\cdot${k}^{${str.length - 1 - i}}`).join("+");
add("x6-baseconv", "intg", "A", 1, "10進法と n 進法の変換", (t, F) => {
  const k = t.pick([2, 3, 4, 6, 7, 8]), N = t.ri(k === 2 ? 10 : k + 3, k === 2 ? 60 : Math.min(k ** 3 * 2, 400));
  const s = toB(N, k);
  need(s.length >= 3 && s.length <= 6);
  if (t.ri(0, 1)) {
    const st = []; let x = N; while (x > 0) { st.push(`$${x}\\div${k}=${Math.floor(x / k)}$ 余り $${x % k}$`); x = Math.floor(x / k); }
    return {
      q: `10進法で表された数 $${N}$ を ${k} 進法で表せ。`,
      form: `$${F.digits(s)}_{(${k})}$`,
      steps: [`$${k}$ で割り続けて余りを書く：`, ...st, `余りを下から並べて $${s}_{(${k})}$`],
      point: "$k$ 進法へは「$k$ で割った余り」を下から読む。",
      v: { N, k, dir: "to" },
    };
  }
  return {
    q: `${k} 進法で表された数 $${s}_{(${k})}$ を10進法で表せ。`,
    form: `$${F.n(N)}$`,
    steps: [`右から $${k}^0,\\ ${k}^1,\\ ${k}^2,\\dots$ の位`, `$${expand(s, k)}=${N}$`],
    point: "各位の数字 × 位の重み（$k$ の累乗）をすべて足す。",
    v: { N, k, dir: "from" },
  };
});

add("x6-basecalc", "intg", "A", 2, "n 進法のたし算・かけ算", (t, F) => {
  const k = t.pick([2, 3, 4, 5]), op = t.pick(["+", "×"]);
  const a = op === "+" ? t.ri(k * k, k ** 4 - 1) : t.ri(k + 1, k ** 3 - 1), b = op === "+" ? t.ri(k * k, k ** 4 - 1) : t.ri(k + 1, k * k - 1);
  const r = op === "+" ? a + b : a * b, sa = toB(a, k), sb = toB(b, k), sr = toB(r, k);
  need(sr.length <= 8 && sa.length >= 2 && sb.length >= 2);
  return {
    q: `${k} 進法で表された数の計算 $${sa}_{(${k})}${op === "+" ? "+" : "\\times"}${sb}_{(${k})}$ の結果を ${k} 進法で表せ。`,
    form: `$${F.digits(sr)}_{(${k})}$`,
    steps: [`10進法に直す：$${sa}_{(${k})}=${a}$、$${sb}_{(${k})}=${b}$`, `$${a}${op === "+" ? "+" : "\\times"}${b}=${r}$`, `$${r}$ を ${k} 進法に直して $${sr}_{(${k})}$`],
    point: `${op === "+" ? "そのまま筆算するなら、各位が $k$ になったら1つ上の位へくり上げる。" : "迷ったら10進法に直して計算し、最後に $k$ 進法へ戻すと確実。"}`,
    v: { k, a: sa, b: sb, op },
  };
});

add("x6-basemn", "intg", "A", 2, "m 進法から n 進法へ", (t, F) => {
  const m = t.pick([2, 3, 4, 5, 6, 7, 8]), n = t.pick([2, 3, 4, 5, 6, 7, 8, 9]), N = t.ri(20, 300);
  need(m !== n);
  const sm = toB(N, m), sn = toB(N, n);
  need(sm.length <= 7 && sn.length <= 7);
  return {
    q: `${m} 進法で表された数 $${sm}_{(${m})}$ を ${n} 進法で表せ。`,
    form: `$${F.digits(sn)}_{(${n})}$`,
    steps: [`いったん10進法に直す：$${expand(sm, m)}=${N}$`, `$${N}$ を $${n}$ で割り続けて余りを下から読む：$${sn}_{(${n})}$`],
    point: "$m$ 進法 → 10進法 → $n$ 進法 の順に。10進法を経由するのがいちばん安全。",
    v: { m, n, sm },
  };
});

add("x6-basefrac", "intg", "A", 3, "n 進法の小数", (t, F) => {
  const kind = t.pick(["toFrac", "to2", "to5"]);
  if (kind === "toFrac") {
    const k = t.pick([2, 3, 4, 5]), L = t.pick([2, 3]);
    const ds = Array.from({ length: L }, () => t.ri(0, k - 1));
    need(ds[L - 1] !== 0);
    const num = ds.reduce((s, d) => s * k + d, 0), v = fr(num, k ** L), str = ds.join("");
    return {
      q: `${k} 進法で表された小数 $0.${str}_{(${k})}$ を10進法の分数で表せ。`,
      form: `$${F.f(v)}$`,
      steps: [`小数点以下は $${ds.map((_, i) => `\\dfrac{1}{${k}${i ? `^${i + 1}` : ""}}`).join(",\\ ")}$ の位`, `$${ds.map((d, i) => `\\dfrac{${d}}{${k ** (i + 1)}}`).join("+")}=\\dfrac{${num}}{${k ** L}}${v[1] === k ** L ? "" : `=${ftex(v)}`}$`],
      point: "$k$ 進法の小数第 $i$ 位の重みは $\\dfrac{1}{k^i}$。",
      v: { kind, k, str },
    };
  }
  const k = kind === "to2" ? 2 : 5, L = kind === "to2" ? t.pick([3, 4]) : 2, D = k ** L;
  const a = t.ri(1, D - 1);
  need(a % k !== 0);
  const dec = (a / D).toFixed(L === 4 ? 4 : L === 3 ? 3 : 2).replace(/0+$/, "");
  const s = a.toString(k).padStart(L, "0");
  const st = []; let x = [a, D];
  for (let i = 0; i < L; i++) { const y = x[0] * k; st.push(`$${(x[0] / x[1]).toString()}\\times${k}=${(y / x[1]).toString()}$ → 整数部分 $${Math.floor(y / x[1])}$`); x = [y % x[1], x[1]]; }
  return {
    q: `10進法の小数 $${dec}$ を ${k} 進法で表せ。`,
    form: `$0.${F.digits(s)}_{(${k})}$`,
    steps: [`小数部分に $${k}$ を掛けて、出てきた整数部分を順に並べる：`, ...st, `上から並べて $0.${s}_{(${k})}$`],
    point: "小数は「$k$ を掛けて整数部分を取り出す」をくり返し、上から読む（整数のときと読む向きが逆）。",
    v: { kind, k, a, D },
  };
});

add("x6-basereverse", "intg", "A", 4, "2つの進法で数字が逆に並ぶ数", (t, F) => {
  const m = t.ri(3, 8), n = t.ri(4, 9);
  need(m < n);
  const sols = [];
  const lim = Math.min(m, n);
  for (let a = 1; a < lim; a++) for (let b = 0; b < lim; b++) for (let c = 1; c < lim; c++) if (a * m * m + b * m + c === c * n * n + b * n + a) sols.push([a, b, c, a * m * m + b * m + c]);
  need(sols.length >= 1 && sols.length <= 3);
  const ask = sols.length === 1 ? "one" : t.pick(["max", "min"]);
  const all = sols.map((x) => x[3]);
  const target = ask === "max" ? Math.max(...all) : Math.min(...all);
  return {
    q: `ある自然数 $N$ を ${m} 進法で表すと3桁の数 $abc_{(${m})}$ になり、${n} 進法で表すと数字の並びが逆の3桁の数 $cba_{(${n})}$ になる。${ask === "one" ? "$N$ を10進法で求めよ。" : `このような $N$ のうち${ask === "max" ? "最大" : "最小"}のものを10進法で求めよ。`}`,
    form: `$N=${F.n(target)}$`,
    steps: [
      `$N=${m * m}a+${m}b+c=${n * n}c+${n}b+a$ より $${m * m - 1}a=${n - m}b+${n * n - 1}c$`,
      `$a,\\ b,\\ c$ は $0$ 以上 $${lim - 1}$ 以下の整数（$a\\ge1,\\ c\\ge1$）。この範囲で式を満たす組をさがす`,
      `$(a,\\ b,\\ c)=${sols.map((x) => `(${x[0]},\\ ${x[1]},\\ ${x[2]})`).join(",\\ ")}$ → $N=${all.join(",\\ ")}$`,
    ],
    point: "両方の進法で使える数字は小さいほうの進法未満。文字の範囲をしぼってから、等式を整理して調べる。",
    detail: (() => {
      const best = sols.find((x) => x[3] === target), cmax = Math.floor(((m * m - 1) * (m - 1)) / (n * n - 1));
      return [
        `方針：$n$ 進法の数は「各けたの数字 × 位の重み」の和。2通りの表し方をどちらも10進法の式にして等号で結び、文字 $a,\\ b,\\ c$ の整数の組をさがす。`,
        `$abc_{(${m})}=a\\cdot${m}^2+b\\cdot${m}+c=${m * m}a+${m}b+c$、$cba_{(${n})}=c\\cdot${n}^2+b\\cdot${n}+a=${n * n}c+${n}b+a$。`,
        `等しいとおいて整理：$${m * m}a+${m}b+c=${n * n}c+${n}b+a$ より $${m * m - 1}a=${n - m === 1 ? "" : n - m}b+${n * n - 1}c$。`,
        `文字の範囲：${m} 進法の数字なので $a,\\ b,\\ c$ は $0$〜$${m - 1}$（${n} 進法でも使えるのはこの範囲）。3桁なので先頭の $a$ と $c$ は $1$ 以上。`,
        `しぼりこみ：右辺は $${n * n - 1}c$ 以上、左辺は $${m * m - 1}\\times${m - 1}=${(m * m - 1) * (m - 1)}$ 以下なので、$c\\le${cmax}$。小さい $c$ から順に、$a,\\ b$ の組を調べる。`,
        `見つかる組：$(a,\\ b,\\ c)=${sols.map((x) => `(${x[0]},\\ ${x[1]},\\ ${x[2]})`).join(",\\ ")}$、それぞれ $N=${all.join(",\\ ")}$。${ask === "one" ? "" : `この中で${ask === "max" ? "最大" : "最小"}は $${target}$。`}`,
        `確かめ：$(a,\\ b,\\ c)=(${best[0]},\\ ${best[1]},\\ ${best[2]})$ のとき $${m * m}\\cdot${best[0]}+${m}\\cdot${best[1]}+${best[2]}=${target}$、$${n * n}\\cdot${best[2]}+${n}\\cdot${best[1]}+${best[0]}=${target}$ で一致する。`,
        `よくあるまちがい：数字の範囲を大きいほうの ${n} 進法で考えて $${n - 1}$ まで使ってしまう。また、先頭の数字 $a,\\ c$ に $0$ を入れてしまう。`,
      ];
    })(),
    v: { m, n, ask },
  };
});

/* ---------- 外から使う ---------- */
export const MATH3_TYPES = T;
const hashStr = (str) => { let x = 5381; for (const ch of str) x = (Math.imul(x, 33) + ch.codePointAt(0)) | 0; return "h" + (x >>> 0).toString(36) + str.length; };
const cache = new Map();
export function makeProblem3(id, seed) {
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
      if (globalThis.__MATH3_TEST__) globalThis.__MATH3_TEST__.set(key, v); // テスト用（ふだんは何もしない）
      cache.set(key, p);
      return p;
    } catch (e) { if (!(e instanceof Retry)) throw e; }
  }
  throw new Error("問題を作れませんでした: " + id);
}
