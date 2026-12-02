// 毎晩20時（日本時間）に、今日の「毎日の学習」（英単語・英文法・英文解釈・英語長文・数学ⅠA・ⅡB・ⅢC・難関大）がまだ終わっていない生徒にだけ通知する。
// Firebase が無料の Spark プランで Cloud Functions を使えないため、GitHub Actions（.github/workflows/daily-reminder.yml）から動かす。
// 必要なもの：環境変数 FIREBASE_SERVICE_ACCOUNT に Firebase のサービスアカウントの鍵（JSON の中身そのまま）
// 試し実行：DRY_RUN=1 にすると、送らずに「誰に何を送るか」だけを表示する
import admin from "firebase-admin";

const key = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!key) { console.error("FIREBASE_SERVICE_ACCOUNT がありません（GitHub の Secrets に登録してください）"); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(key)) });
const db = admin.firestore();
const DRY = process.env.DRY_RUN === "1";
const APP_URL = "https://soichi999.github.io/nobinote/";

// targetRole の端末だけに送る。届かなくなった端末の登録は消す
async function notifyRole(sid, title, body, targetRole) {
  const snap = await db.collection("students").doc(sid).collection("tokens").get();
  const docs = snap.docs.filter(d => d.data().role === targetRole);
  if (!docs.length) return 0;
  if (DRY) { console.log(`[送らない試し] ${sid}: ${title}（${docs.length}台）`); return docs.length; }
  const res = await admin.messaging().sendEachForMulticast({
    tokens: docs.map(d => d.id),
    notification: { title, body },
    webpush: { fcmOptions: { link: APP_URL } },
  });
  await Promise.all(res.responses.map((r, i) => {
    const code = r.error?.code ?? "";
    return !r.success && /registration-token-not-registered|invalid-registration-token|invalid-argument/.test(code) ? docs[i].ref.delete().catch(() => {}) : null;
  }));
  return res.successCount;
}

// 毎日の学習の一覧（アプリの SERIES と同じ）。doc：記録の場所、hw：宿題の形式、def：はじめから解放（先生がしまうと locked）
const SERIES = [
  { key: "vocab", name: "英単語", doc: ["vocab", "state"], hw: "daily-vocab", def: true },
  { key: "en-hard", name: "難単語", doc: ["series", "en-hard"], hw: "daily-en-hard" },
  { key: "en-idiom", name: "英熟語", doc: ["series", "en-idiom"], hw: "daily-en-idiom" },
  { key: "en-grammar", name: "英文法", doc: ["series", "en-grammar"], hw: "daily-en-grammar" },
  { key: "en-interp", name: "英文解釈", doc: ["series", "en-interp"], hw: "daily-en-interp" },
  { key: "en-reading", name: "英語長文", doc: ["series", "en-reading"], hw: "daily-en-reading" },
  { key: "en-ultra", name: "超長文", doc: ["series", "en-ultra"], hw: "daily-en-ultra" },
  { key: "math-1a", name: "数学ⅠA", doc: ["math", "state"], hw: "daily-math", def: true },
  { key: "math-2b", name: "数学ⅡB", doc: ["math2b", "state"], hw: "daily-math-2b" },
  { key: "math-3c", name: "数学ⅢC", doc: ["math3c", "state"], hw: "daily-math-3c" },
  { key: "math-adv", name: "難関大数学", doc: ["mathadv", "state"], hw: "daily-math-adv" },
];

const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" }); // YYYY-MM-DD
const students = await db.collection("students").get();
let sent = 0;
for (const st of students.docs) {
  const info = st.data(), unlocked = info.unlocked ?? [], locked = info.locked ?? [];
  const [hw, ...states] = await Promise.all([
    st.ref.collection("homework").where("dueDate", ">=", today).get(),
    ...SERIES.map(s => st.ref.collection(s.doc[0]).doc(s.doc[1]).get()),
  ]);
  // 対象：今日が期間に入っている「毎日の○○」の宿題があるもの（強制的に解放）、
  // または解放されているもの（英単語・数学ⅠAは、しまわれておらず、使い始めている＝記録があるときだけ）
  const forced = (type) => hw.docs.some(d => { const h = d.data(); return h.type === type && (h.startDate ?? h.dueDate) <= today; });
  const left = SERIES.filter((s, i) => {
    const doc = states[i];
    const on = forced(s.hw) || (s.def ? !locked.includes(s.key) && doc.exists : unlocked.includes(s.key));
    return on && !doc.data()?.days?.[today]?.done;
  }).map(s => s.name);
  if (!left.length) continue;
  const list = left.length > 3 ? `${left.slice(0, 3).join("・")} ほか${left.length - 3}つ` : left.join("・");
  sent += await notifyRole(st.id, `今日の${list}がまだです`, "寝る前に終わらせよう。毎日続けるのがいちばんの近道です", "student");
}
console.log(`${today}：${students.size}人を確認、${sent}台に${DRY ? "送る予定（試し）" : "送信"}`);
process.exit(0);
