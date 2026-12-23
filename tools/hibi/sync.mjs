// 日々トレ（../juken_app）の問題を、ノビノートの moshi/ に取りこむ。
// 使い方： node tools/hibi/sync.mjs　（日々トレ側の問題を直したら、もう一度動かす）
// ・数学：app/lib/math2〜7.js と mc.js・tidy.js（式の書き方を整える）を moshi/hibi/ にそのままコピー（どれを使うか・難易度は moshi/hibi_math.js）
// ・英語：難単語・英文解釈・文法・長文から、ノビノートにないものを選んで moshi/hibi_en.js を作る（難易度は下の表）
import fs from "fs"; import path from "path"; import { fileURLToPath, pathToFileURL } from "url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), SRC = path.resolve(ROOT, "../juken_app/app/lib"), OUT = path.join(ROOT, "moshi");
const load = (f) => import(pathToFileURL(path.join(SRC, f)));
const die = (m) => { console.error("やめました：" + m); process.exit(1); };

for (const f of ["mc", "tidy", "math2", "math3", "math4", "math5", "math6", "math7"]) {
  // math6 の x9-commonroot は、ポイントの文が "…${m}…" のままで数が入らないので、ここで直す（元が直れば何もしない）
  const t = fs.readFileSync(path.join(SRC, f + ".js"), "utf8").replace(/point: "([^"\n]*\$\{m\}[^"\n]*)"/g, "point: `$1`");
  fs.writeFileSync(path.join(OUT, "hibi", f + ".js"), "// 日々トレ（juken_app/app/lib）からコピー。直すときは元を直して tools/hibi/sync.mjs を動かす\n" + t);
}

const { HARD } = await load("vocab_hard.js"), { READING } = await load("english.js"), { ENG_MC } = await load("add_eng.js"), { EN_HARD } = await import(pathToFileURL(path.join(OUT, "en_series.js")));
const list = (s) => s.trim().split(/[\s,]+/);

/* 難単語：ノビノートの「難単語」と重ならない語だけ。書いていない語は 7 */
const WD = {
  5: "merit stereotype illusion innovation dilemma",
  6: "attribute imply justify endure exaggerate extract utilize deceive prejudice perspective diversity drought epidemic ethics heritage inequality inflation insight migration pedestrian refugee dialect dispute extinction hazard milestone peer contemporary controversial fertile pessimistic scarce vivid anonymous deliberate consequently reluctantly simultaneously virtually considerably ultimately diverse diligent paradox bias deforestation irony nostalgia comprehend",
  8: "legitimate deduce embark consolidate amend commemorate confiscate deplete deter deviate discern dissuade linger necessitate obstruct outweigh resent subside uphold dwindle premise subsidy threshold equilibrium longevity malnutrition mortality sanitation skepticism sovereignty tribute verdict aptitude bureaucracy coalition cognition conformity discourse expenditure livelihood paradigm proficiency rationale setback testimony upbringing compelling empirical ingenious redundant lethal predominantly invariably unanimously abruptly allegedly",
  9: "ascertain augment coerce debunk fabricate perpetuate plummet preclude procrastinate rectify retaliate revere revoke stifle instill anomaly turmoil affluence apathy inadvertently sporadically",
  10: "ostensibly",
};
const wd = {}; Object.entries(WD).forEach(([d, s]) => list(s).forEach(w => { if (wd[w]) die("難単語の難易度が2つある " + w); wd[w] = Number(d); }));
const have = new Set(EN_HARD.map(x => x.tag)), words = HARD.filter(h => !have.has(h.w)).map(({ lv, ...h }) => ({ ...h, d9: wd[h.w] ?? 7 }));
Object.keys(wd).forEach(w => { if (!words.some(h => h.w === w)) die("難単語にない語 " + w); });

/* 英文解釈（文全体の意味を選ぶ）：番号＝日々トレの READING の並び。ノビノートにほぼ同じ文があるものは入れない */
const IP = "8:6 10:8 12:7 13:7 14:5 15:8 16:8 17:8 18:6 19:8 20:7 21:8 23:6 26:7 28:5 29:7 35:6 46:6 47:6 50:5 53:7 54:7 59:5 60:7 61:4 65:5 67:6 71:6 72:7 73:5 74:8 75:6 76:8 77:7 78:6 79:7 80:8 81:9 82:7 84:6 85:7 86:9 87:7 88:8 89:6 90:8 91:10 92:7";
const TAG = { rel: "関係詞", it: "it の構文", svoc: "SVOC", part: "分詞構文", cmp: "比較構文", subj: "仮定法", inv: "倒置", noun: "名詞・冠詞", speech: "話法", indq: "間接疑問", neg: "否定の構文", pron: "代名詞", talk: "会話文", trans: "語法",
  "adv:e-tense": "時制", "adv:e-modal": "助動詞", "adv:e-passive": "受動態", "adv:e-inf": "不定詞", "adv:e-part": "分詞構文", "adv:e-rel": "関係詞", "adv:e-comp": "比較", "adv:e-subj": "仮定法", "adv:e-conj": "接続詞",
  "adv:e-wd-verb": "語彙（動詞）", "adv:e-wd-noun": "語彙（名詞）", "adv:e-wd-adj": "語彙（形容詞）", "adv:e-wd-phrase": "語彙（熟語）" };
const lv = (d) => (d < 5 ? 1 : d < 7 ? 2 : 3);
const interp = list(IP).map(e => { const [i, d] = e.split(":").map(Number), r = READING[i]; if (!r || r.w.length !== 3) die("英文解釈 " + i);
  return { id: `hr${i}`, lv: lv(d), d, x: 1, tag: TAG[r.tag], en: `<u>${r.en}</u>`, c: [r.ja, ...r.w], exp: r.pt, ja: r.ja }; });

/* 文法・語彙（空所補充）：番号＝日々トレの ENG_MC の並び */
const GR = "14:6 15:5 16:4 17:6 19:7 20:7 21:7 23:6 24:6 25:7 28:7 29:7 32:6 33:9 34:6 36:7 37:8 39:7 40:9 42:8 43:7 45:8 47:4 48:8 49:7 51:7 53:7 55:6 56:5 57:5 58:5 61:7 62:6 63:8 64:8 65:5 66:7 68:4 69:5 70:4 71:6 72:8";
const grammar = list(GR).map(e => { const [i, d] = e.split(":").map(Number), m = ENG_MC[i]; if (!m || m.c.length !== 4 || !/\(\s*\)/.test(m.stem)) die("文法 " + i);
  return { id: `hg${i}`, lv: lv(d), d, x: 1, tag: i === 28 || i === 29 ? "動名詞" : TAG[m.tag], q: m.stem, c: m.c, exp: m.why, ja: "" }; });

/* 長文：最初の設問の番号 → [難易度, 題名, 種類]。設問が3つ以上あるものだけ */
const RD = {
  8: [5, "A Library That Lends Tools", "説明文"], 11: [5, "Yui and Her Brother", "物語"], 74: [8, "Sleep and Memory", "説明文"], 78: [8, "A Four-Day Workweek", "説明文"], 82: [8, "The Art of Kintsugi", "評論"], 86: [7, "The Watch Repair Shop", "物語"],
  90: [8, "Writing Notes by Hand", "評論"], 94: [8, "Trees in the City", "説明文"], 98: [8, "How the Potato Came to Europe", "説明文"], 102: [9, "Machine Translation and Language Learning", "評論"], 106: [8, "Clever Crows", "説明文"], 110: [7, "Mika's Speech", "物語"],
  114: [9, "The Middle-Sized Popcorn", "評論"], 118: [10, "Disappearing Languages", "評論"], 122: [5, "Summer Workshops", "共通テスト形式"], 126: [5, "Library Renovation", "共通テスト形式"], 129: [6, "Welcome to Wellington", "共通テスト形式"], 132: [6, "How Do Students Get to School?", "共通テスト形式"],
  135: [6, "My Weekend on Kirara Island", "共通テスト形式"], 139: [7, "Where Does Our Plastic Go?", "共通テスト形式"], 143: [7, "City Cycle Share", "共通テスト形式"], 146: [7, "Should School Start at 9:30?", "共通テスト形式"],
};
const reading = Object.entries(RD).map(([i, [d, title, genre]]) => { const p = ENG_MC[i]?.passage, qs = ENG_MC.filter(m => m.passage && m.passage === p); if (!p || qs.length < 3) die("長文 " + i);
  if (ENG_MC.findIndex(m => m.passage === p) !== Number(i)) die("長文の最初の番号 " + i);
  return { id: `hl${i}`, lv: lv(d), d, x: 1, title, genre, p, ja: "", qs: qs.map(m => ({ q: m.stem ?? m.q, c: m.c, exp: m.why, en: !!m.en })) }; });

for (const x of [...interp, ...grammar]) if (new Set(x.c).size !== 4) die("選択肢が重なる " + x.id);
fs.writeFileSync(path.join(OUT, "hibi_en.js"), `// 日々トレの英語の問題（tools/hibi/sync.mjs で作る。ここは直さない）。毎週テスト・月一模試で使う。d・d9＝難易度1〜10\n`
  + `export const HIBI_WORDS = ${JSON.stringify(words)};\nexport const HIBI_INTERP = ${JSON.stringify(interp)};\nexport const HIBI_GRAMMAR = ${JSON.stringify(grammar)};\nexport const HIBI_READING = ${JSON.stringify(reading)};\n`);
const count = (a, k = "d") => [...Array(10)].map((_, i) => a.filter(x => x[k] === i + 1).length).join(",");
console.log(`単語 ${words.length}（${count(words, "d9")}）\n解釈 ${interp.length}（${count(interp)}）\n文法 ${grammar.length}（${count(grammar)}）\n長文 ${reading.length}（${count(reading)}）`);
