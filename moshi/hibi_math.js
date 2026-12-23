// 日々トレ（juken_app）の数学の問題を、毎週テスト・月一模試で使えるようにする。
// 問題の本体は moshi/hibi/ にある（tools/hibi/sync.mjs でコピーしたもの。直すときは日々トレ側を直す）。
// ノビノートにある型と同じものは入れていない。毎日の学習には出さない（x: 1 の印）。
// d＝難易度1〜10（日々トレのレベル1〜5を、それぞれ2段階に分けた物さし。ノビノートの型と見比べて付けた）
import { MATH2_TYPES, makeProblem2 } from "./hibi/math2.js";
import { MATH3_TYPES, makeProblem3 } from "./hibi/math3.js";
import { MATH4_TYPES, makeProblem4 } from "./hibi/math4.js";
import { MATH5_TYPES, makeProblem5 } from "./hibi/math5.js";
import { MATH6_TYPES, makeProblem6 } from "./hibi/math6.js";
import { MATH7_TYPES, makeProblem7 } from "./hibi/math7.js";

// コース:分野 → 「型の id 難易度」
const MAP = {
  "math-1a:num": "x6-setcount 2,x6-negate 3,x6-necsuf 4,x6-incl 6,x6-incl2 7,x9-symexp 7,x9-factor4 7,x9-quadsq 8,x9-nested 6,x9-intfrac 6,x9-rootsym 6,x9-rootint 7,x9-absineq2 7,x9-ineqint 7,x9-absline 7,x5-posineq 8,x9-sym3 8",
  "math-1a:quad": "x7-rootsrange 8,x9-quadsym 6,x9-quadvline 7,x9-quadabsk 8,x9-cond2var 7,x9-rootsplit 8,x9-commonroot 8,x9-quadlocus 7,xa-bquadmax 9,xa-cprice 6,x9-quadchord 8,x9-movingaxis 9,x9-maxmindiff 9,x9-alwayspos 9",
  "math-1a:trig": "x7-bisect120 7,x7-cyclic 7,x8-tetra 6,x8-cyclic2 9,x9-trigsym 6,x9-triinr 7,x9-bisector 7,x9-pyramid 7,x9-tetra 8,x9-triopt 9",
  "math-1a:data": "x9-combine 7,x9-corr 7,x9-datafix 8,xa-cdata 6,xa-cquart 6",
  "math-1a:int": "x6-baseconv 2,x6-basecalc 4,x6-basemn 4,x6-basefrac 6,x6-basereverse 8,x7-diocount 8,x9-xyfactor 7,x9-modpow 7,x9-divcount 8,xa-bint 8,x5-squares 8,x5-unitfrac 9,x5-lastdigits 8,x9-gcdsum 9",
  "math-1a:prob": "x7-bayes 6,xa-ctable 5,x7-maxdist 8,x9-circperm 7,x9-dicemax 8,x9-alternate 8,x9-hcomb 8,xa-bprob 8,x5-bayes 7,x5-maxdice 8,x7-walk 10,x9-surj 9,x9-firstred 9,x9-gridprob 9,x9-norun 10",
  "math-1a:geo": "x9-menelaus 7,x9-powerpt 7,x9-centers 7",
  "math-2b:eq": "x6-partfrac 4,x6-amgmshift 6,x7-symroot 5,x6-amgm2 7,x6-amgmcond 7,x7-remsq 8,x9-omega 7,x9-xnrem 8,x9-taylor 7",
  "math-2b:geo": "x6-perpbis 3,x6-locusmid 6,x6-lpcircle 8,x9-reflect 7,x9-circchord 6,x9-circfamily 8,x9-slopemax 9,xa-bcircle 9",
  "math-2b:trig": "x6-shift 3,x6-synthrange 6,xa-cwheel 6,x6-synth2x 7,x7-sinpcos 8,x7-trigineq 7,x9-halfangle 6,x9-synthint 7,xa-btrig 9,x5-trigmin 8,x5-trigcount 9,x9-trigmaxpar 9",
  "math-2b:exp": "x8-logineq 6,x7-logquad 6,x8-expmin 8,x9-logineq 7,xa-bexplog 9,xa-clog 6,x5-expsol 9,x8-digits2 7,x9-expsub 8,x9-digits 7",
  "math-2b:calc": "x4-absint 7,x7-tanarea 8,x9-areaequal 8,x7-cubick 7,x9-cubicint 9,x9-tanmeet 8,xa-bcalc 8,xa-cgraph 6,x5-tangarea 8,x5-intmin 8,x7-funceq 8,x9-absmin 9,x9-twotan 8,xa-cmotion 7,x5-cubicmin 8,x5-tangcount 8,x5-maxrect 7,x9-tangent3 9",
  "math-2b:seq": "x4-recur2 8,x7-recfrac 8,x9-recnp 8,x9-sumkr 7,xa-bseq 7,xa-cseq 6,x5-telescope 7,x9-groupseq 9,x7-markov 9",
  "math-2b:stat": "x6-test 7,x6-samplesize 7,x9-binomev 6,x9-sampmean 6,x9-cisize 7,x9-testreject 8",
  "math-3c:vec": "x8-vecdiv 3,x8-vecangle 5,x7-vecinter 6,x8-veclineplane 8,x8-volratio 8,x9-vecmin 6,x9-vecnorm 6,xa-cvec 7,x5-vecarea 7,x7-spacefoot 8,x8-veccircum 9,x9-tetravol 8,xa-bvec 8",
  "math-3c:cplx": "x8-csquare 5,x8-cline 7,x8-cpowim 7,x4-cplxsum 7,x7-cplxinv 8,x8-capollo 8,x8-ceqtri 8,x9-cplxsquare 7,xa-bcplx 8,x8-cellipse 9,x7-rootprod 8",
  "math-3c:curve": "x6-polar2xy 2,x6-polareq 5,x6-polarconic 8,x9-ellipsetan 7,x9-hyperfocus 7,x5-ellipsemax 7,x9-focalchord 8",
  "math-3c:func": "x3-asym 3,x3-compose 3,x3-inverse 4,x8-mobinv 4,x8-fracineq 6,x8-sqrtline 7,x9-fracineq 7,x9-invsqrt 7,x9-selfinv 7,x8-mobinvol 8,x9-ffcount 10",
  "math-3c:lim": "x8-limgsum 4,x8-limrange 6,x8-limfloor 8,x8-limtrig 7,x9-limroot 7,x9-limsqrt0 7,x9-limtrig 7,xa-blim 8,x8-limsqrtrec 9,x8-lime2 7,x9-sumnr 10,x9-limpiece 8",
  "math-3c:diff": "x8-tannorm 5,x8-fracext 6,x7-lnmax 7,x8-inflect 7,x9-ratmax 7,x8-rootcount 8,x9-trigmax 9,x9-sqrttan 8",
  "math-3c:int": "x6-catenary 7,x6-arccubic 8,x9-intsub 7,x5-riemann2 8,x9-volrev2 9,xa-bvol 9,x9-sinrec 9",
};
const SRC = {};
[[MATH2_TYPES, makeProblem2], [MATH3_TYPES, makeProblem3], [MATH4_TYPES, makeProblem4], [MATH5_TYPES, makeProblem5], [MATH6_TYPES, makeProblem6], [MATH7_TYPES, makeProblem7]]
  .forEach(([ts, make]) => ts.forEach(t => { SRC[t.id] = { t, make }; }));
// 題名は「数式なしの文字」で使うので、$ と TeX の命令を外す。読みにくくなるものは、ここで決める
const TITLE = { "x8-expmin": "aˣ＋a⁻ˣ のおきかえと最小値", "x4-recur2": "漸化式 aₙ₊₁＝2aₙ＋n", "x4-cplxsum": "z＋1/z から zⁿ＋1/zⁿ" };
const plain = (s) => s.replace(/\$([^$]*)\$/g, (_, x) => x.replace(/\\d?frac\{(.*?)\}\{(.*?)\}/g, "$1/$2").replace(/\\vec ?/g, "").replace(/\\ge/g, "≧").replace(/\\sin/g, "sin").replace(/\\cos/g, "cos").replace(/\\theta/g, "θ").replace(/[\\{}]/g, "").replace(/\^2/g, "²").replace(/\s+/g, " "));

// コース → 型の一覧 [{ id, f, lv, d, title, x: 1 }]。lv はノビノートのレベル（1〜3）
export const HIBI = {};
Object.entries(MAP).forEach(([k, s]) => { const [key, f] = k.split(":");
  s.split(",").forEach(e => { const [id, d] = e.split(" "); if (SRC[id]) (HIBI[key] ??= []).push({ id, f, lv: d < 5 ? 1 : d < 7 ? 2 : 3, d: Number(d), title: TITLE[id] ?? plain(SRC[id].t.title), x: 1 }); }); });

// 1問作る。解答欄の改行（<br>）は、ノビノートの解答欄では「。」が改行になる
const cache = new Map();
// 式の書き方を整える：1x → x、0x の項は消す、+− → −、−− → +、おわりの +0 は消す（$ … $ の中だけ。数の計算の途中の 0 や 1 はそのまま）
const TERM = "(?:[a-zA-Z](?![a-zA-Z])(?:\\^(?:\\d|\\{[^{}]*\\}))?)";
const RULES = [[/\+\s*-/g, "-"], [/-\s*-/g, "+"],
  [new RegExp(`(?<=[\\w})])\\s*[-+]\\s*0${TERM}`, "g"), ""], [new RegExp(`(^|=)\\s*0${TERM}$`, "g"), "$10"],
  [/(^|[-+=<>(（\s])1(?=[a-zA-Z](?![a-zA-Z]))/g, "$1"], [/(?<=[a-zA-Z}\d])\s*\+\s*0(?=$|\s*=\s*0$)/g, (m, i, all) => (/[a-zA-Z]/.test(all.replace(/\\[a-zA-Z]+/g, "")) ? "" : m)],
  [/(?<=[^_]\{|\\(?:sin|cos|tan)\^2\s?)1(?=[a-zA-Z](?![a-zA-Z]))/g, ""]];
export const tidyTex = (x) => String(x).split("$").map((g, i) => (i % 2 ? RULES.reduce((t, [a, b]) => t.replace(a, b), g) : g)).join("$");
export function makeHibi(key, t, field, seed) {
  const ck = `${t.id}:${seed}`;
  if (!cache.has(ck)) { const p = SRC[t.id].make(t.id, seed); cache.set(ck, { ...p, q: tidyTex(p.q), point: tidyTex(p.point), steps: p.steps.map(tidyTex), course: key, f: t.f, lv: t.lv, field, title: t.title, form: p.form.replace(/<br>/g, "。"), opts: p.opts ?? {} }); }
  return cache.get(ck);
}
