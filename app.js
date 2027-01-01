import { firebaseConfig, vapidKey } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getMessaging, getToken, onMessage, isSupported
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js";
import {
  getFirestore, collection, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc,
  query, orderBy, onSnapshot, serverTimestamp, arrayUnion, arrayRemove, getDocs, writeBatch
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getDatabase, ref as rRef, onValue as rOnValue, set as rSet, serverTimestamp as rNow } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { SUBJECTS, SUBJECT_GROUPS, subjectLabel, subjectColor, subjectOptionsHTML, subjectPickerHTML } from "./subjects.js";
import { MOCKS } from "./moshi/catalog.js";
import { VOCAB as VOCAB_BASE } from "./moshi/vocab.js";
import { SYN as SYN_BASE } from "./moshi/vocab_syn.js";
import { MORE, EX as EX_BASE } from "./moshi/vocab_more.js";
import { DIFF } from "./moshi/difficulty.js";
import { heroHTML } from "./climb.js";
import { MATH_TYPES, MATH_BY_ID, MATH_FIELDS, MATH_LEVELS, MARK_OPTS, CIRC, makeProblem } from "./moshi/math_daily.js";
import { COURSE as MATH_2B } from "./moshi/math_2b.js";
import { COURSE as MATH_3C } from "./moshi/math_3c.js";
import { COURSE as MATH_ADV } from "./moshi/math_adv.js";
// 英単語：レベル2＝vocab.js（英検2級の中心）、レベル1・3＝vocab_more.js（MORE）。ひとつの並びにまとめて使う
// EX：英検の空所補充用（例文中の形 form と、まちがいの選択肢 d）
const VOCAB = [...VOCAB_BASE, ...MORE.map(o => [o.w, o.pos, o.ja, o.ex, o.exj, o.grp, o.tip])];
const SYN = { ...SYN_BASE, ...Object.fromEntries(MORE.map(o => [`${o.w}:${o.pos}`, [o.syn, o.synj]])) };
const EX = { ...EX_BASE, ...Object.fromEntries(MORE.map(o => [`${o.w}:${o.pos}`, { form: o.form, d: o.d }])) };
const LEVEL_OF = Object.fromEntries([...VOCAB_BASE.map(v => [`${v[0]}:${v[1]}`, 2]), ...MORE.map(o => [`${o.w}:${o.pos}`, o.lv])]);

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
// ノビボードと同じ Realtime Database（徹底基礎の「やった」チェックを共有する）
const rdb = getDatabase(app, "https://nobinote-58d0c-default-rtdb.asia-southeast1.firebasedatabase.app");

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] ?? c));
const fmtDate = (s) => { if (!s) return ""; const [y, m, d] = s.split("-"); return `${y}/${m}/${d}`; };
// 端末の日付で「今日」を決める（toISOString は世界標準時なので、日本の朝9時前に前日になってしまう）
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const show = (v) => ["gate-view", "pass-view", "app-view"].forEach(id => { $(id).hidden = id !== v; });
// フォームに変更が入るまで保存/追加ボタンをグレーのままにし、変更が入ったら青くする
function wireDirtySave(formId, btnId) {
  const form = $(formId), btn = $(btnId);
  const markDirty = () => btn.classList.add("dirty");
  form.addEventListener("input", markDirty);
  form.addEventListener("change", markDirty);
  form.addEventListener("submit", () => setTimeout(() => btn.classList.remove("dirty"), 0));
}
const subjectChip = (id) => {
  if (!id) return "";
  const c = subjectColor(id);
  return `<span class="badge subj" style="color:${c.fg};background:${c.bg};border-color:${c.border}">
    ${esc(subjectLabel(id))}</span>`;
};

const TUTOR_KEY = "tnote.tutorPass";
const FAMILY_KEY = "tnote.familyPass";
const LAST_STUDENT_KEY = "tnote.lastStudentSid";
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};

let role = null;
let students = [];
let currentSid = null;
let tutorPass = "0000";
let pendingRole = null;
let unsubs = [];
// 記録（英単語・数学・英語シリーズ）がデータベースから届いたか。届く前は保存も「はじめる」もしない（空の記録で上書きしないため）
const loadedDocs = new Set();
const waitLoaded = (key) => { if (loadedDocs.has(key)) return true; alert("記録を読み込んでいます。少し待ってから、もう一度押してください。"); return false; };
const off = () => { unsubs.forEach(u => u()); unsubs = []; };

// 教科セレクトの初期化
["h-subject", "l-subject", "t-subject"].forEach(id => {
  $(id).innerHTML = subjectOptionsHTML();
});
$("h-subject").insertAdjacentHTML("afterbegin", `<option value="">なし</option>`);
$("p-good").innerHTML = subjectPickerHTML();
$("p-weak").innerHTML = subjectPickerHTML();
// 毎日の宿題は1週間（期限の6日前から期限まで）を初期値にする
function hwSetWeek() {
  const due = $("h-due").value;
  if (due) $("h-start").value = addDays(due, -6);
  else { $("h-start").value = today(); $("h-due").value = addDays(today(), 6); }
}
$("h-type").addEventListener("change", () => {
  const ty = $("h-type").value, isCount = ty === "count", daily = DAILY_HW[ty];
  $("h-count-range").hidden = !isCount;
  $("h-count-numbers").hidden = !isCount;
  $("h-daily-range").hidden = !daily;
  $("h-start-wrap").hidden = !daily;
  $("h-pdf-wrap").hidden = !!daily;
  $("h-tt").hidden = !isTT(ty);
  $("h-mk").hidden = ty !== "mock";
  if (ty === "mock") $("h-pdf-wrap").hidden = true;
  // 前の形式で自動で入ったタイトルは、形式を変えたら消す
  const at = $("h-title").value.trim();
  if (!editingHwId && (Object.values(TT_BOOK).some(b => at.startsWith(b.name)) || MOCKS_ALL.some(m => m.title === at))) $("h-title").value = "";
  if (isTT(ty)) {
    // 英検は教材が1つなので、教材の欄は出さない
    const ek = ty === "eiken", src = $("h-tt-src");
    if (ek !== (src.value === "e2")) { src.value = ek ? "e2" : "1a"; ttSel.clear(); }
    $("h-tt-src-wrap").hidden = ek; $("h-tt-unit-name").textContent = ek ? "長文" : "単元";
    $("h-subject").value = TT_BOOK[src.value].subject; ttFillForm(true);
  } else ttSel.clear();
  if (ty === "mock") hwMockInfo();
  if (daily) {
    if (!$("h-start").value) hwSetWeek();
    $("h-subject").value = daily.subject;
    $("h-quota-unit").textContent = daily.unit;
    if (!editingHwId) $("h-quota").value = daily.quota;
    $("h-quota").max = hwQuotaMax(ty);
    const tt = $("h-title").value.trim();
    if (!tt || Object.values(DAILY_HW).some(x => tt === x.title || tt.startsWith(x.title + "（"))) $("h-title").value = daily.title;
  }
});
$("h-due").addEventListener("change", () => { if (DAILY_HW[$("h-type").value] && !editingHwId) hwSetWeek(); });
$("h-unit-select").addEventListener("change", () => {
  $("h-unit-custom-wrap").hidden = $("h-unit-select").value !== "custom";
});

// 毎日の数の上限：数学は1日30問まで（それ以上は作らないので、宿題も30まで）
const hwQuotaMax = (type) => (DAILY_HW[type]?.subject === "math" ? 30 : 100);

// 宿題で出す模試（共通テスト型・実力テスト）：選んだテストの範囲・時間・点数を出し、タイトルと教科を入れる
function hwMockInfo() {
  const m = mockDef($("h-mk-test").value), tt = $("h-title").value.trim();
  $("h-mk-info").textContent = `${m.scope}／${m.minutes}分／${m.total}点`;
  $("h-subject").value = m.subject === "english" ? "english" : "math";
  if (!tt || MOCKS_ALL.some(x => x.title === tt)) $("h-title").value = m.title;
}
$("h-mk-test").addEventListener("change", hwMockInfo);
// 編集中は、模試の宿題とほかの形式を行き来できない（受験の記録とつながっているため）
function hwLockMock(r) {
  const on = r?.type === "mock";
  $("h-type").disabled = on; $("h-mk-test").disabled = on;
  $("h-type").querySelector('option[value="mock"]').disabled = !!r && !on;
}

/* ---------- 起動 ---------- */
let bootResolve, cfgLoaded = false, studentsLoaded = false;
const bootReady = new Promise(r => { bootResolve = r; });
const bootCheck = () => { if (cfgLoaded && studentsLoaded) bootResolve(); };
(async function boot() {
  await signInAnonymously(auth);
  const cfgRef = doc(db, "config", "tutor");
  const cfg = await getDoc(cfgRef);
  if (!cfg.exists()) await setDoc(cfgRef, { passcode: "0000" });
  onSnapshot(cfgRef, s => { tutorPass = s.data()?.passcode ?? "0000"; cfgLoaded = true; bootCheck(); });
  onSnapshot(query(collection(db, "students"), orderBy("name")), s => {
    students = s.docs.map(d => ({ id: d.id, ...d.data() }));
    studentsLoaded = true; bootCheck();
    if (role) { refreshStudentUI(); renderSeriesCards(); }
    renderStudentAdmin();
  });
})();

/* ---------- 入口 ---------- */
$("go-family").addEventListener("click", () => enter("family"));
// 更新で読み込み直したときは、直前の入口から自動で入り直す（保存したパスコードが合うときだけ）
const RESUME_KEY = "tnote.resumeRole";
{
  let r = null;
  try { r = sessionStorage.getItem(RESUME_KEY); sessionStorage.removeItem(RESUME_KEY); } catch {}
  if (r === "tutor" || r === "family") enter(r);
}
$("go-tutor").addEventListener("click", () => enter("tutor"));

async function enter(r) {
  // 読み込みが終わる前は判定しない（変える前の「0000」で入れたり、正しいコードが通らなかったりしないように）
  const btn = $(r === "tutor" ? "go-tutor" : "go-family"), label = btn.textContent;
  if (!cfgLoaded || !studentsLoaded) { btn.disabled = true; btn.textContent = "読み込み中…"; await bootReady; btn.disabled = false; btn.textContent = label; }
  const saved = store.get(r === "tutor" ? TUTOR_KEY : FAMILY_KEY);
  if (saved && verify(r, saved)) return start(r, saved);
  pendingRole = r;
  $("pass-title").textContent = r === "tutor" ? "先生" : "学生・保護者";
  $("pass-lead").textContent = "パスコードを入力してください";
  $("pass-input").value = ""; $("pass-error").textContent = "";
  show("pass-view");
  $("pass-input").focus();
}
function verify(r, code) {
  if (r === "tutor") return code === tutorPass;
  return students.some(s => s.studentPasscode === code || s.parentPasscode === code);
}
const ROLE_LABEL = { tutor: "先生", student: "生徒", parent: "保護者" };
function start(r, code) {
  if (r === "tutor") {
    role = "tutor";
    const lastSid = store.get(LAST_STUDENT_KEY);
    currentSid = (lastSid && students.some(s => s.id === lastSid)) ? lastSid : (students[0]?.id ?? null);
  } else {
    const s = students.find(x => x.studentPasscode === code);
    if (s) { role = "student"; currentSid = s.id; }
    else { role = "parent"; currentSid = students.find(x => x.parentPasscode === code)?.id ?? null; }
  }
  store.set(r === "tutor" ? TUTOR_KEY : FAMILY_KEY, code);
  $("whoami").textContent = ROLE_LABEL[role];
  $("account-who").textContent = `${ROLE_LABEL[role]}としてログインしています。`;
  document.querySelectorAll(".tutor-only").forEach(el => { el.hidden = role !== "tutor"; });
  document.querySelectorAll(".student-hide").forEach(el => { el.hidden = role === "student"; });
  document.querySelectorAll(".parent-hide").forEach(el => { el.hidden = role === "parent"; });
  document.querySelectorAll(".student-only-form").forEach(el => { el.hidden = role !== "student"; });
  $("board-open").hidden = role === "parent";
  show("app-view"); $("topbar").hidden = false;
  refreshStudentUI();
  renderStudentAdmin();
  watchAll();
  updateNotifBar();
  registerPushToken().catch(() => {});
  scrollTodayIntoView("calendar");
  if (role === "student") document.querySelector('.tabs [data-tab="homework"]').click();
}
$("pass-ok").addEventListener("click", async () => {
  await bootReady;
  const code = $("pass-input").value.trim();
  if (verify(pendingRole, code)) return start(pendingRole, code);
  $("pass-error").textContent = "パスコードが違います。";
  $("pass-input").select();
});
$("pass-input").addEventListener("keydown", e => { if (e.key === "Enter") $("pass-ok").click(); });
$("pass-back").addEventListener("click", () => { pendingRole = null; show("gate-view"); });
$("logout").addEventListener("click", () => {
  off(); store.del(TUTOR_KEY); store.del(FAMILY_KEY);
  role = null; currentSid = null;
  $("topbar").hidden = true; show("gate-view");
});

/* ---------- 生徒の切り替え ---------- */
function refreshStudentUI() {
  const sel = $("student-select");
  const list = role === "tutor" ? students : students.filter(s => s.id === currentSid);
  sel.innerHTML = list.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("");
  sel.value = currentSid ?? "";
  $("student-picker").hidden = !(role === "tutor" && list.length > 1);
  if (!currentSid && list.length) {
    const lastSid = role === "tutor" ? store.get(LAST_STUDENT_KEY) : null;
    currentSid = (lastSid && list.some(s => s.id === lastSid)) ? lastSid : list[0].id;
    sel.value = currentSid; watchAll();
  }
  if (!list.length) $("calendar-feed").innerHTML = `<div class="empty">まず「設定」タブで生徒を追加してください。</div>`;
  if (role === "tutor" && currentSid) store.set(LAST_STUDENT_KEY, currentSid);
}
$("student-select").addEventListener("change", e => {
  currentSid = e.target.value;
  if (role === "tutor") store.set(LAST_STUDENT_KEY, currentSid);
  watchAll();
});

/* ---------- 毎日の学習：横に並べたカード（今日のこり何個・いま何枚目か） ---------- */
const dailyCards = () => [...document.querySelectorAll("#daily-rail .vocab-card")].filter(c => !c.hidden && c.offsetParent !== null);
const DAILY_CARD_KEY = { "vocab-card": "vocab", "math-card": "math-1a", "math-2b-card": "math-2b", "math-3c-card": "math-3c", "math-adv-card": "math-adv" };
function updateDailyRail() {
  const rail = $("daily-rail");
  if (!rail) return;
  const cards = [...rail.querySelectorAll(".vocab-card")].filter(c => !c.hidden && !c.hasAttribute("data-locked"));
  cards.forEach(c => {
    c.classList.toggle("is-done", !!c.querySelector(".vc-gauge.done"));
    // 宿題「毎日の○○」の期間中は、見出しの下に「宿題 2/7日」と出す（宿題一覧には同じ宿題を小さく出す）
    const key = DAILY_CARD_KEY[c.id] ?? c.dataset.sr, head = c.querySelector(".vc-head");
    const r = key && homework.find(h => DAILY_HW[h.type]?.series === key && hwDays(h).includes(today()));
    const txt = r ? `宿題 ${hwDailyDone(r).length}/${hwDays(r).length}日・${fmtMD(r.dueDate)}まで` : "";
    let tag = c.querySelector(".vc-hw");
    if (!txt) { tag?.remove(); return; }
    if (!tag && head) { tag = document.createElement("p"); tag.className = "vc-hw"; head.after(tag); }
    if (tag && tag.textContent !== txt) tag.textContent = txt;
  });
  cards.forEach(c => c.classList.toggle("is-hw", !!c.querySelector(".vc-hw")));
  renderDailyRows(cards);
  rail.classList.toggle("single", cards.length <= 1);
  updateDailyDots();
}
// 毎日の学習の一覧：名前・進み具合・はじめるボタン。宿題に出ているものは「今日やること」にあるので出さない（先生には全部出す）
function renderDailyRows(cards) {
  const box = $("daily-index"), list = cards.filter(c => role === "tutor" || !c.classList.contains("is-hw"));
  $("daily-label").textContent = role !== "tutor" && list.length < cards.length ? "毎日の学習（宿題のほかに）" : "毎日の学習";
  box.innerHTML = list.map(c => {
    const name = (c.querySelector(".vc-kicker")?.textContent ?? "").replace(/^今日の/, ""), done = c.classList.contains("is-done");
    const prog = c.querySelector(".vc-gauge span")?.textContent ?? "", lv = c.querySelector(".mc-lv.on b")?.textContent ?? "", b = c.querySelector(".vc-btn");
    const label = role === "tutor" ? "お試し" : done ? "見直す" : b?.textContent.trim();
    const key = DAILY_CARD_KEY[c.id] ?? c.dataset.sr;
    return `<div class="todo-row${done ? " ok" : ""}"><div class="todo-line"><span class="todo-mark${done ? " ok" : ""}" aria-hidden="true">${done ? ICON_CHECK : ""}</span>
      <span class="todo-main"><span class="todo-t">${esc(name)}</span><span class="todo-s">${esc([lv, done ? "今日は完了" : prog].filter(Boolean).join("・"))}</span></span>
      ${b ? `<span class="todo-side"><button type="button" class="small outline" data-daily-go="${esc(key)}">${esc(label)}</button></span>` : ""}</div></div>`;
  }).join("");
  $("daily-more").hidden = !cards.length;
}
$("daily-index").addEventListener("click", (e) => {
  const b = e.target.closest("[data-daily-go]"); if (!b) return;
  const key = b.dataset.dailyGo, id = Object.keys(DAILY_CARD_KEY).find(k => DAILY_CARD_KEY[k] === key);
  (id ? $(id) : document.querySelector(`[data-sr="${CSS.escape(key)}"]`))?.querySelector(".vc-btn")?.click();
});
$("daily-more").addEventListener("toggle", () => requestAnimationFrame(updateDailyDots));
function updateDailyDots() {
  const rail = $("daily-rail"), dots = $("daily-dots");
  if (!rail || !dots) return;
  const cards = dailyCards().sort((a, b) => a.offsetLeft - b.offsetLeft);
  if (cards.length <= 1 || rail.scrollWidth <= rail.clientWidth + 4) { dots.innerHTML = ""; return; }
  const mid = rail.scrollLeft + rail.clientWidth / 2;
  let cur = 0; cards.forEach((c, i) => { if (Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(cards[cur].offsetLeft + cards[cur].offsetWidth / 2 - mid)) cur = i; });
  dots.innerHTML = `<button type="button" class="dd-arrow" data-rail-step="-1" aria-label="前のカード" ${cur === 0 ? "disabled" : ""}>‹</button>`
    + `<span class="dd-count">${cur + 1} / ${cards.length}</span>`
    + `<button type="button" class="dd-arrow" data-rail-step="1" aria-label="次のカード" ${cur === cards.length - 1 ? "disabled" : ""}>›</button>`;
  dots.dataset.cur = cur;
}
if ($("daily-rail")) {
  let railTimer = 0;
  new MutationObserver(() => { clearTimeout(railTimer); railTimer = setTimeout(updateDailyRail, 30); })
    .observe($("daily-rail"), { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  let dotTimer = 0;
  $("daily-rail").addEventListener("scroll", () => { clearTimeout(dotTimer); dotTimer = setTimeout(updateDailyDots, 60); }, { passive: true });
  // 点や矢印を押すと、そのカードへ送る（パソコンのマウスでも動かせるように）
  const railGo = (e) => {
    const b = e.target.closest("[data-rail-go],[data-rail-step]");
    if (!b) return;
    const rail = $("daily-rail"), cards = dailyCards().sort((a, c) => a.offsetLeft - c.offsetLeft);
    const i = b.dataset.railGo != null ? Number(b.dataset.railGo) : Number($("daily-dots").dataset.cur ?? 0) + Number(b.dataset.railStep);
    const c = cards[Math.max(0, Math.min(cards.length - 1, i))];
    if (c) rail.scrollTo({ left: c.offsetLeft - parseFloat(getComputedStyle(rail).paddingLeft || 0), behavior: "smooth" });
  };
  $("daily-dots").addEventListener("click", railGo);
  window.addEventListener("resize", () => requestAnimationFrame(updateDailyDots));
}

/* ---------- タブ ---------- */
function scrollTodayIntoView(calendarId) {
  requestAnimationFrame(() => {
    $(calendarId).querySelector(".cal-cell.today")?.scrollIntoView({ block: "center", behavior: "smooth" });
  });
}
document.querySelectorAll(".tabs button").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".tab").forEach(s => { s.hidden = s.id !== "tab-" + btn.dataset.tab; });
    document.body.dataset.tab = btn.dataset.tab;
    btn.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (btn.dataset.tab === "calendar") scrollTodayIntoView("calendar");
    if (btn.dataset.tab === "homework") setTimeout(updateDailyRail, 0);
    if (btn.dataset.tab === "messages") { markMessagesRead(messages); }
    updateMsgBadge();
  });
});

/* ---------- 購読 ---------- */
let lessons = [], homework = [], tests = [], schedule = [], examMeta = {}, tuition = [], plans = [], mocks = [], weekly = [];
const examSlug = (date, name) => encodeURIComponent(`${date}__${name}`).slice(0, 400);
const sub = (name, order, dir, apply) => {
  const q = query(collection(db, "students", currentSid, name), orderBy(order, dir));
  unsubs.push(onSnapshot(q, s => apply(s.docs.map(d => ({ id: d.id, ...d.data() })))));
};
function watchAll() {
  off();
  // 生徒切り替え時に前の生徒のデータが一瞬でも表示され続けないよう、即座に状態をリセットしてから再描画する
  lessons = []; homework = []; tests = []; schedule = []; examMeta = {}; tuition = []; plans = []; mocks = []; weekly = [];
  loadedDocs.clear(); mathViewLv = null;
  vocab = { words: {}, days: {}, today: null }; renderVocabCard();
  math = { items: {}, days: {}, today: null }; renderMathCard();
  resetExtMath();
  Object.keys(sr).forEach(k => delete sr[k]); renderSeriesCards();
  Object.keys(photoCache).forEach(k => delete photoCache[k]);
  tuitionDates = []; renderTuitionChips();
  renderHomework(); renderCalendarFeed(); renderCalendars(); renderTests(); renderMocks();
  renderTuition(); $("msg-list").innerHTML = "";
  if (!currentSid) return;
  watchBoardHw(currentSid);
  sub("lessons", "date", "desc", rows => { lessons = rows; renderCalendarFeed(); renderCalendars(); });
  sub("homework", "dueDate", "asc", rows => {
    homework = rows; syncBoardHw(null); renderHomework(); renderCalendarFeed(); renderCalendars(); renderVocabCard(); renderMathCard(); renderSeriesCards();
    // 日の詳細を開いたまま宿題にチェックしたときも、表示を新しくする（開いていた「くわしく」はそのまま）
    if (!$("day-modal").hidden && dayModalIso) {
      // 開いていた欄は、並び順で覚えて開き直す（見出しの数字が変わっても）
      const open = [...$("day-modal-body").querySelectorAll("details")].map(d => d.open);
      openDayModal(dayModalIso);
      $("day-modal-body").querySelectorAll("details").forEach((d, i) => { if (open[i]) d.open = true; });
    }
  });
  sub("tests", "date", "asc", rows => { tests = rows; renderTests(); });
  srWatch();
  sub("weekly", "week", "desc", rows => { weekly = rows; loadedDocs.add("weekly"); renderWeekly(); renderTodayCard(); renderCalendars(); wtGradeOver(); });
  sub("messages", "createdAt", "asc", renderMessages);
  unsubs.push(onSnapshot(doc(db, "students", currentSid, "vocab", "state"), snap => {
    const d = snap.exists() ? snap.data() : {};
    const data = { words: d.words ?? {}, days: d.days ?? {}, today: d.today ?? null, level: d.level ?? null };
    loadedDocs.add("vocab");
    if (vocabTrial) { vocabReal = data; return; }
    // 自分が答えている最中は、画面の内容を上書きしない
    if (role === "student" && !$("vocab-view").hidden) return;
    vocab = data;
    renderVocabCard();
    renderTodayCard();
    renderCalendars();
    renderWeakCard();
    if (homework.some(r => r.type === "daily-vocab")) { renderHomework(); renderCalendarFeed(); }
  }));
  unsubs.push(onSnapshot(doc(db, "students", currentSid, "math", "state"), snap => {
    const d = snap.exists() ? snap.data() : {};
    const data = { items: d.items ?? {}, days: d.days ?? {}, today: d.today ?? null, level: d.level ?? 1 };
    loadedDocs.add("math-1a");
    // ⅠAを開いているときだけ止める（ⅡBなどを解いている間に届いたⅠAの記録は、そのままⅠAに入れる）
    const open1a = !$("math-view").hidden && mqKey === "math-1a";
    if (mathTrial && open1a) { mathReal = data; return; }
    // 自分が解いている最中は、画面の内容を上書きしない
    if (role === "student" && open1a) return;
    math = data;
    renderMathCard();
    renderTodayCard();
    renderCalendars();
    renderWeakCard();
    if (homework.some(r => r.type === "daily-math")) { renderHomework(); renderCalendarFeed(); }
  }));
  watchExtMath();
  sub("mocks", "dueDate", "desc", rows => { mocks = rows; renderMocks(); if (homework.some(h => h.type === "mock")) renderHomework(); renderCalendars(); renderCalendarFeed(); renderTests(); });
  sub("schedule", "date", "asc", rows => { schedule = rows; renderHomework(); renderCalendarFeed(); renderCalendars(); });
  sub("plans", "date", "asc", rows => { plans = rows; renderCalendarFeed(); renderCalendars(); });
  sub("tuition", "createdAt", "desc", rows => { tuition = rows; renderTuition(); });
  unsubs.push(onSnapshot(collection(db, "students", currentSid, "examMeta"), s => {
    examMeta = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
    renderTests();
  }));
  loadProfile();
}

/* ---------- 宿題（単位ごとにチェック / 完了・未完了 / 毎日の英単語・数学） ---------- */
// 毎日の英単語・数学ⅠA を宿題として出す：開始日〜期限の毎日、その日の分をやり切ったら1日分（記録は vocab.days / math.days から自動）
const DAILY_HW = {
  "daily-vocab": { series: "vocab", subject: "english", title: "毎日の英単語", name: "今日の英単語", unit: "語", quota: 20, days: () => vocab.days, open: () => openVocab() },
  "daily-math": { series: "math-1a", subject: "math", title: "毎日の数学ⅠA", name: "今日の数学ⅠA", unit: "問", quota: 5, days: () => math.days, open: () => openMath() },
  "daily-en-grammar": { series: "en-grammar", subject: "english", title: "毎日の英文法", name: "今日の英文法", unit: "問", quota: 10, days: () => srState("en-grammar").days, open: () => srOpenView("en-grammar") },
  "daily-en-interp": { series: "en-interp", subject: "english", title: "毎日の英文解釈", name: "今日の英文解釈", unit: "問", quota: 5, days: () => srState("en-interp").days, open: () => srOpenView("en-interp") },
  "daily-en-reading": { series: "en-reading", subject: "english", title: "毎日の英語長文", name: "今日の英語長文", unit: "題", quota: 1, days: () => srState("en-reading").days, open: () => srOpenView("en-reading") },
  "daily-en-hard": { series: "en-hard", subject: "english", title: "毎日の難単語", name: "今日の難単語", unit: "語", quota: 10, days: () => srState("en-hard").days, open: () => srOpenView("en-hard") },
  "daily-en-idiom": { series: "en-idiom", subject: "english", title: "毎日の英熟語", name: "今日の英熟語", unit: "問", quota: 10, days: () => srState("en-idiom").days, open: () => srOpenView("en-idiom") },
  "daily-en-ultra": { series: "en-ultra", subject: "english", title: "毎日の超長文", name: "今日の超長文", unit: "題", quota: 1, days: () => srState("en-ultra").days, open: () => srOpenView("en-ultra") },
  // 数学ⅡB・ⅢC・難関大：宿題の期間中は、先生の解放の設定にかかわらずカードが出る（series のキー）
  "daily-math-2b": { series: "math-2b", subject: "math", title: "毎日の数学ⅡB", name: "今日の数学ⅡB", unit: "問", quota: 5, days: () => mstateOf("math-2b").days, open: () => openMath("math-2b") },
  "daily-math-3c": { series: "math-3c", subject: "math", title: "毎日の数学ⅢC", name: "今日の数学ⅢC", unit: "問", quota: 5, days: () => mstateOf("math-3c").days, open: () => openMath("math-3c") },
  "daily-math-adv": { series: "math-adv", subject: "math", title: "毎日の難関大数学", name: "今日の難関大数学", unit: "問", quota: 3, days: () => mstateOf("math-adv").days, open: () => openMath("math-adv") },
};
function hwDays(r) {
  const from = r.startDate || r.dueDate, to = r.dueDate || from, out = [];
  if (!from) return out;
  for (let d = from; d <= to && out.length < 120; d = addDays(d, 1)) out.push(d);
  return out;
}
// 毎日の数（quota）：その日に終えた数（days[日付].total）が quota 以上で、直しまでやり切った日を1日分とする
const hwQuota = (r) => Number(r.quota) || 0;

/* ---------- 徹底基礎演習の宿題（ノビボードで解く） ----------
   問題の一覧はノビボードの解説データ（kaisetsu/<教材>.json の items：A1, C3 …）から作る。
   宿題には tpl（教材）と probs（問題ID）を入れ、終わった問題は cleared に入れる。
   「ノビボードで解く」で ?hw=<教材>:<問題ID,…> をつけて開くと、ノビボードがその問題のページと解説を出す */
// 教材：name＝宿題のタイトルに使う名前、unit＝問題の分け方（英検は長文ごと）、label＝問題の呼び方
const TT_BOOK = {
  "1a": { name: "徹底基礎演習ⅠA", subject: "math" }, "2b": { name: "徹底基礎演習ⅡB", subject: "math" }, "3c": { name: "徹底基礎演習ⅢC", subject: "math" },
  "e2": { name: "英検2級の長文", subject: "english", unit: (id, s) => s.match(/^長文\d+(（[^）]*）)?/)?.[0] ?? "その他", plain: true },
};
const isTT = (ty) => ty === "tettei" || ty === "eiken";   // フォームの形式。英検も、保存するときは type: "tettei"（tpl: "e2"）
const ttData = {}, ttLoading = {};
function ttLoad(src) {
  if (ttData[src]) return Promise.resolve(ttData[src]);
  return ttLoading[src] ??= fetch(`${BOARD_URL}kaisetsu/${src}.json`, { cache: "no-cache" })
    .then(r => (r.ok ? r.json() : null))
    .then(d => d?.items ? (ttData[src] = Object.entries(d.items).map(([id, v]) => ({ id, unit: TT_BOOK[src]?.unit?.(id, v.s ?? "") ?? id.match(/^[A-Z]+/)?.[0] ?? "", no: id.replace(/^[A-Z]+/, ""), s: v.s ?? "" }))) : null)
    .catch(() => null).finally(() => { delete ttLoading[src]; });
}
const ttLabel = (id, src) => id.replace(/^([A-Z]+)(\d+)$/, TT_BOOK[src]?.plain ? "問$2" : "$1問$2");
// 「C問3〜5」「C問3・D問1」のように短く
function ttRangeText(ids, src) {
  const parts = [], plain = TT_BOOK[src]?.plain;
  for (const id of ids) {
    const m = id.match(/^([A-Z]+)(\d+)$/), last = parts[parts.length - 1];
    if (m && last && (plain || last.u === m[1]) && last.to + 1 === Number(m[2])) last.to++;
    else parts.push(m ? { u: m[1], from: Number(m[2]), to: Number(m[2]) } : { raw: id });
  }
  return parts.map(p => p.raw ?? `${plain ? "" : p.u}問${p.from}${p.to > p.from ? `〜${p.to}` : ""}`).join("・");
}
const ttCleared = (r) => (r.cleared ?? []).filter(id => (r.probs ?? []).includes(id));
let ttSel = new Set();
async function ttFillForm(keepUnit) {
  const src = $("h-tt-src").value, list = await ttLoad(src);
  if ($("h-tt-src").value !== src || !isTT($("h-type").value)) return;
  if (!list) {
    $("h-tt-unit").innerHTML = ""; $("h-tt-probs").innerHTML = "";
    $("h-tt-msg").textContent = `${TT_BOOK[src].name}の問題を、ノビボードから読み込めませんでした。`;
    return;
  }
  const units = [...new Set(list.map(x => x.unit))];
  const want = keepUnit && units.includes($("h-tt-unit").value) ? $("h-tt-unit").value : list.find(x => ttSel.has(x.id))?.unit;
  $("h-tt-unit").innerHTML = units.map(u => `<option value="${u}">${u}（${list.filter(x => x.unit === u).length}問）</option>`).join("");
  $("h-tt-unit").value = units.includes(want) ? want : units[0];
  ttRenderProbs();
}
function ttRenderProbs() {
  const src = $("h-tt-src").value, list = ttData[src] ?? [], u = $("h-tt-unit").value;
  const inUnit = list.filter(x => x.unit === u), all = inUnit.length && inUnit.every(x => ttSel.has(x.id));
  $("h-tt-probs").innerHTML = inUnit.map(x => `<button type="button" class="tt-chip${ttSel.has(x.id) ? " on" : ""}" data-tt-pick="${esc(x.id)}" aria-pressed="${ttSel.has(x.id)}"><b>問${esc(x.no)}</b><small>${esc(x.s.replace(/\$/g, ""))}</small></button>`).join("")
    + (inUnit.length ? `<button type="button" class="small outline tt-all" data-tt-all>${all ? "この単元を外す" : "この単元を全部"}</button>` : "");
  const ids = list.filter(x => ttSel.has(x.id)).map(x => x.id);
  $("h-tt-msg").textContent = ids.length ? `選んだ問題：${ttRangeText(ids, src)}（${ids.length}問）` : "出す問題を押して選んでください（ほかの単元もまぜられます）";
  const tt = $("h-title").value.trim();
  if (!tt || Object.values(TT_BOOK).some(b => tt.startsWith(b.name))) $("h-title").value = ids.length ? `${TT_BOOK[src].name} ${ttRangeText(ids, src)}` : "";
}
$("h-tt-src").addEventListener("change", () => { ttSel.clear(); ttFillForm(false); });
$("h-tt-unit").addEventListener("change", ttRenderProbs);
$("h-tt-probs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tt-pick]"), all = e.target.closest("[data-tt-all]");
  if (b) ttSel.has(b.dataset.ttPick) ? ttSel.delete(b.dataset.ttPick) : ttSel.add(b.dataset.ttPick);
  else if (all) {
    const inUnit = (ttData[$("h-tt-src").value] ?? []).filter(x => x.unit === $("h-tt-unit").value).map(x => x.id);
    const on = inUnit.every(id => ttSel.has(id));
    inUnit.forEach(id => on ? ttSel.delete(id) : ttSel.add(id));
  } else return;
  ttRenderProbs();
});
/* ノビボードの「やった」チェック（RTDB rooms/{sid}/hw/{tpl}/{問題ID}）と宿題の cleared を合わせる。
   前回からふえた ID は cleared に足し、消えた ID は外す（最初の1回は足すだけ） */
let boardHwPrev = null;
function watchBoardHw(sid) {
  boardHwPrev = null;
  const stop = rOnValue(rRef(rdb, `rooms/${sid}/hw`), snap => {
    if (sid !== currentSid) return;
    const now = {};
    Object.entries(snap.val() ?? {}).forEach(([tpl, v]) => { now[tpl] = new Set(Object.keys(v ?? {})); });
    const prev = boardHwPrev; boardHwPrev = now;
    syncBoardHw(prev);
  }, () => {});
  unsubs.push(stop);
}
// prev があるときだけ、ボードで外された ID を cleared から外す（宿題が読みこまれたときは足すだけ）
function syncBoardHw(prev) {
  const now = boardHwPrev;
  if (!now || role === "parent") return;
  homework.filter(r => r.type === "tettei").forEach(r => {
    const cur = now[r.tpl] ?? new Set(), old = prev?.[r.tpl] ?? new Set(), probs = r.probs ?? [], cl = r.cleared ?? [];
    const add = probs.filter(id => cur.has(id) && !cl.includes(id));
    const rem = prev ? probs.filter(id => old.has(id) && !cur.has(id) && cl.includes(id)) : [];
    if (add.length) updateDoc(hwRef(r.id), { cleared: arrayUnion(...add) }).catch(() => {});
    if (rem.length) updateDoc(hwRef(r.id), { cleared: arrayRemove(...rem) }).catch(() => {});
  });
}
function setBoardHw(r, id, on) {
  if (!currentSid || !r?.tpl) return;
  rSet(rRef(rdb, `rooms/${currentSid}/hw/${r.tpl}/${id}`), on ? { r: role === "tutor" ? "teacher" : "student", at: rNow() } : null).catch(() => {});
}
function ttBoardURL(r) {
  return `${BOARD_URL}?s=${encodeURIComponent(currentSid)}&role=${role === "tutor" ? "teacher" : "student"}&hw=${encodeURIComponent(`${r.tpl}:${(r.probs ?? []).join(",")}`)}`;
}
function ttHomeworkHTML(r) {
  const probs = r.probs ?? [], done = ttCleared(r);
  return `${hwBarHTML(hwProgress(r), `${done.length} / ${probs.length}問`)}
    ${role === "parent" ? "" : `<div class="actions"><button type="button" class="${role === "student" && done.length < probs.length ? "primary" : "small outline"}" data-tt-board="${esc(r.id)}">${role === "tutor" ? "ノビボードで見る" : done.length ? "ノビボードで続ける" : "ノビボードで解く"}</button></div>`}
    <details class="hw-open" data-hw-open="${esc(r.id)}"${hwOpenSet.has(r.id) ? " open" : ""}><summary>${role === "student" ? "終わった問題にチェックする" : "問題ごとの記録を見る"}</summary>
    <div class="page-grid tt-grid">${probs.map(id => {
      const on = done.includes(id);
      return role === "student"
        ? `<button type="button" class="page-chip${on ? " on" : ""}" data-tt-toggle="${esc(r.id)}" data-prob="${esc(id)}">${esc(ttLabel(id, r.tpl))}</button>`
        : `<span class="page-chip${on ? " on" : ""} readonly">${esc(ttLabel(id, r.tpl))}</span>`;
    }).join("")}</div></details>`;
}
/* 模試の宿題（type: "mock"）：mref＝受験の記録（mocks）の id。提出したら自動で「できた」になる（done も入れるので、通知や集計もそのまま使える） */
const hwMock = (r) => r?.type === "mock" ? mocks.find(m => m.id === r.mref) : null;
const mockHw = (id) => homework.find(h => h.type === "mock" && h.mref === id);
const mockSubmitted = (m) => ["submitted", "grading", "graded"].includes(m?.status);
function hwMockText(r) {
  const m = hwMock(r), def = mockDef(r.mockId), st = m?.status === "graded" && def ? mockStats(def, m.scores) : null;
  return st ? `${st.got}/${st.max}点` : mockSubmitted(m) ? "採点中" : m?.status === "started" ? "受験中" : def ? `${def.minutes}分・${def.total}点` : "";
}
function hwMockBtnHTML(r, cls) {
  const m = hwMock(r); if (!m) return "";
  const label = mockSubmitted(m) ? "結果を見る" : role !== "student" ? "模試を見る" : m.status === "started" ? "続きから" : "解く";
  return `<button type="button" class="${cls(role === "student" && !mockSubmitted(m))}" data-feed-mock="${esc(m.id)}">${label}</button>`;
}
const hwDayOk = (r, day) => !!day?.done && (day.units ?? day.total ?? 0) >= hwQuota(r);
const hwDailyDone = (r) => { const days = DAILY_HW[r.type].days() ?? {}; return hwDays(r).filter(d => hwDayOk(r, days[d])); };
// 今日が期間に入っている「毎日の○○」の宿題のうち、いちばん多い毎日の数（なければ null）。今日の問題数に使う
function hwQuotaToday(type) {
  const t = today(), qs = homework.filter(r => r.type === type && hwDays(r).includes(t)).map(hwQuota).filter(n => n > 0);
  return qs.length ? Math.max(...qs) : null;
}
function hwCounts(r) {
  const from = Number(r.countFrom) || 1, to = Number(r.countTo) || from;
  return Array.from({ length: Math.max(1, to - from + 1) }, (_, i) => from + i);
}
function hwProgress(r) {
  if (DAILY_HW[r.type]) { const n = hwDays(r).length; return n ? Math.round(hwDailyDone(r).length / n * 100) : 0; }
  if (r.type === "tettei") { const n = (r.probs ?? []).length; return n ? Math.round(ttCleared(r).length / n * 100) : 0; }
  if (r.type === "mock") return r.done || mockSubmitted(hwMock(r)) ? 100 : 0;
  if (r.type === "count") {
    const counts = hwCounts(r);
    const cleared = (r.clearedCounts ?? []).length;
    return counts.length ? Math.round(cleared / counts.length * 100) : 0;
  }
  return r.done ? 100 : 0;
}
// 期限：「12/3（木）・明日まで」。2日以内は橙、過ぎたら赤（できた宿題は色をつけない）
function dueLabelHTML(r) {
  if (!r.dueDate) return `<span class="date">期限なし</span>`;
  const [y, m, d] = r.dueDate.split("-").map(Number), wk = "日月火水木金土"[new Date(y, m - 1, d).getDay()];
  const left = Math.round((new Date(y, m - 1, d) - new Date(today().replace(/-/g, "/"))) / 86400000);
  const rel = left < 0 ? `${-left}日過ぎ` : left === 0 ? "今日まで" : left === 1 ? "明日まで" : `あと${left}日`;
  const tone = hwDone(r) ? "" : left < 0 ? " late" : left <= 2 ? " soon" : "";
  return `<span class="date due${tone}">${m}/${d}（${wk}）<small>${rel}</small></span>`;
}
function hwBadge(r) {
  const pct = hwProgress(r);
  const soonTag = "";
  if (DAILY_HW[r.type]) {
    return `<span class="badge${pct >= 100 ? " done" : ""}">${hwDailyDone(r).length}/${hwDays(r).length}日</span>${pct >= 100 ? "" : soonTag}`;
  }
  if (r.type === "tettei") return `<span class="badge${pct >= 100 ? " done" : ""}">${ttCleared(r).length}/${(r.probs ?? []).length}問</span>`;
  if (r.type === "mock") return `<span class="badge${pct >= 100 ? " done" : ""}">${hwMockText(r)}</span>`;
  if (r.type === "count") {
    const cleared = (r.clearedCounts ?? []).length, total = hwCounts(r).length;
    return `<span class="badge${pct >= 100 ? " done" : ""}">${cleared}/${total}${esc(r.unit ?? "")}</span>${pct >= 100 ? "" : soonTag}`;
  }
  return `<span class="badge${pct >= 100 ? " done" : ""}">${pct >= 100 ? "達成 100%" : "未提出"}</span>${pct >= 100 ? "" : soonTag}`;
}
// 達成度に含める宿題：先週以前の分は除外し、次回の指導日（あれば）までの締切分だけを対象にする
function startOfWeekISO() {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function homeworkForAchievement() {
  const weekStart = startOfWeekISO();
  const nextCoaching = schedule.find(s => s.date >= today())?.date ?? null;
  return homework.filter(r => {
    if (!r.dueDate || r.dueDate < weekStart) return false;
    if (nextCoaching && r.dueDate > nextCoaching) return false;
    return true;
  });
}
function renderHomework() {
  renderHwTab();
  const rows = homeworkForAchievement();
  const avgPct = rows.length ? Math.round(rows.reduce((s, r) => s + hwProgress(r), 0) / rows.length) : 0;
  const doneCount = rows.filter(r => hwProgress(r) >= 100).length;
  drawRing("hw-ring", avgPct);
  $("hw-ring-label").textContent = avgPct + "%";
  $("hw-ring-sub").textContent = rows.length ? `${rows.length}件中 ${doneCount}件 できた` : "まだ宿題がありません。";

}
/* ---------- 「やること」タブ：今日やること（宿題・毎日の宿題・毎週テスト・模試・指導を1つの一覧に）→ これからの宿題 → 終わった宿題 ----------
   1件1行。右のボタンですぐ始められ、行を押すと中身（番号のチェック・説明・写真・質問）が開く */
let hwSubject = "all";
const hwDone = (r) => hwProgress(r) >= 100;
const hwLate = (r) => !!r.dueDate && r.dueDate < today();
const byDueAsc = (a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? "");
const byDueDesc = (a, b) => (b.dueDate ?? "").localeCompare(a.dueDate ?? "");
// 期間が過ぎた「毎日の宿題」は、もうその日の分をやれないので「終わった」に入れる
const hwOver = (r) => hwDone(r) || (!!DAILY_HW[r.type] && hwLate(r));
const hwToday = (r) => !!DAILY_HW[r.type] && hwDays(r).includes(today());
// 今日の分を途中まで解いているか
function hwDailyStarted(r) {
  const k = DAILY_HW[r.type].series, st = k === "vocab" ? vocab : k === "math-1a" ? math : EXT_MATH.includes(k) ? mstateOf(k) : srState(k), td = st?.today;
  return td?.date === today() && (td.idx > 0 || !!td.answered || td.phase === "review");
}
function hwRelDue(r) {
  if (!r.dueDate) return "期限なし";
  const [y, m, d] = r.dueDate.split("-").map(Number), day = `${m}/${d}（${"日月火水木金土"[new Date(y, m - 1, d).getDay()]}）`;
  const left = Math.round((new Date(y, m - 1, d) - new Date(today().replace(/-/g, "/"))) / 86400000);
  return hwOver(r) ? `${day}まで` : left < 0 ? `${day}・${-left}日過ぎ` : left === 0 ? "今日まで" : left === 1 ? "明日まで" : `${day}まで`;
}
// 1行：mark＝左の印（ok 終わった／late 期限切れ）、side＝右のボタン、body＝開いたときの中身
function todoRowHTML({ id = "", card = "", mark = "", chip = "", title, sub = "", side = "", body = "", kind = "" }) {
  const m = `<span class="todo-mark ${mark}" aria-hidden="true">${mark === "ok" ? ICON_CHECK : mark === "late" ? "!" : ""}</span>`;
  const main = `${m}<span class="todo-main"><span class="todo-t">${chip}${esc(title)}</span><span class="todo-s ${mark === "late" ? "late" : ""}">${sub}</span></span>${side ? `<span class="todo-side">${side}</span>` : ""}`;
  return body ? `<details class="todo-row ${mark} ${kind}" data-hw-open="row-${esc(id)}"${card ? ` data-hw-card="${esc(card)}"` : ""}${hwOpenSet.has(`row-${id}`) ? " open" : ""}><summary>${main}<span class="todo-go" aria-hidden="true"></span></summary><div class="todo-body">${body}</div></details>`
    : `<div class="todo-row ${mark} ${kind}"><div class="todo-line">${main}</div></div>`;
}
function hwRowHTML(r) {
  const dh = DAILY_HW[r.type], over = hwOver(r), late = !over && hwLate(r), student = role === "student";
  let sub = hwRelDue(r), side = "", mark = over ? "ok" : late ? "late" : "";
  if (dh) {
    const day = dh.days()?.[today()], n = hwDays(r).length, q = hwQuota(r) || dh.quota;
    sub = `${over ? "" : `1日${q}${dh.unit}・`}${hwDailyDone(r).length}/${n}日・${fmtMD(r.dueDate)}まで`;
    if (hwToday(r)) {
      if (day?.done) mark = "ok";
      else if (student) side = `<button type="button" class="small primary" data-hw-daily="${esc(r.type)}">${hwDailyStarted(r) ? "続きから" : "はじめる"}</button>`;
    }
  } else if (r.type === "tettei") {
    sub += `・${ttCleared(r).length}/${(r.probs ?? []).length}問`;
    if (student && !over) side = `<button type="button" class="small primary" data-tt-board="${esc(r.id)}">ボードで解く</button>`;
  } else if (r.type === "mock") {
    sub += `・${hwMockText(r)}`;
    side = hwMockBtnHTML(r, (main) => `small ${main ? "primary" : "outline"}`);
  } else if (r.type === "count") {
    sub += `・${(r.clearedCounts ?? []).length}/${hwCounts(r).length}${esc(r.unit ?? "")}`;
    if (student && !over) side = `<button type="button" class="small outline" data-row-open>チェック</button>`;
  } else if (student && !over) side = `<button type="button" class="small outline" data-toggle="${esc(r.id)}" data-done="0">できた</button>`;
  if (r.question && role === "tutor") sub += `・<b class="todo-q">質問あり</b>`;
  return todoRowHTML({ id: r.id, card: r.id, mark, chip: subjectChip(r.subject), title: r.title, sub, side, body: hwRowBodyHTML(r) });
}
function hwRowBodyHTML(r) {
  const student = role === "student", pdfs = hwPdfList(r), photos = hwPhotoList(r);
  const nums = (list, on, attr) => `<div class="page-grid">${list.map(p => student ? `<button type="button" class="page-chip${on(p) ? " on" : ""}" ${attr(p)}>${p}</button>` : `<span class="page-chip${on(p) ? " on" : ""} readonly">${p}</span>`).join("")}</div>`;
  return `${r.detail ? `<p class="todo-detail">${esc(r.detail)}</p>` : ""}
    ${pdfs.length ? `<div class="pdf-list">${pdfs.map((p, i) => `<p><a href="${esc(p.url)}" class="zoom-link pdf-open-link">${ICON_CLIP}${esc(p.name || `添付PDF${i + 1}`)}</a></p>`).join("")}</div>` : ""}
    ${DAILY_HW[r.type] ? hwDaysHTML(r) : r.type === "tettei" ? `<p class="todo-hint">${student ? "終わった問題を押すとチェックが付きます" : "青い問題が終わったところです"}</p>
      <div class="page-grid tt-grid">${(r.probs ?? []).map(id => { const on = ttCleared(r).includes(id);
        return student ? `<button type="button" class="page-chip${on ? " on" : ""}" data-tt-toggle="${esc(r.id)}" data-prob="${esc(id)}">${esc(ttLabel(id, r.tpl))}</button>` : `<span class="page-chip${on ? " on" : ""} readonly">${esc(ttLabel(id, r.tpl))}</span>`; }).join("")}</div>`
      : r.type === "count" ? `<p class="todo-hint">${student ? "終わった番号を押すとチェックが付きます" : "青い番号が終わったところです"}</p>${nums(hwCounts(r), p => (r.clearedCounts ?? []).includes(p), p => `data-count-toggle="${esc(r.id)}" data-count="${p}"`)}` : ""}
    ${r.question ? `<p class="label">生徒からの質問</p><p class="todo-detail">${esc(r.question)}</p>` : ""}
    ${photos.length ? `<div class="hw-photo-grid">${photos.map(src => `<img class="hw-photo" src="${esc(src)}" alt="提出写真">`).join("")}</div>` : ""}
    ${role === "parent" ? "" : `<div class="actions">
      ${student && hwOver(r) && r.done && r.type !== "mock" ? `<button class="small outline" data-toggle="${esc(r.id)}" data-done="1">まだに戻す</button>` : ""}
      ${role === "tutor" && r.type === "tettei" ? `<button class="small outline" data-tt-board="${esc(r.id)}">ノビボードで見る</button>` : ""}
      <button class="small outline" data-photo="${esc(r.id)}">写真を付ける</button>
      ${student ? `<button class="small outline" data-ask="${esc(r.id)}">先生に質問する</button>`
        : `<button class="small outline" data-hw-edit="${esc(r.id)}">編集</button><button class="small outline danger" data-del="${esc(r.id)}">削除</button>`}</div>
      <input type="file" accept="image/*" multiple class="hidden-file" data-photo-input="${esc(r.id)}">`}
    ${role === "parent" && !r.detail && !pdfs.length && !photos.length && !DAILY_HW[r.type] && r.type !== "tettei" && r.type !== "count" ? `<p class="todo-hint">くわしい説明はありません</p>` : ""}`;
}
/* 連続日数（日々トレと同じ形）：2027/1/1 から数える。毎日の学習をどれか1つ終えた日か、毎週テスト・月一模試を提出した日を1日とする。
   今日まだなら、昨日までの連続を出す。100日で山頂に1人立ち、連続が切れても山頂の人は残る。
   記録は毎日の学習の days とテストの finishedAt から計算する（別に保存しない） */
const STREAK_START = "2027-01-01";
let streakKey = "", streakOpen = false;
const streakDay = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
// 日付 → その日に終えたものの数
function streakDays() {
  const by = {}, add = (d) => { if (d >= STREAK_START) by[d] = (by[d] ?? 0) + 1; };
  Object.values(DAILY_HW).forEach(x => Object.entries(x.days?.() ?? {}).forEach(([d, v]) => { if (v?.done) add(d); }));
  weekly.forEach(w => { if (w.phase === "done" && w.finishedAt) add(streakDay(w.finishedAt)); });
  return by;
}
function streakOf(by) {
  const t = today(); let run = 0, top = 0, best = 0;
  for (let d = STREAK_START; d <= t; d = addDays(d, 1)) {
    if (by[d]) { run++; best = Math.max(best, run); } else if (d !== t) { top += Math.floor(run / 100); run = 0; }
  }
  return { run, best, climb: top * 100 + run };
}
function renderStreak() {
  const box = $("streak-card"), t = today(), before = t < STREAK_START;
  box.hidden = !currentSid || (before && role !== "tutor");
  if (box.hidden) { box.innerHTML = ""; streakKey = ""; return; }
  const by = streakDays(), { run, best, climb } = streakOf(by), [y, m] = (before ? STREAK_START : t).split("-").map(Number), ym = `${y}-${String(m).padStart(2, "0")}`;
  const size = new Date(y, m, 0).getDate(), days = Array.from({ length: size }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`), got = days.filter(d => by[d]).length, hour = new Date().getHours();
  const note = before ? "1/1 から数えます" : by[t] ? "今日は達成" : "今日はまだ";
  const cells = Array.from({ length: new Date(y, m - 1, 1).getDay() }, () => "<span></span>").join("") + days.map((d, i) => `<span class="st-d${by[d] ? ` on l${Math.min(by[d], 4)}` : ""}${d === t ? " today" : ""}" aria-label="${m}月${i + 1}日${by[d] ? ` ${by[d]}つ` : ""}">${i + 1}</span>`).join("");
  const html = `${heroHTML({ streak: run, climb, hour, month: Number(t.slice(5, 7)) })}
    <details class="st-rec"${streakOpen ? " open" : ""}><summary><span>${note}</span><b>${m}月の記録 ${got}日</b></summary>
      <div class="st-w">${["日", "月", "火", "水", "木", "金", "土"].map(w => `<span>${w}</span>`).join("")}</div><div class="st-w st-c">${cells}</div>
      <p class="st-leg"><span>いちばん長い連続 <b>${best}</b>日</span><span class="st-k">1つ<i class="st-d on l1"></i><i class="st-d on l2"></i><i class="st-d on l3"></i><i class="st-d on l4"></i>4つ以上</span></p></details>`;
  if (html !== streakKey) { streakKey = html; box.innerHTML = html; }   // 変わったときだけ描き直す（絵の動きが止まらないように）
}
$("streak-card").addEventListener("toggle", (e) => { if (e.target.isConnected && e.target.matches(".st-rec")) { streakOpen = e.target.open; streakKey = ""; } }, true);
function renderHwTab() {
  const box = $("hw-list");
  if (!box) return;
  renderStreak();
  if (!currentSid) { box.innerHTML = ""; $("todo-count").textContent = ""; $("hw-badge").hidden = true; $("hw-subject-filter").hidden = true; return; }
  const t = today(), tmr = addDays(t, 1), old = addDays(t, -14), student = role === "student";
  const open = homework.filter(r => !hwOver(r)), lateOld = open.filter(r => hwLate(r) && r.dueDate < old);
  const now = open.filter(r => !lateOld.includes(r) && (hwToday(r) || (!DAILY_HW[r.type] && r.dueDate && r.dueDate <= tmr)));
  const later = open.filter(r => !lateOld.includes(r) && !now.includes(r)).sort((a, b) => (!a.dueDate) - (!b.dueDate) || byDueAsc(a, b));
  // 期間中の「毎日の宿題」は、最終日までやり切っても今日のうちは「今日やること」に終わった印で残す
  const doneToday = homework.filter(r => hwToday(r) && hwDone(r)), over = homework.filter(r => hwOver(r) && !doneToday.includes(r)).sort(byDueDesc);
  const dailyOk = (r) => !!DAILY_HW[r.type]?.days()?.[t]?.done;
  // 教科でしぼる（教科が2つ以上あるときだけ）
  const grpOf = (r) => SUBJECTS.find(x => x.id === r.subject)?.group ?? "", grps = [...new Set(homework.map(grpOf))].filter(Boolean);
  if (hwSubject !== "all" && !grps.includes(hwSubject)) hwSubject = "all";
  const filter = $("hw-subject-filter");
  filter.hidden = grps.length < 2;
  filter.innerHTML = ["all", ...grps].map(g => `<button type="button" class="hw-chip${hwSubject === g ? " active" : ""}" data-hw-subject="${esc(g)}" aria-pressed="${hwSubject === g}">${esc(g === "all" ? "すべて" : SUBJECT_GROUPS.find(x => x.id === g)?.label ?? g)}</button>`).join("");
  const on = (r) => hwSubject === "all" || grpOf(r) === hwSubject, all = hwSubject === "all";

  // ならび：期限切れ → 今日の指導 → 今日まで → 毎日の宿題 → 毎週テスト → 模試 → 明日まで。終わったものは最後
  const items = [];   // { o: 順番, done, count: 数に入れるか, html }
  now.concat(doneToday).filter(on).forEach(r => { const d = dailyOk(r); items.push({ o: hwLate(r) ? 0 : DAILY_HW[r.type] ? 3 : r.dueDate === t ? 2 : 6, k: r.dueDate, done: d, html: hwRowHTML(r) }); });
  if (all) schedule.filter(s => s.date === t).forEach(s => items.push({ o: 1, k: s.time ?? "", lesson: true, html: todoRowHTML({ kind: "lesson", title: `今日の指導 ${s.time || ""}`, sub: esc(s.memo || ""), side: `${s.zoomUrl ? `<a class="zoom-btn" href="${esc(s.zoomUrl)}" target="_blank" rel="noopener">ZOOM</a>` : ""}${boardBtnHTML("ボード", "共有")}` }) }));
  // 毎週テスト：しめきりの前の日から（終わったら日曜まで）「今日やること」に、それまでは「これからの宿題」に出す
  const wts = wtTodo(), wtOn = wts.filter(w => all || w.group === hwSubject), wtNow = (w) => w.done || w.running || w.due <= tmr;
  wtOn.filter(wtNow).forEach((w, i) => items.push({ o: w.due === t ? 2 : 4, k: w.due + i, done: w.done, html: todoRowHTML(w) }));
  const mockTodo = mocks.filter(m => mockDef(m.mockId) && !mockHw(m.id) && (m.status === "started" || ((m.status ?? "assigned") === "assigned" && m.dueDate && m.dueDate <= addDays(t, 2))));
  if (all) mockTodo.forEach(m => { const late = (m.status ?? "assigned") === "assigned" && m.dueDate < t;
    items.push({ o: late ? 0 : 5, k: m.dueDate ?? "", html: todoRowHTML({ mark: late ? "late" : "", title: mockDef(m.mockId).title, sub: `模試・${m.status === "started" ? "とちゅう" : late ? `${fmtMD(m.dueDate)}まで（期限切れ）` : `${fmtMD(m.dueDate)}まで`}`, side: `<button type="button" class="small ${student ? "primary" : "outline"}" data-feed-mock="${esc(m.id)}">開く</button>` }) }); });
  items.sort((a, b) => (!!a.done) - (!!b.done) || a.o - b.o || a.k.localeCompare(b.k));

  // 残りの数（しぼりこみに関係なく数える）。タブの赤い数字も同じ数
  const rest = now.filter(r => !dailyOk(r)).length + mockTodo.length + wts.filter(w => !w.done && wtNow(w)).length;
  $("todo-count").textContent = rest ? `のこり ${rest}つ` : items.some(i => !i.lesson) ? "全部できました" : "";
  $("todo-count").classList.toggle("ok", !rest);
  $("hw-badge").hidden = !rest || role === "tutor"; $("hw-badge").textContent = rest;

  const fold = (key, title, rows) => rows.length ? `<details class="todo-fold" data-hw-open="fold-${key}"${hwOpenSet.has(`fold-${key}`) ? " open" : ""}><summary>${title}<span>${rows.length}件</span></summary><div class="todo-list">${rows.map(hwRowHTML).join("")}</div></details>` : "";
  const lt = [...later.filter(on).map(r => ({ due: r.dueDate || "9", html: hwRowHTML(r) })), ...wtOn.filter(w => !wtNow(w)).map(w => ({ due: w.due, html: todoRowHTML(w) }))].sort((a, b) => a.due.localeCompare(b.due));
  box.innerHTML = `${items.length ? `<div class="todo-list">${items.map(i => i.html).join("")}</div>` : `<div class="hw-empty">今日やることはありません</div>`}
    ${fold("old", "前の宿題で残っているもの", lateOld.filter(on).sort(byDueDesc))}
    ${lt.length ? `<p class="hw-section-label">これからの宿題</p><div class="todo-list">${lt.map(x => x.html).join("")}</div>` : ""}
    ${fold("done", "終わった宿題", over.filter(on))}`;
}
$("hw-subject-filter").addEventListener("click", (e) => {
  const b = e.target.closest("[data-hw-subject]"); if (!b) return;
  hwSubject = b.dataset.hwSubject; renderHwTab();
});
function miniRingSVG(pct) {
  const r = 26, c = 2 * Math.PI * r;
  return `<svg viewBox="0 0 64 64" class="mini-ring">
    <circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--blue-line)" stroke-width="7"/>
    <circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--blue)" stroke-width="7"
      stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}"
      transform="rotate(-90 32 32)"/>
    <text x="32" y="36" text-anchor="middle" font-size="15" font-weight="700" fill="var(--navy)">${pct}%</text>
  </svg>`;
}
function renderHwOverview() {
  const pending = homeworkForAchievement().filter(r => hwProgress(r) < 100).sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));
  $("hw-overview-body").innerHTML = pending.length ? pending.map(r => `
    <article class="item hw-overview-row">
      ${miniRingSVG(hwProgress(r))}
      <div class="hw-overview-info">
        <div class="meta"><span class="date">期限 ${fmtDate(r.dueDate)}</span>${subjectChip(r.subject)}</div>
        <h4>${esc(r.title)}</h4>
      </div>
    </article>`).join("") : `<div class="empty">たまっている宿題はありません。</div>`;
}
$("hw-ring-card").addEventListener("click", () => {
  renderHwOverview();
  $("hw-overview-modal").hidden = false;
});
$("hw-ring-card").addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("hw-ring-card").click(); }
});
$("hw-overview-close").addEventListener("click", () => { $("hw-overview-modal").hidden = true; });
$("hw-overview-modal").addEventListener("click", (e) => { if (e.target.id === "hw-overview-modal") $("hw-overview-modal").hidden = true; });
function hwPdfList(r) {
  const list = Array.isArray(r.pdfs) ? r.pdfs.slice() : [];
  if (r.pdf) list.unshift({ name: "添付PDF", url: r.pdf });
  return list;
}
function hwPhotoList(r) {
  const list = Array.isArray(r.photos) ? r.photos.slice() : [];
  if (r.photo) list.unshift(r.photo);
  return list;
}
const ICON_CLIP = `<svg viewBox="0 0 24 24" class="ic-inline" aria-hidden="true"><path d="M8 12.5l6.2-6.2a3 3 0 0 1 4.3 4.2l-7.8 7.8a5 5 0 0 1-7.1-7.1l7-7"/></svg>`;
function homeworkItemHTML(r) {
  return `
    <article class="item" data-hw-card="${esc(r.id)}">
      <div class="meta meta-lg">${dueLabelHTML(r)}${hwBadge(r)}</div>
      <h4>${subjectChip(r.subject)} ${esc(r.title)}</h4>
      ${r.detail ? `<p>${esc(r.detail)}</p>` : ""}
      ${r.question ? `<p class="label">生徒からの質問</p><p>${esc(r.question)}</p>` : ""}
      ${DAILY_HW[r.type] ? hwDailyHTML(r) : r.type === "tettei" ? ttHomeworkHTML(r) : r.type === "count" ? `
        ${hwBarHTML(hwProgress(r), `${(r.clearedCounts ?? []).length} / ${hwCounts(r).length}${esc(r.unit ?? "")}`)}
        <details class="hw-open" data-hw-open="${esc(r.id)}"${hwOpenSet.has(r.id) ? " open" : ""}><summary>${role === "student" ? "終わった番号にチェックする" : "番号ごとの記録を見る"}</summary>
        <div class="page-grid">${hwCounts(r).map(p => {
          const on = (r.clearedCounts ?? []).includes(p);
          return role === "parent" || role === "tutor"
            ? `<span class="page-chip${on ? " on" : ""} readonly">${p}</span>`
            : `<button type="button" class="page-chip${on ? " on" : ""}" data-count-toggle="${esc(r.id)}" data-count="${p}">${p}</button>`;
        }).join("")}</div></details>
      ` : r.type === "mock" ? `<div class="actions">${hwMockBtnHTML(r, (main) => main ? "primary" : "small outline")}</div>` : role === "parent" || role === "tutor" ? "" : `
        <div class="actions">
          <button class="${r.done ? "small outline" : "primary"}" data-toggle="${esc(r.id)}" data-done="${r.done ? 1 : 0}">
            ${r.done ? "未完了に戻す" : "完了にする"}</button>
        </div>
      `}
      ${role === "parent" && !hwPdfList(r).length && !hwPhotoList(r).length ? "" : `<details class="more">
        <summary>くわしく${hwPdfList(r).length ? `（添付 ${hwPdfList(r).length}）` : ""}${hwPhotoList(r).length ? `（写真 ${hwPhotoList(r).length}）` : ""}</summary>
        ${hwPdfList(r).length ? `<div class="pdf-list">${hwPdfList(r).map((p, i) =>
          `<p><a href="${esc(p.url)}" class="zoom-link pdf-open-link">${ICON_CLIP}${esc(p.name || `添付PDF${i + 1}`)}</a></p>`
        ).join("")}</div>` : ""}
        ${hwPhotoList(r).length ? `<div class="hw-photo-grid">${hwPhotoList(r).map(src => `<img class="hw-photo" src="${esc(src)}" alt="提出写真">`).join("")}</div>` : ""}
        <div class="actions">
          ${role !== "parent" ? `<button class="small outline" data-photo="${esc(r.id)}">写真を添付</button>` : ""}
          ${role === "student" ? `<button class="small outline" data-ask="${esc(r.id)}">先生に質問する</button>` : ""}
          ${role === "tutor" ? `<button class="small outline" data-hw-edit="${esc(r.id)}">編集</button>
          <button class="small outline danger" data-del="${esc(r.id)}">削除</button>` : ""}
        </div>
      </details>`}
      <input type="file" accept="image/*" multiple class="hidden-file" data-photo-input="${esc(r.id)}">
    </article>`;
}
// 宿題の進み具合の横棒（単位ごと・毎日の宿題）
const hwBarHTML = (pct, text) => `<div class="hw-bar${pct >= 100 ? " full" : ""}"><div class="hw-bar-track"><div style="width:${pct}%"></div></div><span>${text}</span></div>`;
// 「くわしく」を開いたかどうか（チェックして描き直しても閉じない）
const hwOpenSet = new Set();
document.addEventListener("toggle", (e) => { const id = e.target?.dataset?.hwOpen; if (id) e.target.open ? hwOpenSet.add(id) : hwOpenSet.delete(id); }, true);
function hwDaysHTML(r) {
  const dh = DAILY_HW[r.type], days = dh.days() ?? {}, t = today(), wk = ["日", "月", "火", "水", "木", "金", "土"], q = hwQuota(r);
  return `<div class="hw-days">${hwDays(r).map(d => {
      const [y, m, dd] = d.split("-").map(Number), day = days[d], ok = hwDayOk(r, day), short = !ok && day?.done;
      const cls = ok ? "done" : short ? "short" : d < t ? "miss" : d === t ? "today" : "";
      const mark = ok ? ICON_CHECK : short ? `<b>${day.units ?? day.total ?? 0}/${q}</b>` : d < t ? ICON_CROSS : "";
      return `<span class="hw-day ${cls}" title="${d}${ok ? " できた" : short ? ` ${day.units ?? day.total ?? 0}${dh.unit}（${q}${dh.unit}に足りない）` : ""}"><small>${m}/${dd}(${wk[new Date(y, m - 1, dd).getDay()]})</small>${mark}</span>`;
    }).join("")}</div>`;
}
// 毎日の宿題（カレンダーの日の詳細）：解くのは上の「毎日の学習」のカードから。一覧では進み具合だけ出し、日ごとの記録はたたむ
function hwDailyHTML(r) {
  const dh = DAILY_HW[r.type], days = dh.days() ?? {}, t = today(), q = hwQuota(r);
  const todayIn = hwDays(r).includes(t), todayOk = hwDayOk(r, days[t]);
  return `<p class="hw-quota">毎日 <b>${q || dh.quota}${dh.unit}</b>（${hwDays(r).length}日間）${todayIn ? `・今日は<b class="${todayOk ? "ok" : "todo"}">${todayOk ? "できた" : "まだ"}</b>` : ""}</p>
    ${hwBarHTML(hwProgress(r), `できた日 ${hwDailyDone(r).length} / ${hwDays(r).length}日`)}
    ${role === "student" && todayIn && !todayOk ? `<div class="actions"><button type="button" class="primary" data-hw-daily="${esc(r.type)}">今日の分をはじめる</button></div>` : ""}
    <details class="hw-open" data-hw-open="${esc(r.id)}"${hwOpenSet.has(r.id) ? " open" : ""}><summary>日ごとの記録を見る</summary>
    ${hwDaysHTML(r)}</details>`;
}
let editingHwId = null;
function startEditHomework(r) {
  editingHwId = r.id;
  hwLockMock(r);
  $("h-title").value = r.title ?? "";
  $("h-subject").value = r.subject ?? "";
  if (r.type === "tettei") $("h-tt-src").value = r.tpl ?? "1a";
  if (r.type === "mock") $("h-mk-test").value = r.mockId;
  $("h-type").value = r.type === "tettei" && r.tpl === "e2" ? "eiken" : r.type ?? "tf";
  $("h-type").dispatchEvent(new Event("change"));
  if (r.type === "count") {
    $("h-unit-select").value = ["問", "ページ", "回"].includes(r.unit) ? r.unit : "custom";
    $("h-unit-select").dispatchEvent(new Event("change"));
    if ($("h-unit-select").value === "custom") $("h-unit-custom").value = r.unit ?? "";
    $("h-count-from").value = r.countFrom ?? 1;
    $("h-count-to").value = r.countTo ?? 10;
  }
  if (r.type === "tettei") { ttSel = new Set(r.probs ?? []); ttFillForm(false); }
  $("h-start").value = r.startDate ?? "";
  if (DAILY_HW[r.type]) { $("h-quota").value = r.quota ?? DAILY_HW[r.type].quota; $("h-quota-unit").textContent = DAILY_HW[r.type].unit; }
  $("h-detail").value = r.detail ?? "";
  $("h-due").value = r.dueDate ?? "";
  const existingPdfs = hwPdfList(r);
  if (existingPdfs.length) {
    $("h-pdf-current").hidden = false;
    $("h-pdf-current-list").innerHTML = existingPdfs.map((p, i) =>
      `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.name || `PDF${i + 1}`)}</a>`).join("　");
  } else {
    $("h-pdf-current").hidden = true;
  }
  $("h-save-btn").textContent = "更新";
  $("hw-modal").hidden = false;
}
function fileToDataUrlRaw(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
$("hw-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const pdfFiles = [...$("h-pdf").files];
  const totalSize = pdfFiles.reduce((s, f) => s + f.size, 0);
  if (totalSize > 750 * 1024) {
    alert("PDFは合計750KBまでです。ファイルサイズを小さくするか、枚数を減らしてください。");
    return;
  }
  const form = $("h-type").value, type = form === "eiken" ? "tettei" : form;
  const base = {
    title: $("h-title").value.trim(), subject: $("h-subject").value, type,
    detail: $("h-detail").value.trim(), dueDate: $("h-due").value
  };
  if (DAILY_HW[type]) {
    base.startDate = $("h-start").value || today();
    if (base.startDate > base.dueDate) { alert("開始日は提出期限より前にしてください。"); return; }
    base.quota = Math.max(1, Math.min(hwQuotaMax(type), Math.round(Number($("h-quota").value) || DAILY_HW[type].quota)));
    // タイトルが初期値のままなら「毎日の英単語（毎日20語）」のように数を入れる
    if (base.title === DAILY_HW[type].title || base.title.startsWith(DAILY_HW[type].title + "（")) base.title = `${DAILY_HW[type].title}（毎日${base.quota}${DAILY_HW[type].unit}）`;
  }
  if (type === "tettei") {
    const list = ttData[$("h-tt-src").value] ?? [];
    base.tpl = $("h-tt-src").value;
    base.probs = list.filter(x => ttSel.has(x.id)).map(x => x.id);
    if (!base.probs.length) { alert("出す問題を選んでください。"); return; }
  }
  if (type === "count") {
    const unit = $("h-unit-select").value === "custom" ? $("h-unit-custom").value.trim() : $("h-unit-select").value;
    base.unit = unit || "回";
    base.countFrom = Number($("h-count-from").value) || 1;
    base.countTo = Number($("h-count-to").value) || base.countFrom;
  }
  if (type === "mock") base.mockId = $("h-mk-test").value;
  const newPdfs = pdfFiles.length
    ? (await Promise.all(pdfFiles.map(async f => ({ name: f.name, url: await fileToDataUrlRaw(f).catch(() => null) }))))
      .filter(p => p.url)
    : [];
  try {
    if (editingHwId) {
      if (newPdfs.length) base.pdfs = arrayUnion(...newPdfs);
      await updateDoc(doc(db, "students", currentSid, "homework", editingHwId), base);
      const em = hwMock(homework.find(h => h.id === editingHwId));
      if (em) await updateDoc(mockRef(em.id), { dueDate: base.dueDate, memo: base.detail });
      editingHwId = null; hwLockMock(null);
      $("h-save-btn").textContent = "追加";
    } else {
      base.question = ""; base.createdAt = serverTimestamp(); base.pdfs = newPdfs;
      if (type === "count") base.clearedCounts = []; else base.done = false;
      if (type === "tettei") base.cleared = [];
      const ref = doc(collection(db, "students", currentSid, "homework"));
      // 模試の宿題：受験の記録（mocks）を同時に作り、たがいの id を持たせる
      if (type === "mock") {
        const mref = doc(collection(db, "students", currentSid, "mocks"));
        base.mref = mref.id;
        const bt = writeBatch(db);
        bt.set(mref, { mockId: base.mockId, mode: "web", dueDate: base.dueDate, memo: base.detail, hwId: ref.id, status: "assigned", scores: {}, photoCount: 0, createdAt: serverTimestamp() });
        bt.set(ref, base);
        await bt.commit();
      } else await setDoc(ref, base);
    }
  } catch (err) {
    if (String(err?.message ?? err).includes("longer than")) {
      alert("データが大きすぎて保存できませんでした。PDFのファイルサイズを小さくするか、枚数を減らしてください。");
    } else {
      alert("保存に失敗しました（" + (err?.message ?? err) + "）");
    }
    return;
  }
  e.target.reset();
  $("h-type").dispatchEvent(new Event("change"));
  $("h-pdf-current").hidden = true;
  $("h-count-range").hidden = true;
  $("h-count-numbers").hidden = true;
  $("h-unit-custom-wrap").hidden = true;
  $("hw-modal").hidden = true;
});

/* ---------- 円形の達成率リング ---------- */
function drawRing(id, pct) {
  const svg = $(id), r = 50, c = 2 * Math.PI * r;
  svg.innerHTML = `
    <circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--blue-line)" stroke-width="12"/>
    <circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--blue)" stroke-width="12"
      stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}"
      transform="rotate(-90 60 60)"/>`;
}

/* ---------- 指導記録 ---------- */
function lessonItemHTML(r) {
  const hasDetail = r.content || r.notes;
  return `
    <article class="item">
      <div class="meta"><span class="date">指導記録</span>${subjectChip(r.subject)}</div>
      ${r.range ? `<h4>${esc(r.range)}</h4>` : ""}
      ${hasDetail ? `
        <div class="detail-wrap" data-detail-wrap>
          <div class="detail-inner">
            ${r.content ? `<p class="label">授業内容</p><p>${esc(r.content)}</p>` : ""}
            ${r.notes ? `<p class="label">所感</p><p>${esc(r.notes)}</p>` : ""}
          </div>
        </div>` : ""}
      <div class="actions">
        ${hasDetail ? `<button type="button" class="small filled" data-detail-toggle>詳細</button>` : ""}
        ${role === "tutor" ? `<button class="small outline" data-lesson-edit="${esc(r.id)}">編集</button>` : ""}
      </div>
    </article>`;
}
let editingLessonId = null;
function startEditLesson(r) {
  editingLessonId = r.id;
  $("l-date").value = r.date ?? ""; $("l-subject").value = r.subject ?? "";
  $("l-range").value = r.range ?? ""; $("l-content").value = r.content ?? ""; $("l-notes").value = r.notes ?? "";
  $("l-save-btn").textContent = "更新";
  $("lesson-modal").hidden = false;
}
$("lesson-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const base = {
    date: $("l-date").value, subject: $("l-subject").value,
    range: $("l-range").value.trim(), content: $("l-content").value.trim(),
    notes: $("l-notes").value.trim()
  };
  if (editingLessonId) {
    await updateDoc(doc(db, "students", currentSid, "lessons", editingLessonId), base);
    editingLessonId = null;
    $("l-save-btn").textContent = "保存";
  } else {
    base.createdAt = serverTimestamp();
    await addDoc(collection(db, "students", currentSid, "lessons"), base);
  }
  e.target.reset(); $("l-date").value = today();
  $("lesson-modal").hidden = true;
});

/* ---------- ノビボード（先生と生徒の2台で書くホワイトボード。別サイト） ----------
   生徒ごとの部屋は生徒ID（students/{sid} の sid）で決まり、その生徒と先生はいつも同じ部屋・同じボードに入る（招待コードはない）。
   ?s=<生徒ID>&role=teacher|student で開く。名前は渡さない（先生は「先生」、生徒の名前はノビボードが students/{sid}.name から読む） */
const BOARD_URL = "https://soichi999.github.io/nobiboard/";
// 先生にはその横に「画面共有」：Zoom 用 PC で開いて画面共有するページ（share.html）。
// 先生の iPad で見ている徹底基礎演習のページを大きく出し、iPad の「解説へ」で解答・解説つきに切りかわる
const boardBtnHTML = (label = "ノビボード", shareLabel = "画面共有") => (role === "parent" ? "" : `<button type="button" class="zoom-btn board-btn" data-board-open>${label}</button>`
  + (role === "tutor" ? `<button type="button" class="zoom-btn board-btn" data-board-share title="Zoom 用の PC で開いて画面共有します">${shareLabel}</button>` : ""));
function openTab(url) {
  // "noopener" をつけると戻り値が null になり開けたか分からないので、開いてから opener を切る
  const win = window.open(url, "_blank");
  if (win) win.opener = null; else location.href = url;
}
function openBoard(share = false) {
  if (role === "parent" || (share && role !== "tutor")) return;
  if (!currentSid) { alert("生徒を選んでから開いてください。"); return; }
  openTab(share ? `${BOARD_URL}share.html?s=${encodeURIComponent(currentSid)}`
    : `${BOARD_URL}?s=${encodeURIComponent(currentSid)}&role=${role === "tutor" ? "teacher" : "student"}`);
}
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-board-open]")) { e.preventDefault(); openBoard(); }
  else if (e.target.closest("[data-board-share]")) { e.preventDefault(); openBoard(true); }
});

/* ---------- 指導予定（Zoom URL付き） ---------- */
function scheduleItemHTML(s) {
  return `
    <article class="item">
      <div class="meta"><span class="date">指導予定${s.time ? " " + s.time : ""}</span></div>
      ${s.memo ? `<p>${esc(s.memo)}</p>` : ""}
      <p class="lesson-links sc-links">${s.zoomUrl ? `<a href="${esc(s.zoomUrl)}" target="_blank" rel="noopener" class="zoom-btn">ZOOM</a>` : ""}${boardBtnHTML("ボード")}</p>
      ${role === "tutor" ? `<details class="more"><summary>くわしく（編集・削除）</summary><div class="actions">
        <button class="small outline" data-sc-edit="${esc(s.id)}">編集</button>
        <button class="small outline danger" data-sc-del="${esc(s.id)}">削除</button></div></details>` : ""}
    </article>`;
}
const ZOOM_KEY = "tnote.lastZoomUrl";
if ($("sc-zoom").value === "") { const savedZoom = store.get(ZOOM_KEY); if (savedZoom) $("sc-zoom").value = savedZoom; }
let editingScheduleId = null;
function startEditSchedule(s) {
  editingScheduleId = s.id;
  $("sc-date").value = s.date ?? ""; $("sc-time").value = s.time ?? "";
  $("sc-zoom").value = s.zoomUrl ?? ""; $("sc-memo").value = s.memo ?? "";
  $("sc-save-btn").textContent = "更新";
  $("schedule-modal").hidden = false;
}
$("schedule-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const zoomUrl = $("sc-zoom").value.trim();
  const base = { date: $("sc-date").value, time: $("sc-time").value, zoomUrl, memo: $("sc-memo").value.trim() };
  if (editingScheduleId) {
    await updateDoc(doc(db, "students", currentSid, "schedule", editingScheduleId), { ...base, reminded: false });
    editingScheduleId = null;
    $("sc-save-btn").textContent = "登録";
  } else {
    await addDoc(collection(db, "students", currentSid, "schedule"), { ...base, reminded: false, createdAt: serverTimestamp() });
  }
  if (zoomUrl) store.set(ZOOM_KEY, zoomUrl);
  e.target.reset();
  $("sc-zoom").value = zoomUrl; // 次回も同じZoom URLを使えるよう、リセット後も残す
  $("schedule-modal").hidden = true;
});

/* ---------- 予定（生徒・保護者・チューター誰でも追加可） ---------- */
// カレンダー下の一覧に出す模試（期限の日に表示）
function mockFeedItemHTML(r) {
  const def = mockDef(r.mockId);
  if (!def) return "";
  const st = r.status ?? "assigned";
  const late = st === "assigned" && r.dueDate && r.dueDate < today();
  const s = st === "graded" ? mockStats(def, r.scores) : null;
  const web = isWeb(r);
  const label = role === "student"
    ? ({ assigned: "模試を開いて解く", started: web ? "解答画面を開く" : "模試を開く", graded: "結果を見る" }[st] ?? "模試を開く")
    : (st === "graded" ? "結果を見る" : "模試を開く");
  return `
    <article class="item feed-mock st-${st}">
      <p class="plan-line"><span class="date mock">模試の期限</span><span class="plan-line-text">${esc(def.title)}</span></p>
      <p class="feed-mock-meta">
        <span class="status-chip ${st}${late ? " late" : ""}">${late ? "期限切れ" : MOCK_STATUS[st]}</span>
        <span>${esc(def.scope)}・${def.minutes}分${web ? "・ウェブでマーク" : "・紙に記述"}</span>
        ${s ? `<b class="feed-mock-score">${s.got}/${s.max}点（${pct(s.got, s.max)}%）</b>` : ""}
      </p>
      ${r.memo ? `<p>${esc(r.memo)}</p>` : ""}
      <div class="actions"><button class="small filled" data-feed-mock="${esc(r.id)}">${label}</button></div>
    </article>`;
}
function planItemHTML(p) {
  return `
    <article class="item">
      <p class="plan-line"><span class="date">予定${p.time ? " " + p.time : ""}</span><span class="plan-line-text">${esc(p.title)}</span></p>
      ${p.memo ? `<p>${esc(p.memo)}</p>` : ""}
      ${p.authorRole === role ? `<div class="actions">
        <button class="small outline" data-plan-edit="${esc(p.id)}">編集</button>
        <button class="small outline danger" data-plan-del="${esc(p.id)}">削除</button>
      </div>` : ""}
    </article>`;
}
let editingPlanId = null;
function startEditPlan(p) {
  editingPlanId = p.id;
  $("pl-title").value = p.title ?? ""; $("pl-date").value = p.date ?? "";
  $("pl-time").value = p.time ?? ""; $("pl-memo").value = p.memo ?? "";
  $("pl-save-btn").textContent = "更新";
  $("plan-modal").hidden = false;
}
$("plan-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const base = { title: $("pl-title").value.trim(), date: $("pl-date").value, time: $("pl-time").value, memo: $("pl-memo").value.trim() };
  if (editingPlanId) {
    await updateDoc(doc(db, "students", currentSid, "plans", editingPlanId), base);
    editingPlanId = null;
    $("pl-save-btn").textContent = "追加";
  } else {
    await addDoc(collection(db, "students", currentSid, "plans"), { ...base, authorRole: role, createdAt: serverTimestamp() });
  }
  e.target.reset();
  $("plan-modal").hidden = true;
});

// 指導・模試・毎週テストが変わったときも「今日やること」を描き直す
function renderTodayCard() { renderHwTab(); }

/* ---------- カレンダー下：日付別フィード（宿題・指導予定・指導記録・予定を統合、新しい日付が上） ---------- */
// カレンダーの下の宿題：1行だけ。押すと宿題タブのその宿題へ
function feedHwRowHTML(r) {
  const pct = hwProgress(r), done = pct >= 100;
  return `<button type="button" class="feed-hw${done ? " done" : ""}" data-goto-hw="${esc(r.id)}">
    <span class="feed-hw-tag">${done ? "できた" : "宿題"}</span>${subjectChip(r.subject)}<span class="feed-hw-t">${esc(r.title)}</span><span class="feed-hw-p">${pct}%</span><span class="feed-hw-go" aria-hidden="true">›</span></button>`;
}
function renderCalendarFeed() {
  const monthPrefix = `${calState.main.getFullYear()}-${String(calState.main.getMonth() + 1).padStart(2, "0")}`;
  const dateMap = {};
  const ensure = (date) => (dateMap[date] ??= { hw: [], lesson: [], sched: [], plan: [], mock: [] });
  // 宿題は宿題タブにまとめる。ここには「今日・明日が期限」の分だけを1行で出す
  const tmr = addDays(today(), 1), hwNear = (d) => d === today() || d === tmr;
  homework.forEach(h => { if (hwNear(h.dueDate)) ensure(h.dueDate).hw.push(h); });
  lessons.forEach(l => { if (l.date?.startsWith(monthPrefix)) ensure(l.date).lesson.push(l); });
  schedule.forEach(s => { if (s.date?.startsWith(monthPrefix)) ensure(s.date).sched.push(s); });
  plans.forEach(p => { if (p.date?.startsWith(monthPrefix)) ensure(p.date).plan.push(p); });
  mocks.forEach(m => { if (m.dueDate?.startsWith(monthPrefix)) ensure(m.dueDate).mock.push(m); });
  // 今月を見ているときは、月をまたいだすぐ先（7日分）の予定も出す
  if (today().startsWith(monthPrefix)) {
    const lim = addDays(today(), 7), inNext = (d) => d && !d.startsWith(monthPrefix) && d > today() && d <= lim;
    schedule.forEach(x => { if (inNext(x.date)) ensure(x.date).sched.push(x); });
    plans.forEach(x => { if (inNext(x.date)) ensure(x.date).plan.push(x); });
    mocks.forEach(m => { if (inNext(m.dueDate)) ensure(m.dueDate).mock.push(m); });
  }
  const t = today();
  const upcoming = Object.keys(dateMap).filter(d => d >= t).sort();
  const past = Object.keys(dateMap).filter(d => d < t).sort((a, b) => b.localeCompare(a));
  const group = (date) => {
    const { hw, lesson, sched, plan, mock } = dateMap[date];
    return `<div class="feed-date-group">
      <h4 class="feed-date-heading">${date === t ? "今日・" : date === addDays(t, 1) ? "明日・" : ""}${fmtDateLong(date)}</h4>
      ${mock.map(mockFeedItemHTML).join("")}
      ${sched.map(scheduleItemHTML).join("")}
      ${lesson.map(lessonItemHTML).join("")}
      ${hw.map(feedHwRowHTML).join("")}
      ${plan.map(planItemHTML).join("")}
    </div>`;
  };
  $("calendar-feed").innerHTML = (upcoming.length || past.length)
    ? `${upcoming.length ? `<p class="feed-section">これからの予定</p>${upcoming.map(group).join("")}` : ""}
       ${past.length ? `<details class="feed-past"><summary>これまでの記録（${past.length}日分）</summary>${past.map(group).join("")}</details>` : ""}`
    : `<div class="empty">この月の予定・記録はまだありません。</div>`;
  renderTodayCard();
}
// data: URLへの直接ナビゲーションはブラウザ（特にChrome）にブロックされることがあるため、
// 一度Blobに変換してからblob: URLで開く
async function openDataUrlAsBlob(dataUrl) {
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank");
    if (!win) alert("ポップアップがブロックされました。ブラウザの設定でこのサイトのポップアップを許可してください。");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch {
    alert("PDFを開けませんでした。");
  }
}
async function handleHomeworkFeedClick(e) {
  const gh = e.target.closest("[data-goto-hw]");
  if (gh) {
    $("day-modal").hidden = true;
    document.querySelector('.tabs [data-tab="homework"]').click();
    setTimeout(() => {
      const find = () => document.querySelector(`#hw-list [data-hw-card="${CSS.escape(gh.dataset.gotoHw)}"]`);
      // 科目別で別の教科に絞っているときは「すべて」に戻す
      if (!find() && hwSubject !== "all") { hwSubject = "all"; renderHwTab(); }
      let card = find();
      // たたんだ中にあるときは、外側も開く
      for (let d = card; d; d = d.parentElement?.closest("details")) if (d.tagName === "DETAILS") d.open = true;
      card ??= $("hw-list");
      card?.scrollIntoView({ block: "center", behavior: "smooth" });
      card?.classList.add("flash"); setTimeout(() => card?.classList.remove("flash"), 1600);
    }, 60);
    return;
  }
  const fm = e.target.closest("[data-feed-mock]");
  if (fm) {
    const r = mocks.find(m => m.id === fm.dataset.feedMock);
    $("day-modal").hidden = true;
    if (r && role === "student" && r.status === "started" && isWeb(r)) { openExam(r.id); return; }
    mockOpen.add(fm.dataset.feedMock);
    document.querySelector('.tabs [data-tab="mock"]').click();
    renderMocks();
    requestAnimationFrame(() => {
      const card = document.getElementById("mock-card-" + fm.dataset.feedMock);
      card?.scrollIntoView({ block: "center", behavior: "smooth" });
      card?.classList.add("flash");
      setTimeout(() => card?.classList.remove("flash"), 1600);
    });
    return;
  }
  const pdfLink = e.target.closest(".pdf-open-link");
  if (pdfLink) { e.preventDefault(); openDataUrlAsBlob(pdfLink.getAttribute("href")); return; }
  const detailBtn = e.target.closest("[data-detail-toggle]");
  if (detailBtn) {
    const wrap = detailBtn.closest("article").querySelector("[data-detail-wrap]");
    const open = wrap.classList.toggle("open");
    detailBtn.textContent = open ? "閉じる" : "詳細";
    return;
  }
  const t = e.target.closest("[data-toggle]"), a = e.target.closest("[data-ask]"), d = e.target.closest("[data-del]");
  const p = e.target.closest("[data-photo]"), pg = e.target.closest("[data-count-toggle]");
  const ttb = e.target.closest("[data-tt-board]"), ttt = e.target.closest("[data-tt-toggle]");
  const scd = e.target.closest("[data-sc-del]");
  const hwRef = (id) => doc(db, "students", currentSid, "homework", id);
  if (t) await updateDoc(hwRef(t.dataset.toggle), { done: t.dataset.done !== "1", doneAt: serverTimestamp() });
  else if (a) { const q = prompt("先生への質問を入力してください"); if (q) await updateDoc(hwRef(a.dataset.ask), { question: q }); }
  else if (d && confirm("この宿題を削除しますか？")) {
    // 模試の宿題：まだ受けていなければ模試も消す。受けたあとは、結果を模試タブに残す
    const m = hwMock(homework.find(h => h.id === d.dataset.del));
    await deleteDoc(hwRef(d.dataset.del));
    if (m && (m.status ?? "assigned") === "assigned") await deleteDoc(mockRef(m.id));
  }
  else if (p) document.querySelector(`[data-photo-input="${p.dataset.photo}"]`).click();
  else if (ttb) { const r = homework.find(h => h.id === ttb.dataset.ttBoard); if (r) openTab(ttBoardURL(r)); }
  else if (ttt) {
    const on = !ttt.classList.contains("on");
    setBoardHw(homework.find(h => h.id === ttt.dataset.ttToggle), ttt.dataset.prob, on);
    await updateDoc(hwRef(ttt.dataset.ttToggle), { cleared: on ? arrayUnion(ttt.dataset.prob) : arrayRemove(ttt.dataset.prob) });
  }
  else if (pg) {
    const count = Number(pg.dataset.count);
    const op = pg.classList.contains("on") ? arrayRemove(count) : arrayUnion(count);
    await updateDoc(hwRef(pg.dataset.countToggle), { clearedCounts: op });
  } else if (scd && confirm("この指導予定を削除しますか？")) {
    await deleteDoc(doc(db, "students", currentSid, "schedule", scd.dataset.scDel));
  }
  const pld = e.target.closest("[data-plan-del]");
  if (pld && confirm("この予定を削除しますか？")) {
    await deleteDoc(doc(db, "students", currentSid, "plans", pld.dataset.planDel));
  }
  const ple = e.target.closest("[data-plan-edit]");
  if (ple) { const p = plans.find(x => x.id === ple.dataset.planEdit); if (p) startEditPlan(p); }
  const ro = e.target.closest("[data-row-open]");
  if (ro) { const d = ro.closest("details"); d.open = !d.open; return; }
  const hwd = e.target.closest("[data-hw-daily]");
  if (hwd) { $("day-modal").hidden = true; DAILY_HW[hwd.dataset.hwDaily]?.open(); return; }
  const ws = e.target.closest("[data-wt-start]");
  if (ws) { $("day-modal").hidden = true; return wtStart(ws.dataset.wtStart); }
  const wv = e.target.closest("[data-wt-view]");
  if (wv) { $("day-modal").hidden = true; return wtView(wv.dataset.wtView); }
  const hwe = e.target.closest("[data-hw-edit]");
  if (hwe) { const h = homework.find(x => x.id === hwe.dataset.hwEdit); if (h) startEditHomework(h); }
  const le = e.target.closest("[data-lesson-edit]");
  if (le) { const l = lessons.find(x => x.id === le.dataset.lessonEdit); if (l) startEditLesson(l); }
  const sce = e.target.closest("[data-sc-edit]");
  if (sce) { const s = schedule.find(x => x.id === sce.dataset.scEdit); if (s) startEditSchedule(s); }
}
async function handleHomeworkFeedChange(e) {
  const input = e.target.closest("[data-photo-input]");
  if (!input || !input.files.length) return;
  const urls = (await Promise.all([...input.files].map(f => fileToDataUrl(f).catch(() => "")))).filter(Boolean);
  if (urls.length) await updateDoc(doc(db, "students", currentSid, "homework", input.dataset.photoInput), { photos: arrayUnion(...urls) });
}
$("calendar-feed").addEventListener("click", handleHomeworkFeedClick);
$("hw-list").addEventListener("click", handleHomeworkFeedClick);
$("hw-list").addEventListener("change", handleHomeworkFeedChange);
$("calendar-feed").addEventListener("change", handleHomeworkFeedChange);
$("day-modal-body").addEventListener("click", handleHomeworkFeedClick);
$("day-modal-body").addEventListener("change", handleHomeworkFeedChange);

/* ---------- 月謝 ---------- */
const fmtMD = (s) => { if (!s) return ""; const [, m, d] = s.split("-"); return `${Number(m)}/${Number(d)}`; };
let tuitionDates = [];
function renderTuitionChips() {
  $("tu-date-chips").innerHTML = tuitionDates.slice().sort().map(d =>
    `<span class="tuition-chip">${fmtMD(d)}<button type="button" data-remove-date="${d}">×</button></span>`
  ).join("");
}
$("tu-date-add").addEventListener("click", () => {
  const v = $("tu-date-input").value;
  if (v && !tuitionDates.includes(v)) { tuitionDates.push(v); renderTuitionChips(); }
  $("tu-date-input").value = "";
});
$("tu-date-chips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-remove-date]");
  if (b) { tuitionDates = tuitionDates.filter(d => d !== b.dataset.removeDate); renderTuitionChips(); }
});
$("tuition-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!tuitionDates.length) return alert("対象日を1つ以上追加してください。");
  await addDoc(collection(db, "students", currentSid, "tuition"), {
    dates: tuitionDates.slice().sort(), amount: Number($("tu-amount").value),
    paid: false, createdAt: serverTimestamp()
  });
  tuitionDates = []; renderTuitionChips();
  e.target.reset();
});
function renderTuitionSummary() {
  const byMonth = {};
  tuition.forEach(t => {
    const dates = t.dates ?? [];
    const share = Number(t.amount || 0) / (dates.length || 1);
    dates.forEach(d => {
      const ym = d.slice(0, 7);
      if (!ym) return;
      byMonth[ym] ??= { paid: 0, unpaid: 0 };
      byMonth[ym][t.paid ? "paid" : "unpaid"] += share;
    });
  });
  const months = Object.keys(byMonth).sort().slice(-6);
  $("tuition-summary-card").hidden = months.length === 0;
  const maxTotal = Math.max(1, ...months.map(m => byMonth[m].paid + byMonth[m].unpaid));
  $("tuition-summary").innerHTML = months.map(m => {
    const { paid, unpaid } = byMonth[m];
    const [y, mo] = m.split("-");
    const pW = Math.round(paid / maxTotal * 100);
    const uW = Math.round(unpaid / maxTotal * 100);
    return `<div class="month-bar-row">
      <span class="month-bar-label"><small>${y}年</small>${Number(mo)}月</span>
      <div class="month-bar-track">
        <div class="month-bar-fill paid" style="width:${pW}%"></div>
        <div class="month-bar-fill unpaid" style="width:${uW}%;left:${pW}%"></div>
      </div>
      <span class="month-bar-val">${Math.round(paid + unpaid).toLocaleString()}<small>円</small></span>
    </div>`;
  }).join("");
}
function renderTuition() {
  renderTuitionSummary();
  $("tuition-list").innerHTML = tuition.length ? tuition.map(t => `
    <article class="item">
      <div class="meta">
        <span class="date">${(t.dates ?? []).map(fmtMD).join(" ")}</span>
        <span class="badge ${t.paid ? "done" : ""}">${t.paid ? "振込確認済み" : "未確認"}</span>
      </div>
      <p class="score">${Number(t.amount).toLocaleString()}<small>円</small></p>
      ${role === "tutor" ? `<div class="actions">
        <button class="small outline" data-tuition-toggle="${esc(t.id)}" data-paid="${t.paid ? 1 : 0}">
          ${t.paid ? "未確認に戻す" : "振込確認"}</button>
        <button class="small outline danger" data-tuition-del="${esc(t.id)}">削除</button>
      </div>` : ""}
    </article>`).join("") : `<div class="empty">まだ月謝の登録がありません。</div>`;
}
$("tuition-list").addEventListener("click", async (e) => {
  const t = e.target.closest("[data-tuition-toggle]"), d = e.target.closest("[data-tuition-del]");
  if (t) await updateDoc(doc(db, "students", currentSid, "tuition", t.dataset.tuitionToggle), { paid: t.dataset.paid !== "1" });
  else if (d && confirm("この月謝の記録を削除しますか？")) await deleteDoc(doc(db, "students", currentSid, "tuition", d.dataset.tuitionDel));
});

/* ---------- カレンダー（宿題・指導記録・指導予定を統合） ---------- */
const calState = { main: new Date() };
document.querySelectorAll("[data-cal]").forEach(btn => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.cal;
    calState[key].setDate(1);   // 31日などに月を動かすと、次の月を飛ばしてしまうので、先に1日にする
    calState[key].setMonth(calState[key].getMonth() + Number(btn.dataset.nav));
    renderCalendars();
    if (key === "main") renderCalendarFeed();
  });
});
function buildCalendar(baseDate, marksByDate) {
  const y = baseDate.getFullYear(), m = baseDate.getMonth();
  const first = new Date(y, m, 1), startWeekday = first.getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push("");
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  const weekLabels = ["日", "月", "火", "水", "木", "金", "土"];
  let html = weekLabels.map(w => `<div class="cal-dow">${w}</div>`).join("");
  const isoOf = (d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const sameMark = (a, b) => a && b && a.kind === "plan" && b.kind === "plan" && a.text === b.text;
  html += cells.map((d, idx) => {
    if (!d) return `<div class="cal-cell empty"></div>`;
    const iso = isoOf(d);
    const marks = marksByDate[iso] ?? [];
    const shown = marks.slice(0, 2);
    const extra = marks.length - shown.length;
    const isToday = iso === today();
    const weekday = idx % 7;
    const prevMarks = weekday > 0 && d > 1 ? (marksByDate[isoOf(d - 1)] ?? []) : null;
    const nextMarks = weekday < 6 && d < daysInMonth ? (marksByDate[isoOf(d + 1)] ?? []) : null;
    // 今日の英単語を（直しまで）やり切った日は、マスを薄い黄色にする
    // 今日の数学ⅠAをやり切った日は、マスの下に線を引く（色だけに頼らず形でも分かるように）
    // 英語（英単語・英文法・英文解釈・英語長文）のどれかを終えた日は黄、数学（ⅠA・ⅡB・ⅢC・難関大）のどれかは青
    const doneOn = (subj) => Object.values(DAILY_HW).filter(d => d.subject === subj && d.days?.()?.[iso]?.done).map(d => d.name);
    const vList = doneOn("english"), mList = doneOn("math"), vdone = vList.length > 0, mdone = mList.length > 0;
    const tip = [...vList, ...mList].map(x => `${x} 完了`).join("・");
    return `<div class="cal-cell${isToday ? " today" : ""}${vdone ? " vocab-done" : ""}${mdone ? " math-done" : ""}" data-date="${iso}"${tip ? ` title="${tip}"` : ""}>
      <span class="cal-day">${d}</span>
      <span class="cal-pills">${shown.map((k, i) => {
        const joinLeft = sameMark(k, prevMarks?.[i]);
        const joinRight = sameMark(k, nextMarks?.[i]);
        const cls = ["pill", k.kind, joinLeft ? "join-left" : "", joinRight ? "join-right" : ""].filter(Boolean).join(" ");
        return `<span class="${cls}">${esc(k.text)}</span>`;
      }).join("")}${extra > 0 ? `<span class="pill more">+${extra}</span>` : ""}</span>
    </div>`;
  }).join("");
  return html;
}
function renderCalendars() {
  const raw = {};
  const add = (date, kind, text) => { if (!date) return; (raw[date] ??= []).push({ kind, text }); };
  homework.forEach(h => add(h.dueDate, "due", "期限"));
  if (currentSid) wtTodo().forEach(w => { if (!w.done && !w.mock) add(w.due, "due", "期限"); });
  const mw = wtMockWeek(); if (currentSid && wtSubjs("mock").some(s => wtFind(mw, s, "mock")?.phase !== "done")) add(wtDue(mw), "mock", "模試");
  lessons.forEach(l => add(l.date, "lesson", "指導日"));
  schedule.forEach(s => add(s.date, "lesson", s.time || "指導日"));
  plans.forEach(p => add(p.date, "plan", p.title || "予定"));
  if (role === "tutor") tuition.forEach(t => (t.dates ?? []).forEach(d => add(d, "tuition", "月謝")));
  mocks.forEach(m => { if (m.status !== "graded" && !mockHw(m.id)) add(m.dueDate, "mock", "模試"); });
  const marks = {};
  Object.entries(raw).forEach(([date, list]) => {
    const dueCount = list.filter(k => k.kind === "due").length;
    const tuitionCount = list.filter(k => k.kind === "tuition").length;
    const merged = list.filter(k => k.kind === "lesson" || k.kind === "plan" || k.kind === "mock");
    if (dueCount) merged.unshift({ kind: "due", text: dueCount > 1 ? `期限${dueCount}` : "期限" });
    if (tuitionCount) merged.push({ kind: "tuition", text: "月謝" });
    marks[date] = merged;
  });
  $("calendar").innerHTML = buildCalendar(calState.main, marks);
  const label = (d) => `${d.getFullYear()}年 ${d.getMonth() + 1}月`;
  $("cal-title").textContent = label(calState.main);
  if (!initialScrollDone) { initialScrollDone = true; scrollTodayIntoView("calendar"); }
}
let initialScrollDone = false;

/* ---------- 日付の詳細モーダル ---------- */
const weekdayJP = ["日", "月", "火", "水", "木", "金", "土"];
function fmtDateLong(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${m}月${d}日（${weekdayJP[new Date(y, m - 1, d).getDay()]}）`;
}
let dayModalIso = null;
function openDayModal(iso) {
  dayModalIso = iso;
  $("day-modal-title").textContent = fmtDateLong(iso);
  const daySchedule = schedule.filter(s => s.date === iso);
  const dayLessons = lessons.filter(l => l.date === iso);
  const dayHomework = homework.filter(h => h.dueDate === iso);
  const dayTuition = tuition.filter(t => (t.dates ?? []).includes(iso));
  const sections = [];
  const dayWt = currentSid ? wtTodo().filter(w => w.due === iso) : [];
  if (dayWt.length) sections.push(`<div class="modal-section"><h4 class="modal-sub">テストのしめきり</h4><div class="todo-list">${dayWt.map(w => todoRowHTML(w)).join("")}</div></div>`);

  // まだ始まっていない月一模試は、期間だけ知らせる
  if (currentSid && !dayWt.length && iso === wtDue(wtMockWeek()) && wtSubjs("mock").length) sections.push(`<div class="modal-section"><h4 class="modal-sub">月一模試のしめきり</h4><p class="mock-note">期間 ${wtMockSpan(wtMockWeek())}。模試タブから受けられます。</p></div>`);

  // 毎日の学習：その日に終えたもの（カレンダーの黄・青の色の中身）
  const doneDaily = Object.values(DAILY_HW).map(d => ({ d, day: d.days?.()?.[iso] })).filter(x => x.day?.done);
  if (doneDaily.length) {
    sections.push(`<div class="modal-section"><h4 class="modal-sub">毎日の学習（完了）</h4>
      <ul class="day-done">${doneDaily.map(({ d, day }) => `<li class="${d.subject}">${ICON_CHECK}<span>${esc(d.name.replace(/^今日の/, ""))}</span>${day.total && day.first != null ? `<small>1回目 ${day.first}/${day.total}</small>` : ""}</li>`).join("")}</ul>
    </div>`);
  }
  // 指導：まだ来ていない日は「指導予定」、終わった日（記録あり）は「指導記録」
  if (daySchedule.length || dayLessons.length) {
    const subTitle = dayLessons.length && !daySchedule.length ? "指導記録" : dayLessons.length ? "指導予定・記録" : iso < today() ? "指導日" : "指導予定";
    sections.push(`<div class="modal-section"><h4 class="modal-sub">${subTitle}</h4>
      ${daySchedule.map(s => `<div class="item">
        <div class="meta"><span class="date">${esc(s.time || "時間未設定")}</span></div>
        ${s.memo ? `<p>${esc(s.memo)}</p>` : ""}
        <p class="lesson-links">${s.zoomUrl ? `<a href="${esc(s.zoomUrl)}" target="_blank" rel="noopener" class="zoom-btn">ZOOMで参加</a>` : ""}${boardBtnHTML("ノビボードを開く")}</p>
      </div>`).join("")}
      ${dayLessons.map(l => `<div class="item">
        <div class="meta">${subjectChip(l.subject)}</div>
        ${l.range ? `<h4>${esc(l.range)}</h4>` : ""}
        ${l.notes ? `<p>${esc(l.notes)}</p>` : ""}
      </div>`).join("")}
    </div>`);
  }
  if (dayHomework.length) {
    sections.push(`<div class="modal-section"><h4 class="modal-sub">宿題期限</h4>
      ${dayHomework.map(h => `<details class="modal-hw-item">
        <summary>${subjectChip(h.subject)}<span class="modal-hw-title">${esc(h.title)}</span>${hwBadge(h)}</summary>
        ${homeworkItemHTML(h)}
      </details>`).join("")}
    </div>`);
  }
  if (role === "tutor" && dayTuition.length) {
    sections.push(`<div class="modal-section"><h4 class="modal-sub">月謝</h4>
      ${dayTuition.map(t => `<div class="item">
        <p class="score">${Number(t.amount).toLocaleString()}<small>円</small></p>
        <span class="badge ${t.paid ? "done" : ""}">${t.paid ? "振込確認済み" : "未確認"}</span>
      </div>`).join("")}
    </div>`);
  }
  const dayMocks = mocks.filter(m => m.dueDate === iso && !mockHw(m.id));
  if (dayMocks.length) {
    sections.push(`<div class="modal-section"><h4 class="modal-sub">模試の期限</h4>${dayMocks.map(m => `<div class="item">
      <h4>${esc(mockDef(m.mockId)?.title ?? "模試")}</h4><span class="status-chip ${m.status}">${MOCK_STATUS[m.status] ?? ""}</span>
      <div class="actions"><button class="small filled" data-feed-mock="${esc(m.id)}">模試を開く</button></div></div>`).join("")}</div>`);
  }
  const dayPlans = plans.filter(p => p.date === iso);
  if (dayPlans.length) {
    sections.push(`<div class="modal-section"><h4 class="modal-sub">予定</h4>${dayPlans.map(planItemHTML).join("")}</div>`);
  }
  $("day-modal-body").innerHTML = sections.length ? sections.join("") : `<div class="empty">この日の予定はありません。</div>`;
  $("day-modal").hidden = false;
}
function handleCalClick(e) {
  const cell = e.target.closest("[data-date]");
  if (cell) openDayModal(cell.dataset.date);
}
$("calendar").addEventListener("click", handleCalClick);
$("day-modal-close").addEventListener("click", () => { $("day-modal").hidden = true; });
$("day-modal").addEventListener("click", (e) => { if (e.target.id === "day-modal") $("day-modal").hidden = true; });

/* ---------- カレンダーの登録フォーム用モーダル（宿題を出す／指導予定／指導記録／予定を追加） ---------- */
// 「宿題を出す」などで新しく開くときは、前に「編集」で開いたまま閉じた内容を消す（前の記録を上書きしないように）
function resetEditForm(id) {
  if (id === "hw-modal" && editingHwId != null) {
    editingHwId = null; hwLockMock(null); $("hw-form").reset(); $("h-type").dispatchEvent(new Event("change")); $("h-save-btn").textContent = "追加"; $("h-pdf-current").hidden = true;
    $("h-type").dispatchEvent(new Event("change"));
  }
  if (id === "lesson-modal" && editingLessonId != null) { editingLessonId = null; $("lesson-form").reset(); $("l-date").value = today(); $("l-save-btn").textContent = "保存"; }
  if (id === "schedule-modal" && editingScheduleId != null) { editingScheduleId = null; $("schedule-form").reset(); $("sc-save-btn").textContent = "登録"; }
  if (id === "plan-modal" && editingPlanId != null) { editingPlanId = null; $("plan-form").reset(); $("pl-save-btn").textContent = "追加"; }
}
document.querySelectorAll("[data-open-modal]").forEach(btn => {
  btn.addEventListener("click", () => { resetEditForm(btn.dataset.openModal); $(btn.dataset.openModal).hidden = false; });
});
document.querySelectorAll("[data-modal-close]").forEach(btn => {
  btn.addEventListener("click", () => { $(btn.dataset.modalClose).hidden = true; });
});
["hw-modal", "schedule-modal", "lesson-modal", "plan-modal", "mock-modal", "mock-grade-modal", "mock-result-modal", "mock-photo-modal"].forEach(id => {
  $(id).addEventListener("click", (e) => { if (e.target.id === id) $(id).hidden = true; });
});

/* ---------- 写真の縮小（連絡・宿題・模試の提出で使う） ---------- */
function fileToDataUrl(file, maxSize = 480, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const img = new Image(); const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject; img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
/* ---------- 模試（実力テスト：出題 → 受験 → 提出 → 採点 → 弱点分析） ---------- */
// 共通テスト型（kyotsu）は、大問1つずつでも出せるように「第2問だけ」などのテストを自動で足す。
// base＝元のテスト、sec＝大問の番号。問題・正解・解説・PDF は元のものを使う
const MOCKS_ALL = MOCKS.flatMap(m => !m.kyotsu ? [m] : [m, ...m.secMinutes.map((min, i) => {
  const items = m.items.filter(it => it.id.startsWith(`${i + 1}-`));
  return { ...m, id: `${m.id}-s${i + 1}`, base: m.id, sec: i, title: `${m.title} 第${i + 1}問だけ`, scope: m.secScope[i], minutes: min, items, total: items.reduce((a, it) => a + it.pts, 0) };
})]);
const mockDef = (id) => MOCKS_ALL.find(m => m.id === id);
const mockBase = (def) => def.base ?? def.id;   // 正解・解説・PDF を探すときの id
const mockOptionsHTML = (list) => { const o = (m) => `<option value="${m.id}">${esc(m.title)}</option>`;
  return `<optgroup label="共通テスト型">${list.filter(m => m.kyotsu).map(o).join("")}</optgroup><optgroup label="実力テスト">${list.filter(m => !m.kyotsu).map(o).join("")}</optgroup>`; };
const MOCK_STATUS = { assigned: "未受験", started: "受験中", submitted: "採点待ち", grading: "採点中", graded: "採点済み" };
const mockRef = (id) => doc(db, "students", currentSid, "mocks", id);
let mockTimer = null;

$("mk-test").innerHTML = mockOptionsHTML(MOCKS_ALL);
$("h-mk-test").innerHTML = mockOptionsHTML(MOCKS_ALL.filter(m => m.web));
function showMockInfo() {
  const m = mockDef($("mk-test").value);
  $("mk-test-info").textContent = m ? `${m.scope}／${m.minutes}分／${m.items.length}問・${m.total}点` : "";
  // ウェブ（マーク）用のデータがないテストは紙だけ
  const webOpt = $("mk-mode").querySelector('option[value="web"]');
  webOpt.disabled = !m?.web;
  webOpt.textContent = m?.web ? "ウェブでマークする（提出するとすぐ自動採点）" : "ウェブでマークする（このテストはまだ準備中）";
  if (!m?.web) $("mk-mode").value = "paper";
}
$("mk-test").addEventListener("change", showMockInfo);
showMockInfo();
$("mk-due").value = today();

// 出す／編集する（編集はチューターのみ）
let editingMockId = null;
function setMockFormMode(r) {
  editingMockId = r?.id ?? null;
  const st = r?.status ?? "assigned";
  $("mock-modal-title").textContent = r ? "模試を編集" : "模試を出す";
  $("mk-save-btn").textContent = r ? "更新" : "出す";
  $("mk-test").value = r?.mockId ?? MOCKS[0].id;
  $("mk-mode").value = r?.mode ?? (mockDef($("mk-test").value)?.web ? "web" : "paper");
  $("mk-due").value = r?.dueDate ?? today();
  $("mk-memo").value = r?.memo ?? "";
  $("mk-reset").checked = false;
  // 受験が始まったあとはテストを変えられない（変えるときは「受験前の状態に戻す」）
  $("mk-reset-wrap").hidden = !r || st === "assigned";
  $("mk-status-text").textContent = r && st !== "assigned" ? `いまの状態：${MOCK_STATUS[st]}。テストを変えるには「受験前の状態に戻す」にチェックを入れてください。` : "";
  $("mk-test").disabled = !!r && st !== "assigned";
  $("mk-mode").disabled = !!r && st !== "assigned";
  showMockInfo();
}
$("mock-add-btn")?.addEventListener("click", () => setMockFormMode(null));
$("mk-reset")?.addEventListener("change", () => {
  const r = mocks.find(m => m.id === editingMockId);
  $("mk-test").disabled = !$("mk-reset").checked && (r?.status ?? "assigned") !== "assigned";
  $("mk-mode").disabled = $("mk-test").disabled;
});
function startEditMock(r) {
  setMockFormMode(r);
  $("mock-modal").hidden = false;
}
async function deleteMockPhotos(id) {
  const ph = await getDocs(collection(db, "students", currentSid, "mocks", id, "photos"));
  await Promise.all(ph.docs.map(d => deleteDoc(d.ref)));
}
$("mock-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentSid) return alert("先に生徒を選んでください。");
  const base = { mockId: $("mk-test").value, mode: $("mk-mode").value, dueDate: $("mk-due").value, memo: $("mk-memo").value.trim() };
  try {
    if (editingMockId) {
      const r = mocks.find(m => m.id === editingMockId);
      const reset = $("mk-reset").checked;
      if (reset && !confirm("タイマー・提出写真・採点を消して、受験前の状態に戻します。よろしいですか？")) return;
      const data = { dueDate: base.dueDate, memo: base.memo };
      if (reset || (r?.status ?? "assigned") === "assigned") { data.mockId = base.mockId; data.mode = base.mode; }
      if (reset) {
        await deleteMockPhotos(editingMockId);
        Object.assign(data, { status: "assigned", scores: {}, answers: {}, photoCount: 0, startedAt: null, submittedAt: null, gradedAt: null });
        try { localStorage.removeItem("tnote.examAns." + editingMockId); } catch {}
        try { sessionStorage.removeItem("tnote.mockTimeUp." + editingMockId); } catch {}
      }
      await updateDoc(mockRef(editingMockId), data);
      // 宿題として出した模試なら、宿題のほうも合わせる
      const hw = mockHw(editingMockId);
      if (hw) {
        const nd = mockDef(data.mockId ?? hw.mockId), od = mockDef(hw.mockId);
        await updateDoc(doc(db, "students", currentSid, "homework", hw.id), { dueDate: data.dueDate, detail: data.memo, mockId: nd.id, subject: nd.subject === "english" ? "english" : "math",
          ...(hw.title === od?.title ? { title: nd.title } : {}), ...(reset ? { done: false } : {}) });
      }
    } else {
      await addDoc(collection(db, "students", currentSid, "mocks"), {
        ...base, status: "assigned", scores: {}, photoCount: 0, createdAt: serverTimestamp()
      });
    }
  } catch (err) {
    return alert("保存できませんでした（" + (err?.message ?? err) + "）");
  }
  setMockFormMode(null);
  $("mock-modal").hidden = true;
});

// 得点の集計：採点済みの問題だけで率を出す
function mockStats(def, scores) {
  const group = (key) => {
    const out = {};
    def.items.forEach(it => {
      const g = (out[it[key]] ??= { got: 0, max: 0, all: 0, n: 0 });
      g.all += it.pts;
      const v = scores?.[it.id];
      if (v === undefined || v === null || v === "") return;
      g.got += Number(v); g.max += it.pts; g.n++;
    });
    return out;
  };
  const graded = def.items.filter(it => scores?.[it.id] !== undefined && scores?.[it.id] !== null && scores?.[it.id] !== "");
  const got = graded.reduce((s, it) => s + Number(scores[it.id]), 0);
  const max = graded.reduce((s, it) => s + it.pts, 0);
  // 弱点：分野＋内容ごとの得点率が低い順
  const tags = {};
  graded.forEach(it => {
    const k = `${it.field}｜${it.tag}`;
    const t = (tags[k] ??= { field: it.field, tag: it.tag, got: 0, max: 0, items: [] });
    t.got += Number(scores[it.id]); t.max += it.pts; t.items.push(it);
  });
  const weak = Object.values(tags).filter(t => Math.round(t.got / t.max * 100) < 60).sort((a, b) => a.got / a.max - b.got / b.max);
  return { got, max, gradedCount: graded.length, fields: group("field"), levels: group("level"), weak };
}
// 表示する%（四捨五入）と色をそろえる
// 内容名から分野名の重なりを取る（例：語彙 ＋ 語彙-動詞 → 語彙：動詞）
const tagLabel = (field, tag) => {
  const t = String(tag ?? ""); const f = String(field ?? "");
  return t.startsWith(f + "-") ? `${f}：${t.slice(f.length + 1)}` : t.startsWith(f) ? t : `${f}：${t}`;
};
const rateClass = (r) => { const p = Math.round(r * 100); return p < 60 ? "low" : p < 80 ? "mid" : "high"; };
const pct = (got, max) => max ? Math.round(got / max * 100) : 0;
function rateBars(groups, order) {
  const keys = order ? order.filter(k => groups[k]) : Object.keys(groups);
  return `<div class="rate-bars">${keys.map(k => {
    const g = groups[k];
    if (!g.max) return `<div class="rate-row"><span class="rate-label">${esc(k)}</span><div class="rate-track"></div><span class="rate-val muted">未採点</span></div>`;
    const r = g.got / g.max;
    return `<div class="rate-row"><span class="rate-label">${esc(k)}</span>
      <div class="rate-track"><div class="rate-fill ${rateClass(r)}" style="width:${pct(g.got, g.max)}%"></div></div>
      <span class="rate-val">${pct(g.got, g.max)}%</span></div>`;
  }).join("")}</div>`;
}
// 正答率の円グラフ：中央に得点率、まわりに 正解／部分点／不正解 の問題数の割合
function donutHTML(def, scores, big) {
  let ok = 0, part = 0, ng = 0, got = 0, max = 0;
  def.items.forEach(it => {
    const v = scores?.[it.id];
    if (v === undefined || v === null || v === "") return;
    const n = Number(v); got += n; max += it.pts;
    if (n >= it.pts) ok++; else if (n > 0) part++; else ng++;
  });
  const total = ok + part + ng || 1, r = 42, c = 2 * Math.PI * r;
  let off = 0;
  const seg = (n, color) => {
    const len = c * n / total;
    const out = n ? `<circle cx="60" cy="60" r="${r}" fill="none" style="stroke:${color}" stroke-width="16"
      stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"/>` : "";
    off += len; return out;
  };
  const p = pct(got, max);
  return `<div class="donut-wrap${big ? " big" : ""}">
    <svg viewBox="0 0 120 120" class="donut" role="img" aria-label="正答率 ${p}%">
      <circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--line)" stroke-width="16"/>
      ${seg(ok, "var(--ok-mid)")}${seg(part, "var(--warn-mid)")}${seg(ng, "var(--err-mid)")}
      <text x="60" y="58" text-anchor="middle" font-size="22" font-weight="800" fill="var(--navy)">${p}%</text>
      <text x="60" y="76" text-anchor="middle" font-size="10" fill="var(--muted)">正答率</text>
    </svg>
    <div class="donut-legend">
      <p class="donut-score">${got}<small>点</small></p>
      <p><span class="lg ok"></span>正解 ${ok}問</p>
      ${part ? `<p><span class="lg part"></span>部分点 ${part}問</p>` : ""}
      <p><span class="lg ng"></span>不正解 ${ng}問</p>
    </div>
  </div>`;
}
function fmtElapsed(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}時間${m % 60}分` : `${m}分`;
}
function mockTimeLeft(r, def) {
  if (!r.startedAt) return "";
  const left = r.startedAt + def.minutes * 60000 - Date.now();
  if (left <= 0) return `<span class="timer over">時間切れ（${fmtElapsed(-left)}オーバー）</span>`;
  const mm = Math.floor(left / 60000), ss = Math.floor(left % 60000 / 1000);
  return `<span class="timer">残り ${mm}:${String(ss).padStart(2, "0")}</span>`;
}

const mockOpen = new Set();   // 「詳細」を開いている模試
// 模試全体の難易度：各問の難易度を配点で重みづけした平均
function mockLevel(def) {
  const W = { 基本: 1, 標準: 2, 応用: 3 };
  let sum = 0, pts = 0;
  def.items.forEach(it => { sum += (W[it.level] ?? 2) * it.pts; pts += it.pts; });
  const a = pts ? sum / pts : 2;
  return a < 1.6 ? "基本" : a < 2.2 ? "標準" : a < 2.5 ? "やや難" : "難";
}
function mockCardHTML(r) {
  const def = mockDef(r.mockId);
  if (!def) return "";
  const st = r.status ?? "assigned";
  const stats = mockStats(def, r.scores);
  const late = st === "assigned" && r.dueDate && r.dueDate < today();
  const afterSubmit = ["submitted", "grading", "graded"].includes(st);
  // 大問だけのテストは、まるごとの解答PDFを出すと、まだ解いていない大問の答えが見える。まるごとを提出したあとだけ出す（解説は「答案を見る」で読める）
  const canKey = role === "tutor" || (afterSubmit && (!def.base || mocks.some(m => m.mockId === def.base && mockSubmitted(m))));
  const web = isWeb(r);
  const pdfs = `<div class="mock-pdfs">
      <a class="pdf-btn" href="${def.q}" download="${esc(def.title)}_問題用紙.pdf">問題（PDF）</a>
      ${web ? "" : `<a class="pdf-btn" href="${def.a}" download="${esc(def.title)}_解答用紙.pdf">解答用紙（PDF）</a>`}
      ${canKey ? `<button type="button" class="pdf-btn key" data-mock-key="${esc(mockBase(def))}">解答・解説（PDF）</button>` : ""}
    </div>`;
  let body = "";
  if (web) {
    body = webCardBody(r, def, st, stats, pdfs);
  } else if (st === "assigned") {
    body = `${role === "student" ? `<button class="primary block-btn" data-mock-start="${esc(r.id)}">受験する</button>` : ""}
      <p class="mock-note">問題と解答用紙を印刷してから始めてください。途中式も書くこと。</p>
      ${pdfs}`;
  } else if (st === "started") {
    const end = new Date(r.startedAt + def.minutes * 60000);
    body = `${pdfs}
      <p class="mock-timer-line" data-mock-timer="${esc(r.id)}">${mockTimeLeft(r, def)}</p>
      <p class="mock-note">${end.getHours()}:${String(end.getMinutes()).padStart(2, "0")} 終了</p>
      ${role === "student" ? photoPanelHTML(r, true) : `<p class="mock-note">生徒が受験中です。</p>`}`;
  } else if (st === "submitted" || st === "grading") {
    body = `${pdfs}<p class="mock-note">提出：${r.submittedAt ? new Date(r.submittedAt).toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : ""}${r.startedAt && r.submittedAt ? `（かかった時間 ${fmtElapsed(r.submittedAt - r.startedAt)}）` : ""}　写真 ${r.photoCount ?? 0}枚</p>
      ${st === "grading" ? `<p class="mock-note">採点中：${stats.gradedCount}/${def.items.length}問</p>` : ""}
      ${role === "student" ? `<p class="mock-note">提出済み。先生の採点を待っています。</p>
        ${photoPanelHTML(r, false)}` : ""}`;
  } else if (st === "graded") {
    const fieldOrder = [...new Set(def.items.map(i => i.field))];
    body = `${pdfs}${donutHTML(def, r.scores)}
      ${rateBars(stats.fields, fieldOrder)}
      ${stats.weak.length ? `<p class="label mock-label">苦手な単元</p>
        <div class="weak-chips">${stats.weak.slice(0, 6).map(w => `<span class="weak-chip">${esc(tagLabel(w.field, w.tag))}</span>`).join("")}</div>` : `<p class="mock-note">弱点として目立つ内容はありません。</p>`}
      ${role !== "tutor" && stats.weak.length ? `<p class="mock-note">解答・解説で見直す問題：${stats.weak.slice(0, 3).flatMap(w => w.items.map(it => it.no)).slice(0, 8).map(esc).join("、")}</p>` : ""}
      <div class="actions"><button class="small filled" data-mock-result="${esc(r.id)}">くわしい分析を見る</button></div>`;
  }
  const tutorActions = role === "tutor" ? `<div class="actions tutor-actions">
      ${(r.photoCount ?? 0) > 0 ? `<button class="small outline" data-mock-photos="${esc(r.id)}">提出写真を見る</button>` : ""}
      ${web && ["submitted", "grading"].includes(st) ? `<button class="small outline" data-exam-review="${esc(r.id)}">答案を見る</button>` : ""}
      ${st !== "assigned" && !(web && st === "started") ? `<button class="small outline" data-mock-grade="${esc(r.id)}">${st === "graded" ? "採点を直す" : "採点する"}</button>` : ""}
      <button class="small outline" data-mock-edit="${esc(r.id)}">編集</button>
      <button class="small outline danger" data-mock-del="${esc(r.id)}">削除</button>
    </div>` : "";
  const open = mockOpen.has(r.id) || st === "started";
  return `<article class="item mock-card st-${st}${open ? " open" : ""}" id="mock-card-${esc(r.id)}">
    <div class="mock-head">
      <h4>${esc(def.title)}</h4>
      <span class="status-chip ${st}${late ? " late" : ""}">${late ? "期限切れ" : MOCK_STATUS[st]}</span>
    </div>
    <dl class="mock-info">
      <div><dt>制限時間</dt><dd>${def.minutes}分</dd></div>
      <div><dt>出題範囲</dt><dd>${esc(def.scope)}</dd></div>
      <div><dt>期限</dt><dd class="${late ? "late" : ""}">${r.dueDate ? fmtMD(r.dueDate) : "なし"}</dd></div>
      <div><dt>難易度</dt><dd>${mockLevel(def)}</dd></div>
    </dl>
    ${open ? `<div class="mock-body">
      ${r.memo ? `<p class="mock-memo">${esc(r.memo)}</p>` : ""}
      ${body}
      ${tutorActions}
    </div>` : ""}
    ${st === "started" ? "" : `<button type="button" class="mock-toggle" data-mock-toggle="${esc(r.id)}" aria-expanded="${open}">${open ? "閉じる" : "詳細"}</button>`}
  </article>`;
}
const STEPS = ["印刷", "解く", "写真提出", "採点", "結果"];
const WEB_STEPS = ["解き始める", "マークする", "提出", "結果"];
function stepperHTML(st, web) {
  const cur = web ? ({ assigned: 0, started: 1, submitted: 3, grading: 3, graded: 4 }[st] ?? 0)
    : ({ assigned: 0, started: 1, submitted: 3, grading: 3, graded: 5 }[st] ?? 0);
  return `<ol class="stepper">${(web ? WEB_STEPS : STEPS).map((t, i) => `<li class="${i < cur ? "done" : i === cur ? "now" : ""}"><span>${i + 1}</span>${t}</li>`).join("")}</ol>`;
}
// 生徒：撮った写真を確かめてから提出する
const photoCache = {};   // 模試id → [{ id, src }]
function photoPanelHTML(r, beforeSubmit) {
  const list = photoCache[r.id];
  const n = list ? list.length : (r.photoCount ?? 0);
  const thumbs = list ? list.map(p => `<div class="thumb"><img src="${p.src}" alt="">
      ${beforeSubmit ? `<button type="button" class="thumb-del" data-photo-del="${esc(r.id)}" data-pid="${esc(p.id)}" aria-label="この写真を消す">×</button>` : ""}</div>`).join("")
    : (n ? `<p class="hint left">写真を読み込み中…</p>` : "");
  return `<div class="photo-panel">
      <p class="label">${beforeSubmit ? "③ 解き終わったら、解答用紙を1ページずつ撮影" : `提出した写真（${n}枚）`}</p>
      <div class="thumbs">${thumbs}</div>
      <div class="actions">
        <button type="button" class="${beforeSubmit ? "outline" : "small outline"}" data-mock-submit="${esc(r.id)}">${n ? "写真を追加" : "写真を撮る・選ぶ"}</button>
        ${beforeSubmit ? `<button type="button" class="primary" data-mock-finish="${esc(r.id)}" ${n ? "" : "disabled"}>${n ? `${n}枚で提出する` : "写真を撮ると提出できます"}</button>` : ""}
      </div>
      <p class="upload-status" data-upload-status="${esc(r.id)}"></p>
      <input type="file" accept="image/*" multiple class="hidden-file" data-mock-photo-input="${esc(r.id)}">
    </div>`;
}
const photoLoading = new Set();
async function loadPhotoThumbs(id, force = false) {
  if ((photoCache[id] && !force) || photoLoading.has(id)) return;
  photoLoading.add(id);
  try {
  const snap = await getDocs(query(collection(db, "students", currentSid, "mocks", id, "photos"), orderBy("createdAt", "asc")));
  photoCache[id] = snap.docs.map(d => ({ id: d.id, src: d.data().src }));
  } finally { photoLoading.delete(id); }
  renderMocks();
}
// 画面上部のお知らせ：受験中は残り時間、まだ受けていない模試があればその案内
function renderMockBanner() {
  const bar = $("mock-banner"), pend = $("mock-pending");
  pend.hidden = true;
  if (role === "tutor") { bar.hidden = true; return; }
  const running = mocks.find(m => m.status === "started");
  const soon = addDays(today(), 2);
  // まだ受けていない模試（「今日やること」はカレンダーに出さなくなったので、期限が近いものもここに出す）
  const pending = mocks.filter(m => m.status === "assigned")
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));
  if (running && role === "student") {
    const def = mockDef(running.mockId);
    bar.className = "mock-banner running";
    bar.innerHTML = `<span>受験中：${esc(def?.title ?? "")}</span><span class="banner-timer" data-mock-timer="${esc(running.id)}"></span>
      <button type="button" class="small" ${isWeb(running) ? `data-exam-open="${esc(running.id)}"` : "data-go-mock"}>開く</button>`;
    bar.hidden = false;
  } else {
    bar.hidden = true;
    // まだ受けていない模試：ふだんは模試の色、期限が2日以内なら橙、期限切れだけ赤
    if (pending.length) {
      const first = pending[0], def = mockDef(first.mockId), d = first.dueDate;
      const tone = d && d < today() ? "late" : d && d <= soon ? "soon" : "";
      pend.className = `mock-banner pending ${tone}`;
      pend.innerHTML = `<span><b class="mp-tag">${tone === "late" ? "期限切れ" : "未受験の模試"}${pending.length > 1 ? ` ${pending.length}件` : ""}</b>${esc(def?.title ?? "")}${d ? `（${tone === "late" ? `${fmtMD(d)}まで` : d === today() ? "今日まで" : `${fmtMD(d)}まで`}）` : ""}</span>
        <button type="button" class="small" data-go-mock>模試へ</button>`;
      pend.hidden = false;
    }
  }
}
for (const id of ["mock-banner", "mock-pending"]) $(id).addEventListener("click", (e) => {
  if (e.target.closest("[data-go-mock]")) document.querySelector('.tabs [data-tab="mock"]').click();
  const o = e.target.closest("[data-exam-open]");
  if (o) openExam(o.dataset.examOpen);
});

function renderTrialCard() {
  const box = $("mock-trial");
  if (!box) return;
  box.hidden = role !== "tutor";
  if (role !== "tutor") return;
  box.innerHTML = `<p class="trial-tag">先生用：お試し受験（記録されません・何度でも）</p>
    <div class="trial-list">${MOCKS_ALL.filter(m => m.web && !m.base).map(m => `<button type="button" class="outline" data-trial-start="${m.id}">${esc(m.title)}</button>`).join("")}</div>`;
}
$("mock-trial")?.addEventListener("click", (e) => {
  const b = e.target.closest("[data-trial-start]");
  if (b) startTrial(b.dataset.trialStart);
});
function renderMocks() {
  renderTrialCard();
  const ORDER = { started: 0, assigned: 1, submitted: 2, grading: 2, graded: 3 };
  const list = mocks.slice().sort((a, b) =>
    (ORDER[a.status] ?? 1) - (ORDER[b.status] ?? 1) || (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));
  const isDone = (m) => ["submitted", "grading", "graded"].includes(m.status);
  const todo = list.filter(m => !isDone(m)), done = list.filter(isDone);
  $("mock-list").innerHTML = list.length
    ? `${todo.length ? todo.map(mockCardHTML).join("") : `<div class="empty">今受けられる模試はありません。</div>`}
       ${done.length ? `<h3 class="mock-zone">解き終えた模試</h3>${done.map(mockCardHTML).join("")}` : ""}`
    : `<div class="empty">${role === "tutor" ? "右上の「模試を出す」から、生徒に実力テストを出せます。" : "先生から出された模試は、まだありません。"}</div>`;
  clearInterval(mockTimer);
  const running = mocks.some(m => m.status === "started");
  if (running) { tickMockTimers(); mockTimer = setInterval(tickMockTimers, 1000); }
  updateWakeLock(running && role === "student");
  renderMockBanner();
  if (role === "student") list.filter(m => !isWeb(m) && ["started", "submitted", "grading"].includes(m.status)).forEach(m => loadPhotoThumbs(m.id));
  if (examMockId) refreshExamHead();
}
// 残り時間は「開始した時刻」からの経過で毎回計算する（タイマーを数えるのではない）ので、
// アプリが裏に回っても、閉じて開き直しても、時間は途切れずに正しく進む
function tickMockTimers() {
  document.querySelectorAll("[data-mock-timer]").forEach(el => {
    const r = mocks.find(m => m.id === el.dataset.mockTimer), def = mockDef(r?.mockId);
    if (!r || !def) return;
    el.innerHTML = el.classList.contains("banner-timer")
      ? mockTimeLeft(r, def).replace(/<[^>]+>/g, "") : mockTimeLeft(r, def);
    const over = Date.now() >= r.startedAt + def.minutes * 60000;
    const key = "tnote.mockTimeUp." + r.id;
    let told = false;
    try { told = sessionStorage.getItem(key) === "1"; } catch {}
    if (over && role === "student" && !told && document.visibilityState === "visible" && r.status === "started" && !isWeb(r)) {
      try { sessionStorage.setItem(key, "1"); } catch {}
      navigator.vibrate?.([300, 150, 300]);
      setTimeout(() => alert(`${def.title}の制限時間（${def.minutes}分）になりました。解答用紙の写真を撮って提出しましょう。`), 50);
    }
  });
  // ウェブ形式は、時間になったらその時点のマークで自動提出（アプリを閉じていたときは、次に開いたときに提出）
  if (role === "student") mocks.forEach(r => {
    const def = mockDef(r.mockId);
    if (!def || r.status !== "started" || !isWeb(r) || Date.now() < r.startedAt + def.minutes * 60000) return;
    if (autoSubmitting.has(r.id)) return;
    autoSubmitting.add(r.id);
    navigator.vibrate?.([300, 150, 300]);
    submitWeb(r.id, true).finally(() => autoSubmitting.delete(r.id));
  });
  if (examMockId) refreshExamHead();
}
const autoSubmitting = new Set();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && role) { renderCalendarFeed(); renderCalendars(); renderVocabCard(); renderMathCard(); renderHwTab(); }
  if (document.visibilityState === "visible") { tickMockTimers(); updateWakeLock(mocks.some(m => m.status === "started") && role === "student"); }
});
// 受験中は画面が自動で消えないようにする（対応している端末だけ）
let wakeLock = null;
async function updateWakeLock(on) {
  try {
    if (on && !wakeLock && "wakeLock" in navigator && document.visibilityState === "visible") {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; }
}

// 解答・解説PDFはデータベースに分割して保存してある（1件1MBの上限のため）。提出後だけ取り出す
async function downloadMockKey(mockId, btn) {
  const def = mockDef(mockId);
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = "読み込み中…";
  try {
    const meta = await getDoc(doc(db, "config", "mockkey-" + mockId));
    if (!meta.exists()) throw new Error("解答・解説がまだ登録されていません");
    const { chunks } = meta.data();
    const parts = await Promise.all(Array.from({ length: chunks }, (_, i) => getDoc(doc(db, "config", `mockkey-${mockId}-${i}`))));
    const b64 = parts.map(p => p.data()?.data ?? "").join("");
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${def?.title ?? "模試"}_解答・解説.pdf`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    alert("解答・解説を開けませんでした（" + (err?.message ?? err) + "）");
  } finally {
    btn.disabled = false; btn.textContent = label;
  }
}

$("mock-list").addEventListener("click", async (e) => {
  const b = (k) => e.target.closest(`[data-${k}]`);
  let x;
  if ((x = b("mock-toggle"))) {
    const id = x.dataset.mockToggle;
    mockOpen.has(id) ? mockOpen.delete(id) : mockOpen.add(id);
    renderMocks();
    return;
  }
  if ((x = b("mock-key"))) {
    downloadMockKey(x.dataset.mockKey, x);
  } else if ((x = b("exam-open"))) {
    openExam(x.dataset.examOpen);
  } else if ((x = b("exam-review"))) {
    openExam(x.dataset.examReview, true);
  } else if ((x = b("practice-open"))) {
    openExam(x.dataset.practiceOpen, false, "practice");
  } else if ((x = b("exam-grade"))) {
    x.disabled = true; await autoGrade(x.dataset.examGrade, true); x.disabled = false;
  } else if ((x = b("mock-edit"))) {
    const r = mocks.find(m => m.id === x.dataset.mockEdit);
    if (r) startEditMock(r);
  } else if ((x = b("mock-start"))) {
    const r = mocks.find(m => m.id === x.dataset.mockStart), def = mockDef(r?.mockId);
    if (def && confirm(`${def.title}\n制限時間 ${def.minutes}分。始めると時間は止まりません。${isWeb(r) ? "時間になると自動で提出されます。" : "\n問題と解答用紙は印刷しましたか？"}\n始めますか？`)) {
      await updateDoc(mockRef(r.id), { status: "started", startedAt: Date.now() });
      if (isWeb(r)) openExam(r.id);
    }
  } else if ((x = b("mock-submit"))) {
    document.querySelector(`[data-mock-photo-input="${x.dataset.mockSubmit}"]`)?.click();
  } else if ((x = b("mock-finish"))) {
    const r = mocks.find(m => m.id === x.dataset.mockFinish);
    const n = photoCache[r?.id]?.length ?? r?.photoCount ?? 0;
    if (r && n && confirm(`写真${n}枚で提出します。\n提出すると解答・解説が見られるようになり、もう解き直しはできません。よろしいですか？`))
      await updateDoc(mockRef(r.id), { status: "submitted", submittedAt: Date.now() });
  } else if ((x = b("photo-del"))) {
    const id = x.dataset.photoDel;
    if (confirm("この写真を消しますか？")) {
      await deleteDoc(doc(db, "students", currentSid, "mocks", id, "photos", x.dataset.pid));
      photoCache[id] = (photoCache[id] ?? []).filter(p => p.id !== x.dataset.pid);
      await updateDoc(mockRef(id), { photoCount: photoCache[id].length });
    }
  } else if ((x = b("mock-del"))) {
    if (confirm(`この模試を削除しますか？（提出写真と採点${mockHw(x.dataset.mockDel) ? "、出した宿題" : ""}も消えます）`)) {
      const id = x.dataset.mockDel;
      const hw = mockHw(id);
      await deleteMockPhotos(id);
      await deleteDoc(mockRef(id));
      if (hw) await deleteDoc(doc(db, "students", currentSid, "homework", hw.id));
    }
  } else if ((x = b("mock-photos"))) {
    openMockPhotos(x.dataset.mockPhotos, "mock-photo-body");
    $("mock-photo-modal").hidden = false;
  } else if ((x = b("mock-grade"))) {
    openGrade(x.dataset.mockGrade);
  } else if ((x = b("mock-result"))) {
    openResult(x.dataset.mockResult);
  }
});
$("mock-list").addEventListener("change", async (e) => {
  const input = e.target.closest("[data-mock-photo-input]");
  if (!input || !input.files.length) return;
  const id = input.dataset.mockPhotoInput;
  const files = [...input.files];
  const status = () => document.querySelector(`[data-upload-status="${id}"]`);
  try {
    // 文字が読めるように大きめに縮小し、1枚ずつ別の記録として保存する（1件1MBの上限を避けるため）
    let i = 0;
    for (const f of files) {
      i++;
      if (status()) status().textContent = `写真を送信中… ${i}/${files.length}`;
      const src = await fileToDataUrl(f, 1600, 0.72);
      const ref = await addDoc(collection(db, "students", currentSid, "mocks", id, "photos"), { src, createdAt: serverTimestamp() });
      (photoCache[id] ??= []).push({ id: ref.id, src });
    }
    await updateDoc(mockRef(id), { photoCount: photoCache[id].length });
  } catch (err) {
    alert("写真を送れませんでした（" + (err?.message ?? err) + "）。電波のよい場所でもう一度試してください。");
    loadPhotoThumbs(id, true);
  } finally {
    input.value = "";
  }
});
async function openMockPhotos(id, targetId) {
  $(targetId).innerHTML = `<p class="hint">読み込み中…</p>`;
  const snap = await getDocs(query(collection(db, "students", currentSid, "mocks", id, "photos"), orderBy("createdAt", "asc")));
  $(targetId).innerHTML = snap.docs.length
    ? snap.docs.map((d, i) => `<a href="#" data-open-img="${i}"><img src="${d.data().src}" alt="解答用紙 ${i + 1}枚目"></a>`).join("")
    : `<p class="hint">写真はまだありません。</p>`;
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-open-img]");
  if (!a) return;
  e.preventDefault();
  openDataUrlAsBlob(a.querySelector("img").src);
});

// 採点
let gradingId = null;
function openGrade(id) {
  const r = mocks.find(m => m.id === id), def = mockDef(r?.mockId);
  if (!def) return;
  gradingId = id;
  $("mock-grade-title").textContent = `採点：${def.title}`;
  const byField = {};
  def.items.forEach(it => (byField[it.field] ??= []).push(it));
  $("mock-grade-body").innerHTML = Object.entries(byField).map(([field, list]) => `
    <fieldset class="grade-group"><legend>${esc(field)}</legend>
      ${list.map(it => {
        const v = r.scores?.[it.id];
        return `<div class="grade-row">
          <span class="grade-no">${esc(it.no)}</span>
          <span class="grade-tag">${esc(it.tag)}<small>${esc(it.level)}</small></span>
          <span class="grade-input">
            <button type="button" class="ox" data-ox="max" data-item="${esc(it.id)}">○</button>
            <button type="button" class="ox" data-ox="zero" data-item="${esc(it.id)}">×</button>
            <input type="number" min="0" max="${it.pts}" step="0.5" inputmode="decimal" data-score="${esc(it.id)}" value="${v ?? ""}">
            <small>/${it.pts}</small>
          </span>
        </div>`;
      }).join("")}
    </fieldset>`).join("");
  $("mock-grade-photos").innerHTML = (r.photoCount ?? 0) ? `<button type="button" class="small outline" id="mock-grade-load-photos">提出写真を表示（${r.photoCount}枚）</button>` : "";
  updateGradeTotal();
  $("mock-grade-modal").hidden = false;
}
function updateGradeTotal() {
  const r = mocks.find(m => m.id === gradingId), def = mockDef(r?.mockId);
  if (!def) return;
  let got = 0, n = 0;
  $("mock-grade-body").querySelectorAll("[data-score]").forEach(inp => {
    const it = def.items.find(i => i.id === inp.dataset.score);
    inp.closest(".grade-row").classList.toggle("done", inp.value !== "");
    if (inp.value !== "") { got += Math.min(Number(inp.value), it.pts); n++; }
  });
  $("mock-grade-total").textContent = `採点 ${n}/${def.items.length}問　合計 ${got}点`;
}
$("mock-grade-body").addEventListener("click", (e) => {
  const b = e.target.closest("[data-ox]");
  if (!b) return;
  const r = mocks.find(m => m.id === gradingId), def = mockDef(r?.mockId);
  const it = def.items.find(i => i.id === b.dataset.item);
  const inp = $("mock-grade-body").querySelector(`[data-score="${CSS.escape(b.dataset.item)}"]`);
  inp.value = b.dataset.ox === "max" ? it.pts : 0;
  updateGradeTotal();
});
$("mock-grade-body").addEventListener("input", updateGradeTotal);
$("mock-grade-photos").addEventListener("click", (e) => {
  if (e.target.id === "mock-grade-load-photos") openMockPhotos(gradingId, "mock-grade-photos");
});
$("mock-grade-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = mocks.find(m => m.id === gradingId), def = mockDef(r?.mockId);
  const scores = {};
  $("mock-grade-body").querySelectorAll("[data-score]").forEach(inp => {
    if (inp.value === "") return;
    const it = def.items.find(i => i.id === inp.dataset.score);
    scores[it.id] = Math.max(0, Math.min(Number(inp.value), it.pts));
  });
  const all = Object.keys(scores).length === def.items.length;
  await updateDoc(mockRef(gradingId), { scores, status: all ? "graded" : "grading", ...(all ? { gradedAt: Date.now() } : {}) });
  $("mock-grade-modal").hidden = true;
  if (!all) alert(`途中まで保存しました（${Object.keys(scores).length}/${def.items.length}問）。全問入れると結果が生徒にも表示されます。`);
});

// くわしい分析
function openResult(id) {
  const r = mocks.find(m => m.id === id), def = mockDef(r?.mockId);
  if (!def) return;
  const s = mockStats(def, r.scores);
  const fieldOrder = [...new Set(def.items.map(i => i.field))];
  const byField = {};
  def.items.forEach(it => (byField[it.field] ??= []).push(it));
  $("mock-result-title").textContent = def.title;
  $("mock-result-body").innerHTML = `
    ${donutHTML(def, r.scores, true)}
    ${r.startedAt && r.submittedAt ? `<p class="mock-note">解答時間 ${fmtElapsed(r.submittedAt - r.startedAt)}／制限 ${def.minutes}分</p>` : ""}
    <h4 class="modal-sub">分野別</h4>${rateBars(s.fields, fieldOrder)}
    <h4 class="modal-sub">難易度別</h4>${rateBars(s.levels, ["基本", "標準", "応用"])}
    <h4 class="modal-sub">苦手な単元（得点率60%未満）</h4>
    ${s.weak.length ? `<div class="weak-list">${s.weak.map(w => `<div class="weak-row">
        <span class="weak-name">${esc(tagLabel(w.field, w.tag))}</span>
        <span class="weak-items">${w.items.map(it => esc(it.no)).join("、")}</span>
        <span class="rate-val">${pct(w.got, w.max)}%</span></div>`).join("")}</div>`
      : `<p class="mock-note">得点率60%未満の内容はありません。</p>`}
    <h4 class="modal-sub">問題ごとの結果</h4>
    ${Object.entries(byField).map(([field, list]) => `<details class="item-detail"><summary>${esc(field)}</summary>
      <div class="item-grid">${list.map(it => {
        const v = r.scores?.[it.id];
        const cls = v === undefined ? "" : Number(v) >= it.pts ? "ok" : Number(v) > 0 ? "part" : "ng";
        return `<div class="item-cell ${cls}"><span>${esc(it.no)}</span><small>${esc(it.tag)}</small><b>${v ?? "－"}/${it.pts}</b></div>`;
      }).join("")}</div></details>`).join("")}`;
  $("mock-result-modal").hidden = false;
}

/* ---------- ウェブ受験（マーク式）：画面でマーク → 自動保存 → 提出 → 自動採点 ---------- */
const isWeb = (r) => r?.mode === "web" && !!mockDef(r?.mockId)?.web;
const webCache = {};
const loadWeb = (def) => (webCache[def.id] ??= fetch(def.web).then(res => { if (!res.ok) throw new Error("問題データを読み込めませんでした"); return res.json(); })
  .then(d => def.base ? { ...d, title: def.title, intro: String(d.intro ?? "").replace(/^[^。]*。/, ""), sections: [d.sections[def.sec]] } : d)
  .catch(err => { delete webCache[def.id]; throw err; }));
const KATEX_MACROS = { "\\le": "\\leqq", "\\ge": "\\geqq", "\\paren": "\\left(#1\\right)", "\\nCr": "{}_{#1}\\mathrm{C}_{#2}" };
function renderTex(tex) {
  if (!window.katex) return esc(tex);
  try { return window.katex.renderToString(tex, { throwOnError: false, strict: false, macros: { ...KATEX_MACROS } }); }
  catch { return esc(tex); }
}
// 問題文・答えの型：$…$ は数式、[ア] はマーク欄の枠、<br> と <u>…</u> は使ってよい
function richText(src, labels = []) {
  const blank = /\[([^\]\s]{1,4})\]/g;
  return String(src ?? "").split("$").map((seg, i) => {
    if (i % 2) return renderTex(seg.replace(blank, (m, l) => labels.includes(l) ? `\\boxed{\\text{${l}}}` : m));
    return esc(seg).replace(/\n/g, "<br>").replace(/&lt;br&gt;/g, "<br>").replace(/&lt;(\/?)u&gt;/g, "<$1u>")
      .replace(blank, (m, l) => labels.includes(l) ? `<span class="blank">${esc(l)}</span>` : m);
  }).join("");
}
// 共通テスト型の問題文（自分で作った moshi/web/*.json の h だけに使う）。HTML はそのまま、$…$ は数式。
// [[アイ]]＝解答欄、[[~ア]]＝同じ欄が2回目以降に出てくるとき。key があれば、欄に正解を入れて見せる（解き直しの「ここまで」用）
function examHTML(src, key) {
  const re = /\[\[(~?)(=?)([^\]]+)\]\]/g, val = (l) => key ? Array.from(l).map(c => key[c] ?? c).join("") : l;
  const tex = (g) => { const t = g.replace(re, (m, a, d, l) => `\\htmlClass{${a || key ? "kbr" : "kb"}${d ? " kbd" : ""}}{\\boxed{\\,\\text{${val(l)}}\\,}}`);
    try { return window.katex.renderToString(t, { throwOnError: false, strict: false, trust: (c) => c.command === "\\htmlClass", macros: { ...KATEX_MACROS } }); } catch { return esc(g); } };
  return String(src ?? "").split("$").map((g, i) => i % 2 ? tex(g) : g.replace(re, (m, a, d, l) => `<span class="kbx${a || key ? " re" : ""}${d ? " kbd" : ""}">${esc(val(l))}</span>`)).join("");
}
function scoreWebItem(item, pts, keyStr, ans) {
  const keyChars = Array.from(keyStr ?? "");
  const labels = item.blanks.map(b => b.label);
  const ok = {};
  labels.forEach((l, i) => { ok[l] = (ans?.[l] ?? "") === keyChars[i]; });
  const groups = item.parts?.length ? item.parts : [labels];
  // pp＝まとまりごとの配点（共通テスト型）。なければ等分
  if (item.pp) return { score: groups.reduce((a, g, i) => a + (g.every(l => ok[l]) ? item.pp[i] : 0), 0), ok };
  const good = groups.filter(g => g.every(l => ok[l])).length;
  return { score: Math.round(pts * good / groups.length * 2) / 2, ok };
}
// 問題ごとの解説（提出後にだけ読み出す）。なければ空
async function loadExplanations(mockId) {
  try {
    const k = await getDoc(doc(db, "config", "mockexp-" + mockId));
    return k.exists() ? JSON.parse(k.data().data) : {};
  } catch { return {}; }
}
async function loadAnswerKey(mockId) {
  const k = await getDoc(doc(db, "config", "mockans-" + mockId));
  if (!k.exists()) throw new Error("自動採点のデータがまだ登録されていません");
  return JSON.parse(k.data().data);
}

let examMockId = null, examData = null, examAnswers = {}, examKey = null, examReview = false, examSaveTimer = null;
// examMode: "exam"（受験）／"review"（答案と正解）／"practice"（弱点の復習）
let examMode = "exam", examSec = 0, practiceIds = null, practiceChecked = {}, practiceIdx = 0, examExp = null;
// 先生のお試し受験：データベースには何も書かない。何度でもやり直せる
const TRIAL_ID = "__trial__";
let trialMock = null, trialTimer = null;
const isTrial = () => examMockId === TRIAL_ID;
const curMock = () => isTrial() ? trialMock : mocks.find(m => m.id === examMockId);
const backupKey = (id) => "tnote.examAns." + id;
function readBackup(id) { try { return JSON.parse(localStorage.getItem(backupKey(id)) || "{}"); } catch { return {}; } }
function writeBackup(id, ans) { try { localStorage.setItem(backupKey(id), JSON.stringify(ans)); } catch {} }
// その端末に残っている最新のマークを優先して合わせる
function mergedAnswers(r) {
  const out = JSON.parse(JSON.stringify(r?.answers ?? {}));
  const b = readBackup(r.id);
  Object.entries(b).forEach(([iid, m]) => { out[iid] = { ...(out[iid] ?? {}), ...m }; });
  return out;
}

async function openExam(id, review = false, mode) {
  const r = id === TRIAL_ID ? trialMock : mocks.find(m => m.id === id), def = mockDef(r?.mockId);
  if (!def?.web) return;
  examMockId = id; examMode = mode ?? (review ? "review" : "exam"); examReview = examMode !== "exam";
  examKey = null; examSec = 0; practiceChecked = {};
  $("exam-view").hidden = false;
  document.body.classList.add("exam-open");
  // 「数学ⅠA 実力テスト 第1部」→「数学ⅠA 第1部」（狭い上のバーでも、どの部かが読めるように）
  const shortTitle = def.title.replace(/\s*実力テスト\s*/, " ");
  $("exam-title").textContent = (id === TRIAL_ID ? "【お試し】" : "") + (examMode === "practice" ? `弱点の復習：${shortTitle}` : shortTitle);
  clearInterval(trialTimer);
  if (id === TRIAL_ID && examMode === "exam") trialTimer = setInterval(refreshExamHead, 1000);
  $("exam-body").innerHTML = `<p class="hint">読み込み中…</p>`;
  $("exam-nav").innerHTML = "";
  closeSecMenu();
  try {
    examData = await loadWeb(def);
    if (examMode === "exam") examAnswers = id === TRIAL_ID ? (r.answers ?? {}) : mergedAnswers(r);
    else if (examMode === "review") examAnswers = JSON.parse(JSON.stringify(r.answers ?? {}));
    else examAnswers = {};
    if (examMode !== "exam") examKey = await loadAnswerKey(mockBase(def)).catch(() => null);
    examExp = examMode === "review" && examData.html && examKey ? await loadExplanations(mockBase(def)).catch(() => null) : null;
    if (examMode === "practice") {
      practiceIds = practiceSet(r, def).map(it => it.id);
      practiceIdx = 0;
      if (!examKey) throw new Error("正解データを読み込めませんでした");
      examExp = await loadExplanations(mockBase(def));
    }
  } catch (err) {
    $("exam-body").innerHTML = `<p class="error">${esc(err?.message ?? err)}</p>`;
    return;
  }
  renderExam();
}
function closeExam() {
  flushExamSave();
  clearInterval(trialTimer);
  examMockId = null; examData = null; examKey = null; practiceIds = null;
  $("exam-view").hidden = true;
  closeSecMenu();
  document.body.classList.remove("exam-open");
}
$("exam-close").addEventListener("click", closeExam);

const expHTML = (it, exp) => it.h ? String(exp).split("\n").map(l => `<p>${examHTML(l)}</p>`).join("") : richText(exp);
// 復習で出す問題：まちがえた（部分点を含む）問題と、得点率の低い内容の問題
function practiceSet(r, def) {
  const s = mockStats(def, r.scores);
  const weakTags = new Set(s.weak.map(w => `${w.field}｜${w.tag}`));
  return def.items.filter(it => {
    const v = r.scores?.[it.id];
    return (v !== undefined && Number(v) < it.pts) || weakTags.has(`${it.field}｜${it.tag}`);
  });
}
// いま表示する大問（復習のときは、出題する問題がある大問だけ）
function examSections() {
  if (!examData) return [];
  if (examMode !== "practice") return examData.sections;
  const ids = new Set(practiceIds ?? []);
  return examData.sections.map(sec => ({ ...sec, items: sec.items.filter(it => ids.has(it.id)) })).filter(sec => sec.items.length);
}
const isBlankFilled = (iid, lab) => (examAnswers[iid]?.[lab] ?? "") !== "";
function secProgress(sec) {
  if (examMode === "practice") {
    const ok = sec.items.filter(it => practiceChecked[it.id]?.ok).length;
    return `${ok}/${sec.items.length}`;
  }
  if (examMode === "review") {
    const def = mockDef(curMock()?.mockId);
    const r = curMock();
    let got = 0, max = 0;
    sec.items.forEach(it => { const p = def?.items.find(i => i.id === it.id)?.pts ?? 0; max += p; got += Number(r?.scores?.[it.id] ?? 0); });
    return `${got}/${max}点`;
  }
  let done = 0, total = 0;
  sec.items.forEach(it => it.blanks.forEach(b => { total++; if (isBlankFilled(it.id, b.label)) done++; }));
  return `${done}/${total}`;
}
function examCounts() {
  let done = 0, total = 0;
  examData.sections.forEach(sec => sec.items.forEach(it => it.blanks.forEach(b => {
    total++; if (isBlankFilled(it.id, b.label)) done++;
  })));
  return { done, total };
}
function refreshExamHead() {
  if (!examMockId || !examData) return;
  const r = curMock(), def = mockDef(r?.mockId);
  if (!r || !def) return;
  if (examMode === "practice") {
    const n = practiceIds?.length ?? 0, ok = practiceIds?.filter(id => practiceChecked[id]?.ok).length ?? 0;
    $("exam-timer").textContent = "";
    $("exam-submit").hidden = true;
    $("exam-progress").textContent = practiceIdx < n ? `問題 ${practiceIdx + 1}/${n}・正解 ${ok}` : `正解 ${ok}/${n}問`;
  } else if (examReview || r.status !== "started") {
    $("exam-timer").textContent = "";
    $("exam-submit").hidden = true;
    const s = mockStats(def, r.scores);
    $("exam-progress").textContent = r.status === "graded" ? `${s.got} / ${s.max}点（${pct(s.got, s.max)}%）` : "提出済み";
  } else {
    const { done, total } = examCounts();
    $("exam-timer").innerHTML = mockTimeLeft(r, def).replace(/<[^>]+>/g, "");
    $("exam-submit").hidden = role !== "student" && !isTrial();
    $("exam-progress").textContent = `マーク ${done}/${total}`;
  }
  renderSecFab();
}
function itemHTML(it, metaById) {
  const labels = it.blanks.map(b => b.label);
  const ans = examAnswers[it.id] ?? {};
  const key = examKey?.[it.id];
  const keyChars = Array.from(key ?? "");
  const pts = metaById[it.id]?.pts ?? 0;
  const checked = examMode === "practice" ? practiceChecked[it.id] : null;
  const showKey = (examMode === "review" && key) || !!checked;
  const res = showKey ? scoreWebItem(it, pts, key, ans) : null;
  const mark = res ? (res.score >= pts ? "ok" : res.score > 0 ? "part" : "ng") : "";
  const locked = examMode === "review" || !!checked;
  // 欄が1つだけの問題（英語の4択など）は「ア」を見せず、文中の空所は下線の空欄にする
  const single = it.blanks.length === 1 && !it.t;
  let q = it.q;
  if (single) q = String(q).replace(/[（(]\s*ア\s*[)）]/g, "〔空所〕");
  const qHTML = it.h ? "" : richText(q, single ? [] : labels).replace(/〔空所〕/g, `<span class="ans-blank"></span>`);
  const choices = it.choices ? `<ol class="exam-choices">${it.choices.map((c, i) => `<li><span class="cnum">${i + 1}</span>${richText(c)}</li>`).join("")}</ol>` : "";
  const notes = it.notes ? `<div class="exam-notes">${it.notes.map(n => `<p>${richText(n)}</p>`).join("")}</div>` : "";
  // 枠だけの型（選択問題）は、マーク欄と同じなので表示しない
  const onlyBlanks = !String(it.t ?? "").replace(/\[[^\]\s]{1,4}\]|[\s　]/g, "");
  const t = it.t && !onlyBlanks ? `<div class="exam-t">${richText(it.t, labels)}</div>` : "";
  const rows = it.blanks.map((b, bi) => {
    const v = ans[b.label] ?? "";
    return `<div class="mark-row${single ? " single" : ""}">
      ${single ? `<span class="mark-label plain">解答</span>` : `<span class="mark-label">${esc(b.label)}</span>`}
      <div class="bubbles">${b.opts.map(o => {
        const cls = ["bubble", v === o ? "on" : "", res && keyChars[bi] === o ? "correct" : "", res && v === o && keyChars[bi] !== o ? "wrong" : ""].filter(Boolean).join(" ");
        return `<button type="button" class="${cls}" ${locked ? "disabled" : ""} data-ex-item="${esc(it.id)}" data-ex-label="${esc(b.label)}" data-ex-opt="${esc(o)}">${esc(o)}</button>`;
      }).join("")}</div>
    </div>`;
  }).join("");
  const practiceBtns = "";
  return `<article class="exam-item ${mark}" id="ex-${esc(it.id)}">
    <div class="exam-q"><span class="exam-no">${esc(it.no)}</span>
      <span class="exam-tag">${esc(tagLabel(metaById[it.id]?.field, metaById[it.id]?.tag))}</span>
      ${res ? `<span class="exam-res ${mark}">${mark === "ok" ? "正解" : mark === "part" ? "部分点" : "不正解"}${examMode === "review" ? ` ${res.score}/${pts}` : ""}</span>` : ""}
      ${it.h ? "" : `<div>${qHTML}</div>`}</div>
    ${it.h ? `<div class="kt">${examHTML(it.h)}</div>` : ""}${choices}${notes}${t}
    <div class="marks">${rows}</div>
    ${practiceBtns}
  </article>`;
}
// 共通テスト型の解き直し：同じ中問の、この設問より前の部分（答えを入れたもの）を読めるようにする
function ktBeforeHTML(sec, it) {
  if (!it.h) return "";
  const before = sec.items.slice(0, sec.items.indexOf(it)).filter(x => (x.g ?? "") === (it.g ?? ""));
  if (!before.length) return "";
  return `<details class="pr-passage" open><summary>ここまでの問題（答え入り）</summary><div class="exam-item kt">${before.map(x => {
    const chars = Array.from(examKey?.[x.id] ?? ""); return examHTML(x.h, Object.fromEntries(x.blanks.map((b, i) => [b.label, b.opts[0] === "0" ? CIRC[chars[i]] ?? chars[i] : chars[i]])));
  }).join("")}</div></details>`;
}
// 解き直し：1問ずつ出題 → 答え合わせ → その問題の解説 → 次の問題
function renderPractice(r, def) {
  const metaById = Object.fromEntries(def.items.map(i => [i.id, i]));
  const ids = practiceIds ?? [];
  if (!ids.length) {
    $("exam-body").innerHTML = `<div class="empty">解き直す問題はありません。</div>`;
    return refreshExamHead();
  }
  if (practiceIdx >= ids.length) {
    const ok = ids.filter(id => practiceChecked[id]?.ok).length;
    const wrong = ids.filter(id => !practiceChecked[id]?.ok);
    $("exam-body").innerHTML = `<div class="pr-done">
        <p class="pr-done-title">おつかれさま！</p>
        <p class="pr-done-score">${ok}<small> / ${ids.length}問 正解</small></p>
        <div class="pr-done-list">${ids.map(id => `<span class="pr-dot ${practiceChecked[id]?.ok ? "ok" : "ng"}">${esc(metaById[id]?.no ?? id)}</span>`).join("")}</div>
        <div class="pr-done-actions">
          ${wrong.length ? `<button type="button" class="primary" data-pr-again="wrong">まちがえた${wrong.length}問をもう一度</button>` : `<p class="mock-note">全部正解できました！</p>`}
          <button type="button" class="outline" data-pr-again="all">最初から全部</button>
          ${isTrial() ? `<button type="button" class="outline" data-trial-again="${esc(trialMock.mockId)}">模試をもう一度受ける</button>` : ""}
          <button type="button" class="outline" data-pr-close>閉じる</button>
        </div>
      </div>`;
    return refreshExamHead();
  }
  const id = ids[practiceIdx];
  const sec = examData.sections.find(sc => sc.items.some(x => x.id === id));
  const it = sec?.items.find(x => x.id === id);
  if (!it) { practiceIdx++; return renderPractice(r, def); }
  const checked = practiceChecked[id];
  const exp = examExp?.[id];
  const last = practiceIdx === ids.length - 1;
  $("exam-body").innerHTML = `
    <div class="pr-progress"><div style="width:${Math.round(practiceIdx / ids.length * 100)}%"></div></div>
    <p class="pr-sec">${esc(sec.title)}</p>
    ${sec.instructions ? `<p class="exam-inst">${richText(String(sec.instructions).replace(/[（(]\s*ア\s*[)）]/g, "空所"))}</p>` : ""}
    ${sec.passage ? `<details class="pr-passage" open><summary>本文</summary><div class="exam-passage">${sec.passage.map(pp => `<p>${richText(pp)}</p>`).join("")}</div></details>` : ""}
    ${ktBeforeHTML(sec, it)}${itemHTML(it, metaById)}
    ${checked ? `<div class="exp-box ${checked.ok ? "ok" : "ng"}">
        <p class="exp-result">${checked.ok ? "正解" : "不正解"}</p>
        <p class="exp-label">解説</p>
        <div class="exp-text">${exp ? expHTML(it, exp) : "この問題の解説は、解答・解説PDFを見てください。"}</div>
      </div>
      <div class="pr-nav"><button type="button" class="primary big-action" data-pr-next>${last ? "結果を見る" : "次の問題へ →"}</button></div>`
    : `<div class="pr-nav"><button type="button" class="primary big-action" data-pr-check="${esc(id)}">答え合わせ</button></div>`}`;
  $("exam-body").scrollTop = 0;
  refreshExamHead();
}
function renderExam() {
  const r = curMock(), def = mockDef(r?.mockId);
  if (!r || !def || !examData) return;
  if (examMode === "practice") return renderPractice(r, def);
  const metaById = Object.fromEntries(def.items.map(i => [i.id, i]));
  const secs = examSections();
  if (!secs.length) {
    $("exam-body").innerHTML = `<div class="empty">解き直す問題はありません。</div>`;
    refreshExamHead();
    return;
  }
  examSec = Math.max(0, Math.min(examSec, secs.length - 1));
  const sec = secs[examSec];
  const trialBox = isTrial() && examMode === "review" && examSec === 0 ? `<div class="trial-result">
      <p class="trial-tag">お試し受験の結果（記録されません）</p>
      ${donutHTML(def, r.scores)}
      <div class="actions">
        ${practiceSet(r, def).length ? `<button type="button" class="primary" data-trial-practice>解き直し（${practiceSet(r, def).length}問）</button>` : ""}
        <button type="button" class="outline" data-trial-again="${esc(r.mockId)}">もう一度受ける</button>
      </div></div>` : "";
  const intro = examSec !== 0 ? "" : examMode === "review"
      ? `${trialBox}<p class="exam-intro">${examKey ? "あなたのマーク（紺色）と正解（緑の枠）です。右下のボタンで大問を切り替えられます。" : "正解はまだ表示できません。"}</p>`
      : examMode === "practice"
        ? `<p class="exam-intro">解き直し ${practiceIds.length}問。</p>`
        : `<p class="exam-intro">${examData.intro ? esc(examData.intro) + "<br>" : ""}マークは自動保存。時間になると自動で提出されます。</p>`;
  const prev = examSec > 0 ? `<button type="button" class="outline" data-sec-go="${examSec - 1}">← ${esc(secs[examSec - 1].title)}</button>` : "<span></span>";
  const next = examSec < secs.length - 1 ? `<button type="button" class="primary" data-sec-go="${examSec + 1}">${esc(secs[examSec + 1].title)} →</button>`
    : (examMode === "exam" && (role === "student" || isTrial()) ? `<button type="button" class="primary" data-ex-submit>提出する</button>` : "<span></span>");
  $("exam-body").innerHTML = `${intro}
    <section class="exam-sec">
      <h3>${esc(sec.title)}<small class="sec-count">大問 ${examSec + 1}/${secs.length}</small></h3>
      ${sec.instructions ? `<p class="exam-inst">${richText(String(sec.instructions).replace(/[（(]\s*ア\s*[)）]/g, "空所"))}</p>` : ""}
      ${sec.passage ? `<div class="exam-passage">${sec.passage.map(pp => `<p>${richText(pp)}</p>`).join("")}</div>` : ""}
      ${sec.items.map(it => itemHTML(it, metaById) + (examMode === "review" && examExp?.[it.id] ? `<details class="rv-exp"><summary>解説</summary><div class="exp-text">${expHTML(it, examExp[it.id])}</div></details>` : "")).join("")}
    </section>
    <div class="sec-pager">${prev}${next}</div>`;
  $("exam-body").scrollTop = 0;
  refreshExamHead();
}
// 右下の「大問を切り替える」ボタン
function renderSecFab() {
  const secs = examSections();
  const fab = $("exam-fab");
  if (!examData || secs.length < 2 || examMode === "practice") { fab.hidden = true; return; }
  fab.hidden = false;
  fab.innerHTML = `<span class="fab-sub">大問 ${examSec + 1}/${secs.length}</span><span class="fab-main">${esc(secs[examSec]?.title ?? "")}</span><span class="fab-arrow">▲</span>`;
  if (!$("exam-secmenu").hidden) renderSecMenu();
}
function renderSecMenu() {
  const secs = examSections();
  $("exam-secmenu").innerHTML = `<p class="secmenu-head">大問を選ぶ</p>` + secs.map((s, i) => `
    <button type="button" class="secmenu-item${i === examSec ? " now" : ""}" data-sec-go="${i}">
      <span>${esc(s.title)}</span><small>${secProgress(s)}</small></button>`).join("");
}
function closeSecMenu() { $("exam-secmenu").hidden = true; $("exam-fab").classList.remove("open"); }
$("exam-fab").addEventListener("click", () => {
  const open = $("exam-secmenu").hidden;
  if (open) { renderSecMenu(); $("exam-secmenu").hidden = false; $("exam-fab").classList.add("open"); }
  else closeSecMenu();
});
$("exam-secmenu").addEventListener("click", (e) => {
  const b = e.target.closest("[data-sec-go]");
  if (b) { examSec = Number(b.dataset.secGo); closeSecMenu(); renderExam(); }
});
$("exam-body").addEventListener("click", async (e) => {
  if (e.target.closest("[data-ex-submit]")) return confirmSubmitWeb();
  if (e.target.closest("[data-trial-practice]")) return openExam(TRIAL_ID, false, "practice");
  const ta = e.target.closest("[data-trial-again]");
  if (ta) return startTrial(ta.dataset.trialAgain);
  const go = e.target.closest("[data-sec-go]");
  if (go) { examSec = Number(go.dataset.secGo); renderExam(); return; }
  const chk = e.target.closest("[data-pr-check]");
  if (chk) return practiceCheck(chk.dataset.prCheck);
  if (e.target.closest("[data-pr-next]")) { practiceIdx++; return renderExam(); }
  if (e.target.closest("[data-pr-close]")) return closeExam();
  const again = e.target.closest("[data-pr-again]");
  if (again) {
    const r = curMock(), def = mockDef(r?.mockId);
    const all = practiceSet(r, def).map(it => it.id);
    practiceIds = again.dataset.prAgain === "wrong" ? practiceIds.filter(id => !practiceChecked[id]?.ok) : all;
    practiceIds.forEach(id => { delete practiceChecked[id]; delete examAnswers[id]; });
    practiceIdx = 0;
    return renderExam();
  }
  const bt = e.target.closest("[data-ex-opt]");
  if (!bt || bt.disabled) return;
  const { exItem: iid, exLabel: lab, exOpt: opt } = bt.dataset;
  if (examMode === "exam") {
    const r = curMock();
    if ((role !== "student" && !isTrial()) || r?.status !== "started") return;
  } else if (examMode !== "practice") return;
  const cur = examAnswers[iid]?.[lab] ?? "";
  (examAnswers[iid] ??= {})[lab] = cur === opt ? "" : opt;   // もう一度押すと取り消し
  bt.parentElement.querySelectorAll(".bubble").forEach(x => x.classList.toggle("on", x.dataset.exOpt === examAnswers[iid][lab]));
  if (examMode !== "exam") return;
  if (isTrial()) { trialMock.answers = examAnswers; refreshExamHead(); return; }
  writeBackup(examMockId, examAnswers);
  refreshExamHead();
  clearTimeout(examSaveTimer);
  examSaveTimer = setTimeout(flushExamSave, 1200);
});
// 復習：その場で答え合わせ。結果は模試の記録に残す（模試の点数は変わらない）
async function practiceCheck(iid) {
  const r = curMock(), def = mockDef(r?.mockId);
  const it = examData.sections.flatMap(s => s.items).find(x => x.id === iid);
  if (!it || !def) return;
  const missing = it.blanks.filter(b => !isBlankFilled(iid, b.label)).length;
  if (missing) return alert(it.blanks.length > 1 ? `まだマークしていない欄が${missing}か所あります。` : "答えをマークしてから「答え合わせ」を押してください。");
  const pts = def.items.find(i => i.id === iid)?.pts ?? 1;
  const res = scoreWebItem(it, pts, examKey[iid], examAnswers[iid]);
  practiceChecked[iid] = { ok: res.score >= pts };
  renderExam();
  requestAnimationFrame(() => document.querySelector(".exp-box")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  if (role === "student" && !isTrial()) {
    try { await updateDoc(mockRef(examMockId), { [`practice.${iid}`]: practiceChecked[iid].ok, practiceAt: Date.now() }); } catch {}
  }
}
async function flushExamSave() {
  clearTimeout(examSaveTimer);
  const id = examMockId;
  const r = mocks.find(m => m.id === id);
  if (!id || examMode !== "exam" || r?.status !== "started" || role !== "student") return;
  try { await updateDoc(mockRef(id), { answers: examAnswers, answeredAt: Date.now() }); } catch {}
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushExamSave(); });
$("exam-submit").addEventListener("click", confirmSubmitWeb);
function confirmSubmitWeb() {
  const { done, total } = examCounts();
  const msg = done < total ? `まだマークしていない欄が ${total - done} か所あります。\nこのまま提出しますか？` : "提出しますか？";
  if (confirm(msg + "\n提出すると答えは変えられません。すぐに採点結果と解答・解説が見られます。")) submitWeb(examMockId, false);
}
const submittingIds = new Set();   // 提出の途中（手での提出と、時間切れの自動提出が重ならないように）
async function submitWeb(id, auto) {
  if (id === TRIAL_ID) return submitTrial();
  const r = mocks.find(m => m.id === id);
  if (!r || r.status !== "started" || submittingIds.has(id)) return;
  submittingIds.add(id);
  const answers = id === examMockId ? examAnswers : mergedAnswers(r);
  try {
    await updateDoc(mockRef(id), { answers, status: "submitted", submittedAt: Date.now(), autoSubmitted: !!auto });
    const hw = mockHw(id);
    if (hw) updateDoc(doc(db, "students", currentSid, "homework", hw.id), { done: true, doneAt: serverTimestamp() }).catch(() => {});
    try { localStorage.removeItem(backupKey(id)); } catch {}
  } catch (err) {
    submittingIds.delete(id);
    alert("提出できませんでした（" + (err?.message ?? err) + "）。電波のよい場所でもう一度提出してください。");
    return;
  }
  if (id === examMockId) closeExam();
  if (auto) alert(`${mockDef(r.mockId)?.title ?? "模試"}の時間になったので、自動で提出しました。`);
  await autoGrade(id, false, answers);
  document.querySelector('.tabs [data-tab="mock"]')?.click();
}
async function submitTrial() {
  const def = mockDef(trialMock.mockId);
  try {
    const [data, key] = await Promise.all([loadWeb(def), loadAnswerKey(mockBase(def))]);
    const metaById = Object.fromEntries(def.items.map(i => [i.id, i]));
    const scores = {};
    data.sections.forEach(sec => sec.items.forEach(it => {
      if (metaById[it.id] && key[it.id] !== undefined) scores[it.id] = scoreWebItem(it, metaById[it.id].pts, key[it.id], examAnswers[it.id]).score;
    }));
    Object.assign(trialMock, { answers: examAnswers, scores, status: "graded", submittedAt: Date.now() });
    openExam(TRIAL_ID, true);
  } catch (err) {
    alert("採点できませんでした（" + (err?.message ?? err) + "）");
  }
}
function startTrial(mockId) {
  trialMock = { id: TRIAL_ID, mockId, mode: "web", status: "started", startedAt: Date.now(), answers: {}, scores: {} };
  openExam(TRIAL_ID);
}
// 自動採点：正解は提出後にだけデータベースから読み出す
async function autoGrade(id, showError, answersOverride) {
  const r = mocks.find(m => m.id === id), def = mockDef(r?.mockId);
  if (!def?.web) return;
  try {
    const [data, key] = await Promise.all([loadWeb(def), loadAnswerKey(mockBase(def))]);
    const answers = answersOverride ?? r.answers ?? {};
    const metaById = Object.fromEntries(def.items.map(i => [i.id, i]));
    const scores = {};
    data.sections.forEach(sec => sec.items.forEach(it => {
      if (!metaById[it.id] || key[it.id] === undefined) return;
      scores[it.id] = scoreWebItem(it, metaById[it.id].pts, key[it.id], answers[it.id]).score;
    }));
    await updateDoc(mockRef(id), { scores, status: "graded", gradedAt: Date.now(), autoGraded: true });
  } catch (err) {
    if (showError) alert("自動採点できませんでした（" + (err?.message ?? err) + "）");
  }
}
function webCardBody(r, def, st, stats, pdfs) {
  const answers = r.answers ?? {};
  const answered = Object.values(answers).reduce((n, m) => n + Object.values(m ?? {}).filter(v => v !== "").length, 0);
  if (st === "assigned") {
    return `${role === "student" ? `<button class="primary block-btn" data-mock-start="${esc(r.id)}">受験する</button>` : ""}
      ${pdfs}`;
  }
  if (st === "started") {
    const end = new Date(r.startedAt + def.minutes * 60000);
    return `<p class="mock-timer-line" data-mock-timer="${esc(r.id)}">${mockTimeLeft(r, def)}</p>
      <p class="mock-note">${end.getHours()}:${String(end.getMinutes()).padStart(2, "0")} に自動で提出されます</p>
      ${role === "student" ? `<button class="primary block-btn" data-exam-open="${esc(r.id)}">続きから解く</button>`
        : `<p class="mock-note">受験中（マーク ${answered}か所）</p>`}
      ${pdfs}`;
  }
  if (st === "submitted" || st === "grading") {
    return `<p class="mock-note">採点中</p>
      <div class="actions"><button class="small outline" data-exam-grade="${esc(r.id)}">採点し直す</button></div>${pdfs}`;
  }
  const fieldOrder = [...new Set(def.items.map(i => i.field))];
  const pset = practiceSet(r, def);
  const pdone = pset.filter(it => r.practice?.[it.id]).length;
  return `${donutHTML(def, r.scores)}
    ${r.startedAt && r.submittedAt ? `<p class="mock-note">解答時間 ${fmtElapsed(r.submittedAt - r.startedAt)}${r.autoSubmitted ? "（時間切れ）" : ""}</p>` : ""}
    <p class="label mock-label">分野別</p>
    ${rateBars(stats.fields, fieldOrder)}
    ${stats.weak.length ? `<p class="label mock-label">苦手な単元</p>
      <div class="weak-chips">${stats.weak.slice(0, 6).map(w => `<span class="weak-chip">${esc(tagLabel(w.field, w.tag))}</span>`).join("")}</div>` : ""}
    ${pset.length && role !== "parent" ? `<button class="primary block-btn" data-practice-open="${esc(r.id)}">解き直し（${pset.length}問）${pdone ? `　${pdone}問できた` : ""}</button>` : ""}
    <div class="actions">
      <button class="small outline" data-exam-review="${esc(r.id)}">答案を見る</button>
      <button class="small outline" data-mock-result="${esc(r.id)}">成績表</button>
    </div>
    ${pdfs}`;
}

/* ---------- 毎日の単語帳：1日20問 → 1問ずつ4択 → 解説 → まちがえた単語は全部正解するまで復習 ---------- */
const VOCAB_BY_ID = Object.fromEntries(VOCAB.map(v => [`${v[0]}:${v[1]}`, v]));
const VOCAB_IDS = VOCAB.map(v => `${v[0]}:${v[1]}`);
const DAILY_N = 20;
// 今日の問題数：「毎日の英単語」の宿題の期間中は、その毎日の数（いちばん多いもの）。なければ20問
const vocabN = () => hwQuotaToday("daily-vocab") ?? DAILY_N;
const VOCAB_LEVELS = [{ lv: 1, name: "レベル1", sub: "英検準2級" }, { lv: 2, name: "レベル2", sub: "英検2級" }, { lv: 3, name: "レベル3", sub: "2級上位・熟語" }];
const idsOfLevel = (lv) => VOCAB_IDS.filter(id => LEVEL_OF[id] === lv);
// いま選んでいるレベル（決めていなければ、これまで解いた記録があれば2、なければ1）
const vocabLevel = () => vocab.level ?? (Object.keys(vocab.words ?? {}).length ? 2 : 1);
const BOX_DAYS = [1, 2, 4, 7, 15, 30];   // 正解するたびに次の出題までの日数をのばす（まちがえたら翌日）
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const addDays = (iso, n) => { const [y, m, d] = iso.split("-").map(Number); const t = new Date(y, m - 1, d + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
let vocab = { words: {}, days: {}, today: null };
let vocabChoices = null;   // いま出している問題の選択肢
// 先生のお試し：本物の記録（vocabReal）はそのままにして、別の入れ物で解く
let vocabTrial = false, vocabReal = null;
const vocabRef = () => doc(db, "students", currentSid, "vocab", "state");
const senses = (m) => String(m).replace(/（[^）]*）/g, "").split(/[、,]/).map(x => x.trim()).filter(Boolean);
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// 今日の問題：復習の時期が来た単語 → まだ出していない単語 の順
function pickDaily(n = vocabN()) {
  const t = localToday();
  const due = Object.entries(vocab.words).filter(([id, w]) => LEVEL_OF[id] && w.due <= t)
    .sort((a, b) => a[1].due.localeCompare(b[1].due) || (a[1].box ?? 0) - (b[1].box ?? 0)).map(([id]) => id);
  // 新しい単語は選んだレベルから（使い切ったら次のレベル→ほかのレベル）。復習は全レベルから
  const lv = vocabLevel(), order = [lv, ...[1, 2, 3].filter(x => x > lv), ...[1, 2, 3].filter(x => x < lv)];
  const fresh = order.flatMap(x => idsOfLevel(x).filter(id => !vocab.words[id]));
  const reviewN = Math.min(due.length, fresh.length ? Math.round(n * 0.6) : n);
  let ids = [...due.slice(0, reviewN), ...fresh.slice(0, n - reviewN)];
  if (ids.length < n) {
    const extra = Object.entries(vocab.words).filter(([id]) => LEVEL_OF[id] && !ids.includes(id))
      .sort((a, b) => (a[1].box ?? 0) - (b[1].box ?? 0)).map(([id]) => id);
    ids = [...ids, ...extra].slice(0, n);
  }
  return shuffle(ids);
}
// 選択肢（英検形式）：下線の語に最も意味が近い語＋同じ品詞の別の語3つ（英語）。
// まぎらわしい語（同じグループ・意味が重なる語・同じつづり）は入れない。各選択肢には解説用に日本語の意味をつける
const candsOf = (list) => list.flatMap(c => {
  const id = `${c[0]}:${c[1]}`, s = SYN[id];
  return [{ t: c[0], ja: c[2], pos: c[1], grp: c[5], src: id }, ...(s ? [{ t: s[0], ja: s[1], pos: c[1], grp: c[5], src: id }] : [])];
});
const VOCAB_CANDS = candsOf(VOCAB), HB_CANDS = [];   // HB_CANDS：日々トレの難しい語を出すときの候補（難しい語どうしで選ばせる）
const synOf = (id) => { const s = SYN[id]; return s ? { t: s[0], ja: s[1] } : { t: VOCAB_BY_ID[id][0], ja: VOCAB_BY_ID[id][2] }; };
// prev：前に出したときの選択肢（{ ch: まちがいの3語, pos: 正解の位置 }）。
// まちがえた単語をもう一度出すときに同じ問題にならないよう、まちがいの語をすべて入れかえ、正解の位置も変える
function makeChoices(id, prev) {
  const v = VOCAB_BY_ID[id], right = synOf(id), cands = HB_D[id] ? HB_CANDS : VOCAB_CANDS;
  const mine = new Set([...senses(v[2]), ...senses(right.ja)]);
  const bad = new Set([v[0], right.t].map(x => x.toLowerCase()));
  // 正解と同じ語・この単語を類義語にもつ単語は、その単語ごと（見出し語も類義語も）外す
  const near = new Set(cands.filter(c => bad.has(c.t.toLowerCase())).map(c => c.src));
  const ok = (c) => c.src !== id && !near.has(c.src) && !bad.has(c.t.toLowerCase()) && !(v[5] && c.grp === v[5]) && !senses(c.ja).some(s => mine.has(s));
  let pool = shuffle(cands.filter(c => c.pos === v[1] && ok(c)));
  if (pool.length < 3) pool = pool.concat(shuffle(cands.filter(c => c.pos !== v[1] && ok(c))));
  const used = new Set(prev?.ch ?? []);
  pool = [...pool.filter(c => !used.has(c.t)), ...pool.filter(c => used.has(c.t))];
  const picked = [];
  for (const c of pool) {
    if (picked.length === 3) break;
    // 同じ単語から2つ出したり、同じ語を2回出したりしない
    if (!picked.some(p => p.t === c.t || p.src === c.src || p.ja === c.ja)) picked.push(c);
  }
  const list = shuffle([right, ...picked.map(c => ({ t: c.t, ja: c.ja }))]);
  const at = list.indexOf(right);
  if (prev && at === prev.pos) { const j = (at + 1 + Math.floor(Math.random() * 3)) % 4; [list[at], list[j]] = [list[j], list[at]]; }
  return list;
}
async function saveVocab() {
  if (role !== "student" || vocabTrial || !loadedDocs.has("vocab")) return;
  try { await setDoc(vocabRef(), vocab); } catch {}
}
function vocabStreak() {
  let n = 0, d = localToday();
  if (!vocab.days?.[d]?.done) d = addDays(d, -1);
  while (vocab.days?.[d]?.done) { n++; d = addDays(d, -1); }
  return n;
}
// 習得の円グラフ：全単語のうち 定着（3回つづけて正解）・学習中（出たがまだ定着していない）・未学習
function vocabProgressHTML(learned, mastered, total = VOCAB_IDS.length, unit = "語") {
  const doing = learned - mastered, rest = total - learned;
  const pct = Math.round(mastered / total * 100);
  const C = 2 * Math.PI * 40, seg = (n) => n / total * C;
  const arc = (cls, len, off) => len > 0 ? `<circle class="${cls}" cx="50" cy="50" r="40" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}"/>` : "";
  return `<div class="vc-progress">
      <svg viewBox="0 0 100 100" class="vc-donut" role="img" aria-label="定着 ${pct}%">
        <circle class="bg" cx="50" cy="50" r="40"/>
        ${arc("m", seg(mastered), 0)}${arc("l", seg(doing), seg(mastered))}
        <text x="50" y="45" class="pct">${pct}<tspan class="unit">%</tspan></text>
        <text x="50" y="67" class="cap">定着</text>
      </svg>
      <div class="vc-legend">
        <p><i class="m"></i>定着<b>${mastered}</b>${unit}</p>
        <p><i class="l"></i>学習中<b>${doing}</b>${unit}</p>
        <p><i class="u"></i>未出題<b>${rest}</b>${unit}</p>
        <p class="vc-total">全${total}${unit}のうち <b>${Math.round(learned / total * 100)}%</b> が出題済み</p>
      </div>
    </div>
`;
}
// 苦手まとめ（成績タブの一番上。先生・保護者だけ）：指導で何を教えるかすぐ決められるように
// 英単語：レベル別の定着・1回目の正答率・何回もまちがえた単語。数学：mathWeakHTML()（数学の部分が作る）
function vocabWeakHTML() {
  const ws = Object.entries(vocab.words ?? {}).filter(([id]) => LEVEL_OF[id]);
  if (!ws.length) return "";
  const ok = ws.reduce((a, [, w]) => a + (w.ok ?? 0), 0), ng = ws.reduce((a, [, w]) => a + (w.ng ?? 0), 0);
  const lvPct = [1, 2, 3].map(l => { const ids = idsOfLevel(l); return ids.length ? Math.round(ids.filter(id => (vocab.words?.[id]?.box ?? 0) >= 3).length / ids.length * 100) : 0; });
  const weak = ws.filter(([, w]) => (w.ng ?? 0) >= 1).sort((a, b) => (b[1].ng ?? 0) - (a[1].ng ?? 0) || (a[1].box ?? 0) - (b[1].box ?? 0)).slice(0, 15);
  return `<section class="wk-sec">
      <p class="wk-h">英単語</p>
      <div class="wk-stats">
        <div><b>${ws.length}</b><span>出た単語</span></div>
        <div><b>${ok + ng ? Math.round(ok / (ok + ng) * 100) : 0}<small>%</small></b><span>1回目の正答率</span></div>
        ${lvPct.map((p, i) => `<div><b>${p}<small>%</small></b><span>レベル${i + 1} 定着</span></div>`).join("")}
      </div>
      ${weak.length ? `<p class="wk-sub">まちがえた回数が多い単語</p>
      <ul class="wk-list">${weak.map(([id, w]) => { const v = VOCAB_BY_ID[id]; return `<li><span class="wk-w">${esc(v[0])}</span><span class="wk-j">${esc(v[2])}</span><span class="wk-n">${w.ng}回</span><span class="wk-s ${(w.box ?? 0) >= 3 ? "ok" : ""}">${(w.box ?? 0) >= 3 ? "定着" : `L${LEVEL_OF[id]}`}</span></li>`; }).join("")}</ul>` : `<p class="wk-sub">まちがえた単語はまだありません</p>`}
    </section>`;
}
function renderWeakCard() {
  const card = $("weak-card");
  if (!card) return;
  if (!currentSid || role === "student") { card.hidden = true; return; }
  const v = vocabWeakHTML(), m = typeof mathWeakHTML === "function" ? mathWeakHTML() : "", e = typeof srWeakHTML === "function" ? srWeakHTML() : "";
  card.hidden = false;
  // 解放した数学のコース（ⅡB・ⅢC・難関大）も、解いた記録があれば同じ形で並べる
  const ext = typeof extMathWeakHTML === "function" ? extMathWeakHTML() : "";
  card.innerHTML = `<h3 class="h3-plain">苦手まとめ</h3>${v}${e}${m ? `<section class="wk-sec"><p class="wk-h wk-math">数学ⅠA</p>${m}</section>` : ""}${ext}${v || m || e || ext ? "" : `<p class="hint left">毎日の学習を解くと、ここに苦手がまとまります。</p>`}`;
}
// 英語・数学カードの見出し：タイトルの横に今日の分の横ゲージ（未実施 0/20 → とちゅう 7/20 → 復習 あと3 → 完了）
function cardHead(name, state, prog, text) {
  return `<div class="vc-head"><p class="vc-kicker">${name}</p>
      <div class="vc-gauge ${state}" role="img" aria-label="${esc(text)}"><div class="vc-bar"><div style="width:${prog}%"></div></div><span>${esc(text)}</span></div></div>`;
}
// レベルのボタン：「レベル1」と定着％だけ（英語・数学で同じ形）
const levelButtons = (kind, cur, pcts, disabled) => `<div class="mc-levels ${kind}" role="group" aria-label="レベル">${[1, 2, 3].map(l =>
  `<button type="button" class="mc-lv${l === cur ? " on" : ""}" data-${kind}-level="${l}" aria-pressed="${l === cur}" ${disabled ? "disabled" : ""}><b>レベル${l}</b><span>${pcts[l - 1]}%</span></button>`).join("")}</div>`;
// 英語・数学カードの「レベル・定着・この1週間」をたたむ。開いたかどうかは描き直しても残す
const cardMoreOpen = { vocab: false, math: false };
document.addEventListener("toggle", (e) => { const k = e.target?.dataset?.more; if (k) cardMoreOpen[k] = e.target.open; }, true);
const moreDetails = (key, label, html) => `<details class="vc-more" data-more="${key}" ${cardMoreOpen[key] ? "open" : ""}>
    <summary><span class="vc-more-t">くわしく見る</span><span class="vc-more-s">${label}</span></summary>${html}</details>`;
function renderVocabCard() {
  const card = $("vocab-card");
  if (!card) return;
  if (!currentSid) { card.hidden = true; return; }
  card.hidden = false;
  const t = localToday(), td = vocab.today?.date === t ? vocab.today : null, day = vocab.days?.[t];
  // 円グラフは選んでいるレベルの単語で数える。レベルのボタンにも各レベルの定着％
  const lv = vocabLevel(), statOf = (x) => { const ids = idsOfLevel(x); return { total: ids.length, learned: ids.filter(id => vocab.words?.[id]).length, mastered: ids.filter(id => (vocab.words?.[id]?.box ?? 0) >= 3).length }; };
  const cur = statOf(lv);
  const levelRow = levelButtons("vocab", lv, [1, 2, 3].map(x => { const st = statOf(x); return st.total ? Math.round(st.mastered / st.total * 100) : 0; }), role === "parent");
  const week = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const wk = ["日", "月", "火", "水", "木", "金", "土"];
  const weekRow = `<div class="vc-week">${week.map(d => {
    const [y, m, dd] = d.split("-").map(Number);
    return `<span class="vc-day${vocab.days?.[d]?.done ? " done" : ""}${d === t ? " today" : ""}"><small>${wk[new Date(y, m - 1, dd).getDay()]}</small>${vocab.days?.[d]?.done ? ICON_CHECK : "・"}</span>`;
  }).join("")}</div>`;
  // 今日の状態と横ゲージ
  const n = td?.ids.length ?? vocabN();
  let state, prog = 0, gtext;
  if (day?.done) { state = "done"; prog = 100; gtext = "完了"; }
  else if (td?.phase === "review") { state = "review"; prog = 100; gtext = `復習 あと${td.queue.length}`; }
  else if (td && (td.idx > 0 || td.answered)) { const k = td.idx + (td.answered ? 1 : 0); state = "doing"; prog = Math.round(k / n * 100); gtext = `${k}/${n}`; }
  else { state = "todo"; gtext = `0/${n}`; }
  let btn = "";
  if (role === "student") {
    btn = day?.done ? `<button type="button" class="outline vc-btn" data-vocab-open>今日の単語を見直す</button>`
      : `<button type="button" class="primary vc-btn" data-vocab-open>${state === "review" ? "復習を続ける" : state === "doing" ? "続きから" : "はじめる"}</button>`;
  } else if (role === "tutor") btn = `<button type="button" class="outline vc-btn" data-vocab-trial>お試しで解く（記録されません）</button>`;
  card.innerHTML = `
    ${cardHead("今日の英単語", state, prog, gtext)}
    ${levelRow}
    ${btn}
    ${vocabProgressHTML(cur.learned, cur.mastered, cur.total)}
    ${moreDetails("vocab", `${vocabStreak()}日連続・この1週間 ${week.filter(d => vocab.days?.[d]?.done).length}/7日`, `
    <div class="vc-stats two">
      <div><b>${vocabStreak()}</b><span>日連続</span></div>
      <div><b>${week.filter(d => vocab.days?.[d]?.done).length}<small> / 7日</small></b><span>この1週間</span></div>
    </div>
    <p class="vc-label">この1週間</p>
    ${weekRow}`)}`;
}
$("vocab-card")?.addEventListener("click", (e) => {
  if (e.target.closest("[data-vocab-open]")) openVocab();
  const lvb = e.target.closest("[data-vocab-level]");
  if (lvb && role !== "parent") setVocabLevel(Number(lvb.dataset.vocabLevel));
  if (e.target.closest("[data-vocab-trial]")) startVocabTrial();
});
// レベルを変える：今日の分をまだ始めていなければ、新しいレベルで作り直す。先生も生徒のレベルを決められる
async function setVocabLevel(lv) {
  if (!loadedDocs.has("vocab")) return;
  if (!VOCAB_LEVELS.some(L => L.lv === lv) || lv === vocabLevel()) return;
  vocab.level = lv;
  const td = vocab.today;
  if (td && td.date === localToday() && td.phase === "main" && td.idx === 0 && !td.answered) vocab.today = null;
  renderVocabCard();
  if (role === "student") return saveVocab();
  if (role === "tutor") { try { await setDoc(vocabRef(), { level: lv, ...(vocab.today ? {} : { today: null }) }, { merge: true }); } catch {} }
}
function startVocabTrial() {
  if (!vocabTrial) vocabReal = vocab;
  vocabTrial = true;
  const lv = vocabLevel();
  vocab = { level: lv, words: {}, days: {}, today: { date: localToday(), ids: shuffle(idsOfLevel(lv)).slice(0, DAILY_N), idx: 0, results: {}, phase: "main", queue: [], answered: null } };
  vocabChoices = null;
  $("vocab-view").hidden = false;
  document.body.classList.add("exam-open");
  renderVocab();
}

function openVocab() {
  if (!waitLoaded("vocab")) return;
  const t = localToday(), td0 = vocab.today;
  const untouched0 = td0?.phase === "main" && td0.idx === 0 && !td0.answered;
  if (td0?.date !== t || (untouched0 && td0.ids.length !== vocabN())) {
    vocab.today = { date: t, ids: pickDaily(), idx: 0, results: {}, phase: "main", queue: [], answered: null };
    saveVocab();
  }
  vocabChoices = null;
  $("vocab-view").hidden = false;
  document.body.classList.add("exam-open");
  renderVocab();
}
function closeVocab() {
  stopSpeak();
  setTimeout(() => { renderHomework(); renderCalendarFeed(); }, 0);
  setTimeout(renderCalendars, 0);
  if (vocabTrial) { vocab = vocabReal ?? { words: {}, days: {}, today: null }; vocabTrial = false; }
  $("vocab-view").hidden = true;
  document.body.classList.remove("exam-open");
  renderVocabCard();
}
$("vocab-close").addEventListener("click", closeVocab);

// 例文の中のその単語（活用形も）を目立たせる
// 例文の中のその単語の形（EX の form。なければ活用形を推測）
function formOf(id) {
  if (EX[id]?.form) return EX[id].form;
  const v = VOCAB_BY_ID[id], word = v[0], stem = word.length >= 4 ? word.replace(/(e|y)$/, "") : word;
  return v[3].match(new RegExp(`\\b(${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[a-z]*)`, "i"))?.[1] ?? word;
}
// 例文の form の部分（1か所）を html に置きかえる
function markForm(sentence, form, html) {
  const e = esc(sentence), f = esc(form);
  const re = new RegExp(`(^|[^A-Za-z])(${f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(?=[^A-Za-z]|$)`);
  return re.test(e) ? e.replace(re, (m, a, b) => a + html(b)) : e;
}
function highlightWord(sentence, word) {
  const stem = word.length >= 4 ? word.replace(/(e|y)$/, "") : word;
  const re = new RegExp(`\\b(${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[a-z]*)`, "gi");
  return esc(sentence).replace(re, "<mark>$1</mark>");
}
// 問題文：例文の中のその単語に下線を引く（英検の形）
function underlineWord(sentence, word) {
  const stem = word.length >= 4 ? word.replace(/(e|y)$/, "") : word;
  const re = new RegExp(`\\b(${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[a-z]*)`, "i");
  return esc(sentence).replace(re, `<u class="vq-ul">$1</u>`);
}
// 英語の読み上げ（端末の音声。使えない端末ではボタンを出さない）
const canSpeak = "speechSynthesis" in window;
// 端末にある英語の声のうち、なめらかな声を優先して選ぶ（がさがさした簡易音声を避ける）
let bestVoice = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang));
  if (!vs.length) return null;
  const score = (v) => {
    const n = v.name;
    let p = 0;
    if (/premium|enhanced|neural|natural/i.test(n)) p += 50;          // 高品質版
    if (/Google US English|Samantha|Ava|Allison|Susan|Zoe|Nicky|Evan|Tom|Karen|Daniel|Serena|Moira/i.test(n)) p += 20;
    if (/en[-_]US/i.test(v.lang)) p += 10;
    if (v.localService) p += 3;
    if (/compact|eloquence|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Whisper|Zarvox|Trinoids|Organ|Junior|Ralph|Fred|Kathy|Jester|Superstar|Grandma|Grandpa|Flo|Reed|Rocko|Sandy|Shelley|Eddy|Good News/i.test(n)) p -= 60;  // 機械的・おもしろ系の声
    if (/[^\x00-\x7F]/.test(n.replace(/\s*\(.*\)$/, ""))) p -= 60;   // 「ささやき声」など日本語名の効果音系の声
    return p;
  };
  return vs.sort((a, b) => score(b) - score(a))[0];
}
if (canSpeak) {
  bestVoice = pickVoice();
  speechSynthesis.addEventListener?.("voiceschanged", () => { bestVoice = pickVoice(); });
}
// 日本語の声（意味の読み上げ用）：高品質で自然な声を優先
let jaVoice = null;
function pickJaVoice() {
  const vs = speechSynthesis.getVoices().filter(v => /^ja[-_]/i.test(v.lang));
  const score = (v) => (/premium|enhanced|neural|natural/i.test(v.name) ? 50 : 0) + (/Kyoko|O-ren|Otoya|Hattori|Google/i.test(v.name) ? 20 : 0) + (v.localService ? 3 : 0);
  return vs.sort((a, b) => score(b) - score(a))[0] ?? null;
}
if (canSpeak) speechSynthesis.addEventListener?.("voiceschanged", () => { jaVoice = pickJaVoice(); });
// 英語と日本語をつづけて読む（[文, "en" | "ja"] の並び）
function speakSeq(parts) {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  bestVoice ??= pickVoice(); jaVoice ??= pickJaVoice();
  for (const [text, lang] of parts) {
    const u = new SpeechSynthesisUtterance(text);
    const vo = lang === "ja" ? jaVoice : bestVoice;
    if (vo) u.voice = vo;
    u.lang = vo?.lang ?? (lang === "ja" ? "ja-JP" : "en-US");
    u.rate = lang === "ja" ? 1 : 0.88;
    speechSynthesis.speak(u);
  }
}
// 自然な声の音声ファイル（tools/make_vocab_audio.py で作成）：単語・例文＝Kokoro（英語）、意味＝VOICEVOX:冥鳴ひまり（日本語）
// ファイルが読めないときだけ端末の読み上げに切り替える
const POS_ABBR = { 動: "v", 名: "n", 形: "a", 副: "r", 熟: "i" };
const audioUrl = (v, k) => `./moshi/audio/${v[0].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${POS_ABBR[v[1]]}-${k}.mp3`;
const AUDIO_BY_TEXT = new Map();
VOCAB.forEach(v => { AUDIO_BY_TEXT.set(v[0], audioUrl(v, "w")); AUDIO_BY_TEXT.set(v[3], audioUrl(v, "s")); });
const player = typeof Audio === "function" ? new Audio() : null;
let playQueue = [], playTimer = null;
function playClips(items) {   // items: [{ url, text, lang }]
  stopSpeak();
  if (!player) return speakSeq(items.map(it => [it.text, it.lang]));
  playQueue = items.slice();
  playNext();
}
function playNext() {
  const it = playQueue.shift();
  if (!it) return;
  const fallback = () => { const rest = [it, ...playQueue]; playQueue = []; speakSeq(rest.map(x => [x.text, x.lang])); };
  player.onended = () => { playTimer = setTimeout(playNext, 250); };
  player.onerror = fallback;
  player.src = it.url;
  player.play()?.catch?.(e => { if (e?.name !== "AbortError") fallback(); });
}
// 解説に入ったら「単語 → 意味 → 例文」を自動で読み上げる（オフにもできる。端末に記憶）
const autoSpeakOn = () => { try { return localStorage.getItem("vocabAutoSpeak") !== "0"; } catch { return true; } };
const jaRead = (m) => String(m).replace(/[（）()～〜]/g, "");
function autoSpeakVocab(v) {
  if (!autoSpeakOn()) return;
  playClips([{ url: audioUrl(v, "w"), text: v[0], lang: "en" }, { url: audioUrl(v, "m"), text: jaRead(v[2]), lang: "ja" }, { url: audioUrl(v, "s"), text: v[3], lang: "en" }]);
}
function stopSpeak() {
  if (canSpeak) speechSynthesis.cancel();
  playQueue = []; clearTimeout(playTimer);
  if (player) { player.onended = player.onerror = null; player.pause(); }
}
function speak(text) {
  const url = AUDIO_BY_TEXT.get(text);
  if (url) return playClips([{ url, text, lang: "en" }]);
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  bestVoice ??= pickVoice();
  if (bestVoice) u.voice = bestVoice;
  u.lang = bestVoice?.lang ?? "en-US"; u.rate = 0.88; u.pitch = 1;
  speechSynthesis.speak(u);
}
// 絵文字は使わず、線の図形（SVG）で表す
const ICON_SPEAK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>`;
const ICON_CHECK = `<svg viewBox="0 0 24 24" class="ic-check" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const ICON_CROSS = `<svg viewBox="0 0 24 24" class="ic-check" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>`;
const POS_NAME = { 動: "動詞", 名: "名詞", 形: "形容詞", 副: "副詞", 熟: "熟語" };
const speakBtn = (text, label) => canSpeak || AUDIO_BY_TEXT.has(text) ? `<button type="button" class="speak-btn" data-speak="${esc(text)}">${ICON_SPEAK}<span>${label}</span></button>` : "";
// 豆知識は「。」ごとに区切って箇条書きにする
const tipList = (tip) => String(tip).split("。").map(x => x.trim()).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join("");
// 出題の形式：英検の「空所補充」（blank）と「下線の語に近い意味」（syn）。
// 初めては空所補充。そのあとは前回とちがう形式にし、同じ日のまちがい直しでは空所補充を2回出さない（同じ問題にしない）
function vocabFmt(id) {
  if (!EX[id]?.d?.length) return "syn";
  const td = vocab.today, w = vocab.words?.[id];
  if (td?.phase === "review") return (td.blankSeen ?? []).includes(id) ? "syn" : "blank";
  return w?.lastFmt === "blank" ? "syn" : "blank";
}
function makeBlankChoices(id, prevPos) {
  const v = VOCAB_BY_ID[id];
  const list = shuffle([{ t: formOf(id), ja: v[2] }, ...EX[id].d.map(([t, ja]) => ({ t, ja }))]);
  const at = list.findIndex(c => c.t === formOf(id));
  if (prevPos != null && at === prevPos) { const j = (at + 1 + Math.floor(Math.random() * 3)) % 4; [list[at], list[j]] = [list[j], list[at]]; }
  return list;
}
const rightOf = (id, fmt) => fmt === "blank" ? { t: formOf(id), ja: VOCAB_BY_ID[id][2] } : synOf(id);
function vocabQuestionHTML(id, answered) {
  const v = VOCAB_BY_ID[id];
  if (!vocabChoices || vocabChoices.id !== id) {
    const fmt = vocabFmt(id), w = vocab.words?.[id];
    vocabChoices = { id, fmt, list: fmt === "blank" ? makeBlankChoices(id, w?.bpos) : makeChoices(id, w?.prev) };
  }
  const list = vocabChoices.list;
  if (answered) return vocabAnswerHTML(v, answered, answered.list ?? list);
  if (vocabChoices.fmt === "blank") return `<div class="vq">
      <p class="vq-ask">次の英文の（　　）に入れるのに最も適切なものを、1から4の中から一つ選びなさい。</p>
      <div class="vq-sentence"><p class="vq-stem">${markForm(v[3], formOf(id), () => `<span class="vq-blank">(　　　　)</span>`)}</p></div>
      <div class="vq-choices">${list.map((c, i) =>
        `<button type="button" class="vq-choice en" data-vq-pick="${i}"><span class="cnum">${i + 1}</span>${esc(c.t)}</button>`).join("")}</div>
    </div>`;
  return `<div class="vq">
      <p class="vq-ask">次の英文の下線部の語に最も意味が近いものを、1から4の中から一つ選びなさい。</p>
      <div class="vq-sentence"><p class="vq-stem">${markForm(v[3], formOf(id), (b) => `<u class="vq-ul">${b}</u>`)}</p>${speakBtn(v[3], "例文を聞く")}</div>
      <div class="vq-choices">${list.map((c, i) =>
        `<button type="button" class="vq-choice en" data-vq-pick="${i}"><span class="cnum">${i + 1}</span>${esc(c.t)}</button>`).join("")}</div>
    </div>`;
}
// 解答・解説の画面（問題とは別の画面）
// 上から「結果 → 覚える1枚（単語 ≒ 類義語・意味）→ 例文 → 選択肢のふり返り → 覚え方」の順
/* 解説の画面（毎日の学習・毎週テスト・月一模試で共通）。参考書のように、文字だけを上から順に並べる：
   ○× → 語・英文（数学は問題）→ 選択肢（数学は答え）→ 解説。色つきの箱・左の線・札・丸番号は使わず、同じ内容を2回出さない */
const exMark = (ok, label, side = "") => `<p class="ex-mark ${ok ? "ok" : "ng"}">${ok ? ICON_CIRCLE : ICON_CROSS}${label ?? (ok ? "正解" : "不正解")}${side}</p>`;
const exSec = (name, html, side = "") => `<section class="ex-sec"><h4>${name}${side}</h4>${html}</section>`;
const exText = (t) => `<p class="ex-t">${esc(t)}</p>`;
const exWord = (w, ja, note = "", side = "") => `<p class="ex-w">${note ? `<small>${note}</small>` : ""}<b>${esc(w)}</b>${side}<span class="ex-wj${side ? " row" : ""}">${esc(ja)}</span></p>`;
const exLine = (html, ja) => `<p class="vq-ex">${html}</p>${ja ? `<p class="vq-exj">${esc(ja)}</p>` : ""}`;
// 選択肢：list＝[{ t, ja }]、right＝正解の番号、pick＝選んだ番号（0から。答えていなければ -1）。cls "ja" は選択肢が日本語のとき
const exChoices = (list, right, pick, cls = "") => exSec("選択肢", `<ol class="ex-ch ${cls}">${list.map((c, i) => `<li>${i === right ? ICON_CIRCLE : i === pick ? ICON_CROSS : "<i></i>"}<span>${i + 1}</span><b>${esc(c.t)}</b>${c.ja ? `<small>${esc(c.ja)}</small>` : ""}</li>`).join("")}</ol>`,
  pick >= 0 && pick !== right ? "<small>× があなたの答え</small>" : "");
function vocabAnswerHTML(v, answered, list) {
  const id = `${v[0]}:${v[1]}`, right = rightOf(id, answered.fmt ?? "syn"), syn = synOf(id), pick = list.findIndex(c => c.t === answered.pick);
  return `<div class="vq ex">
      ${exMark(answered.ok, pick < 0 ? "未回答" : undefined, player || canSpeak ? `<button type="button" class="vx-auto${autoSpeakOn() ? " on" : ""}" data-auto-speak aria-pressed="${autoSpeakOn()}">${ICON_SPEAK}<span>自動読み上げ ${autoSpeakOn() ? "オン" : "オフ"}</span></button>` : "")}
      ${exWord(v[0], `${v[2]}（${POS_NAME[v[1]] ?? v[1]}）`, "", speakBtn(v[0], "発音"))}
      ${syn.t === v[0] ? "" : exWord(syn.t, syn.ja, "近い意味の語")}
      ${exSec("例文", exLine(markForm(v[3], formOf(id), (b) => `<mark>${b}</mark>`), v[4]), speakBtn(v[3], "聞く"))}
      ${exChoices(list, list.findIndex(c => c.t === right.t), pick)}
      ${v[6] ? exSec("覚え方", exText(v[6])) : ""}
      <p class="vx-credit">音声：Kokoro（英語）／VOICEVOX:冥鳴ひまり（日本語）</p>
    </div>`;
}
// 結果画面の単語リスト（単語 ≒ 類義語・意味）
function vocabWordRows(ids, td) {
  return `<ul class="vx-rows">${ids.map(id => {
    const v = VOCAB_BY_ID[id], ok = td.results[id];
    return `<li class="${ok ? "ok" : "ng"}">${ok ? ICON_CHECK : ICON_CROSS}<span class="vr-w">${esc(v[0])}<small> ≒ ${esc(synOf(id).t)}</small></span><span class="vr-j">${esc(v[2])}</span></li>`;
  }).join("")}</ul>`;
}
// 正解は ○、不正解は ✕ を、線を描くアニメーションで大きく見せる
const ICON_CIRCLE = `<svg viewBox="0 0 24 24" class="ic-check" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/></svg>`;
function showMark(ok, host = "vocab-view") {
  return new Promise(resolve => {
    const el = document.createElement("div");
    el.className = "mark-pop " + (ok ? "ok" : "ng");
    el.innerHTML = ok
      ? `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="36"/></svg><p>正解</p>`
      : `<svg viewBox="0 0 100 100"><path d="M26 26 L74 74"/><path d="M74 26 L26 74" class="second"/></svg><p>不正解</p>`;
    $(host).appendChild(el);
    setTimeout(() => { el.classList.add("out"); }, 750);
    setTimeout(() => { el.remove(); resolve(); }, 1000);
  });
}
function renderVocab() {
  const td = vocab.today;
  if (!td) return;
  $("vocab-title").textContent = vocabTrial ? "【お試し】今日の英単語（記録されません）" : "今日の英単語";
  const n = td.ids.length;
  const body = $("vocab-body");
  if (td.phase === "main" && td.idx < n) {
    const id = td.ids[td.idx];
    $("vocab-progress").textContent = `${td.idx + 1} / ${n}問`;
    const answered = td.answered?.id === id ? td.answered : null;
    body.innerHTML = `<div class="pr-progress"><div style="width:${Math.round(td.idx / n * 100)}%"></div></div>
      ${vocabQuestionHTML(id, answered)}
      ${answered ? `<div class="pr-nav"><button type="button" class="primary big-action" data-vq-next>${td.idx === n - 1 ? "結果を見る" : "次の問題へ →"}</button></div>` : ""}`;
  } else if (td.phase === "main") {
    const wrong = td.ids.filter(id => td.results[id] === false);
    const ok = n - wrong.length;
    $("vocab-progress").textContent = `${ok} / ${n}問 正解`;
    body.innerHTML = `<div class="pr-done">
        <p class="pr-done-title">${wrong.length ? `${n}問おわり！` : "全問正解！"}</p>
        <p class="pr-done-score">${ok}<small> / ${n}問 正解</small></p>
        ${wrong.length ? `<p class="mock-note">まちがえた単語 ${wrong.length}語を、全部正解するまで復習します。</p>
          ${vocabWordRows(wrong, td)}
          <div class="pr-done-actions"><button type="button" class="primary big-action" data-vq-review>復習をはじめる</button></div>`
        : `<div class="pr-done-actions"><button type="button" class="primary big-action" data-vq-finish>完了にする</button></div>`}
      </div>`;
  } else if (td.phase === "review" && td.queue.length) {
    const id = td.queue[0];
    const answered = td.answered?.id === id ? td.answered : null;
    $("vocab-progress").textContent = `復習 のこり${td.queue.length}語`;
    body.innerHTML = `<p class="vq-review-tag">まちがえた単語の復習（全部正解するまで続きます）</p>
      ${vocabQuestionHTML(id, answered)}
      ${answered ? `<div class="pr-nav"><button type="button" class="primary big-action" data-vq-next>${answered.ok && td.queue.length === 1 ? "完了！" : "次へ →"}</button></div>` : ""}`;
  } else {
    const day = vocab.days?.[td.date];
    $("vocab-progress").textContent = "完了";
    body.innerHTML = `<div class="pr-done">
        <p class="pr-done-title">${vocabTrial ? "お試し 完了！" : "今日の英単語 完了！"}</p>
        ${vocabTrial ? "" : `<p class="pr-done-score">${vocabStreak()}<small> 日連続</small></p>`}
        <p class="mock-note">1回目で ${day?.first ?? "-"}/${day?.total ?? n} 問正解。また明日！</p>
        <p class="vx-rows-h">今日の${td.ids.length}語（まちがえた単語は、次は別の選択肢で出ます）</p>
        ${vocabWordRows(td.ids, td)}
        <div class="pr-done-actions">
          ${vocabTrial ? `<button type="button" class="primary" data-vq-trial-again>もう一度（別の${DAILY_N}問）</button>` : ""}
          <button type="button" class="outline" data-vq-close>閉じる</button></div>
      </div>`;
  }
  body.scrollTop = 0;
}
$("vocab-body").addEventListener("click", async (e) => {
  const sp = e.target.closest("[data-speak]");
  if (sp) { speak(sp.dataset.speak); return; }
  const td = vocab.today;
  if (e.target.closest("[data-vq-trial-again]")) return startVocabTrial();
  if (!td || (role !== "student" && !vocabTrial)) { if (e.target.closest("[data-vq-close]")) closeVocab(); return; }
  const pick = e.target.closest("[data-vq-pick]");
  if (pick && !td.answered) {
    const id = td.phase === "main" ? td.ids[td.idx] : td.queue[0];
    const v = VOCAB_BY_ID[id];
    const fmt = vocabChoices.fmt ?? "syn";
    const right = rightOf(id, fmt).t;
    const choice = vocabChoices.list[Number(pick.dataset.vqPick)].t;
    const ok = choice === right;
    td.answered = { id, pick: choice, ok, list: vocabChoices.list, fmt };
    if (fmt === "blank") td.blankSeen = [...new Set([...(td.blankSeen ?? []), id])];
    if (td.phase === "main") {
      td.results[id] = ok;
      // 次に出す日：正解なら間をあけ、まちがえたら翌日
      const w = vocab.words[id] ?? { box: 0, ok: 0, ng: 0 };
      w.box = ok ? Math.min((w.box ?? 0) + 1, BOX_DAYS.length - 1) : 0;
      w.due = addDays(td.date, ok ? BOX_DAYS[w.box] : 1);
      w[ok ? "ok" : "ng"] = (w[ok ? "ok" : "ng"] ?? 0) + 1;
      w.last = td.date;
      vocab.words[id] = w;
    }
    // 今回の選択肢を覚えておき、次に出すとき（復習・後日）は別の選択肢にする
    const ww = vocab.words[id];
    if (ww) {
      ww.lastFmt = fmt;
      if (fmt === "blank") ww.bpos = vocabChoices.list.findIndex(c => c.t === right);
      else ww.prev = { ch: vocabChoices.list.filter(c => c.t !== right).map(c => c.t), pos: vocabChoices.list.findIndex(c => c.t === right) };
    }
    navigator.vibrate?.(ok ? 30 : [60, 40, 60]);
    $("vocab-body").querySelectorAll("[data-vq-pick]").forEach(b => {
      b.disabled = true;
      const c = vocabChoices.list[Number(b.dataset.vqPick)].t;
      if (c === right) b.classList.add("correct"); else if (b === pick) b.classList.add("wrong");
    });
    saveVocab();
    autoSpeakVocab(v);
    await showMark(ok);
    renderVocab();
    return;
  }
  const auto = e.target.closest("[data-auto-speak]");
  if (auto) {
    const on = !autoSpeakOn();
    try { localStorage.setItem("vocabAutoSpeak", on ? "1" : "0"); } catch {}
    auto.classList.toggle("on", on); auto.setAttribute("aria-pressed", on);
    auto.querySelector("span").textContent = `自動読み上げ ${on ? "オン" : "オフ"}`;
    const id = td.answered?.id;
    if (on && id) autoSpeakVocab(VOCAB_BY_ID[id]); else stopSpeak();
    return;
  }
  if (e.target.closest("[data-vq-next]") && td.answered) {
    stopSpeak();
    if (td.phase === "main") td.idx++;
    else {
      // 復習：正解ならその単語は終わり、まちがえたら列の最後へ
      const id = td.queue.shift();
      if (!td.answered.ok) td.queue.push(id);
      if (!td.queue.length) finishVocab();
    }
    td.answered = null; vocabChoices = null;
    renderVocab(); saveVocab();
    return;
  }
  if (e.target.closest("[data-vq-review]")) {
    td.phase = "review";
    td.queue = shuffle(td.ids.filter(id => td.results[id] === false));
    td.answered = null; vocabChoices = null;
    renderVocab(); saveVocab();
    return;
  }
  if (e.target.closest("[data-vq-finish]")) { finishVocab(); renderVocab(); saveVocab(); return; }
  if (e.target.closest("[data-vq-close]")) closeVocab();
});
function finishVocab() {
  const td = vocab.today;
  td.phase = "done";
  const first = td.ids.filter(id => td.results[id]).length;
  vocab.days = { ...(vocab.days ?? {}), [td.date]: { done: true, first, total: td.ids.length, finishedAt: Date.now() } };
}

/* ---------- 毎日シリーズ（先生が解放）：英文法・英文解釈・英語長文（ここ）／数学ⅡB・ⅢC・難関大（数学の部分が作る） ----------
   解放の記録は生徒のドキュメント students/{sid}.unlocked（配列）。英語3つの記録は students/{sid}/series/{key}。
   流れは英単語と同じ：今日の分 → まちがえた問題は選択肢を並べかえて全部正解するまで → 完了。正解するたびに次の出題をあける */
const SERIES = [
  { key: "vocab", subj: "english", short: "英単語", builtin: true },
  { key: "math-1a", subj: "math", short: "数学ⅠA", builtin: true },
  // kind：問題の形（blank＝（　）に入る語、ul-ja＝下線部の意味を日本語から、ul-en＝下線部に近い語を英語から、reading＝長文と設問）
  { key: "en-hard", subj: "english", short: "難単語", name: "今日の難単語", unit: "語", n: 10, kind: "ul-en" },
  { key: "en-idiom", subj: "english", short: "英熟語", name: "今日の英熟語", unit: "問", n: 10, kind: "ul-ja" },
  { key: "en-grammar", subj: "english", short: "英文法", name: "今日の英文法", unit: "問", n: 10, kind: "blank" },
  { key: "en-interp", subj: "english", short: "英文解釈", name: "今日の英文解釈", unit: "問", n: 5, kind: "ul-ja" },
  { key: "en-reading", subj: "english", short: "英語長文", name: "今日の英語長文", unit: "題", n: 1, kind: "reading" },
  { key: "en-ultra", subj: "english", short: "超長文", name: "今日の超長文", unit: "題", n: 1, kind: "reading" },
  { key: "math-2b", subj: "math", short: "数学ⅡB", ext: true },
  { key: "math-3c", subj: "math", short: "数学ⅢC", ext: true },
  { key: "math-adv", subj: "math", short: "難関大数学", ext: true },
];
const SERIES_BY = Object.fromEntries(SERIES.map(s => [s.key, s]));
// 英単語・数学ⅠAは、はじめから解放（先生が「しまう」と students/{sid}.locked に入る）
const SERIES_DEFAULT_ON = new Set(["vocab", "math-1a"]);
// 宿題「毎日の○○」の期間中は、先生の設定にかかわらず解放する
const seriesForced = (key) => { const t = today(); return homework.some(r => DAILY_HW[r.type]?.series === key && hwDays(r).includes(t)); };
// 毎日の数：宿題の期間中はその数、なければ決まった数
const srN = (key) => hwQuotaToday(`daily-${key}`) ?? SERIES_BY[key].n;
// 英語の問題データ（約700KB）は、英語のシリーズが解放されているときだけ読み込む（アプリを開くのを速くする）
const EN_FILE_VARS = { "en-grammar": "EN_GRAMMAR", "en-interp": "EN_INTERP", "en-reading": "EN_READING", "en-idiom": "EN_IDIOM", "en-hard": "EN_HARD", "en-ultra": "EN_ULTRA" };
const EN_DATA = Object.fromEntries(Object.keys(EN_FILE_VARS).map(k => [k, []]));
let enLoading = null;
function loadEn() {
  return enLoading ??= import("./moshi/en_series.js").then(m => {
    Object.entries(EN_FILE_VARS).forEach(([k, v]) => {
      EN_DATA[k] = m[v] ?? [];
      EN_BY_ID[k] = Object.fromEntries(EN_DATA[k].map(x => [x.id, x]));
    });
    renderSeriesCards(); renderWeakCard();
  }).catch(() => { enLoading = null; });
}
const isRead = (key) => SERIES_BY[key]?.kind === "reading";
const EN_BY_ID = Object.fromEntries(Object.entries(EN_DATA).map(([k, list]) => [k, Object.fromEntries(list.map(x => [x.id, x]))]));
const curStudent = () => students.find(s => s.id === currentSid);
// 今の生徒でそのシリーズが解放されているか（数学の部分もこれを使う）
const seriesOn = (key) => {
  if (seriesForced(key)) return true;
  const st = curStudent() ?? {};
  return SERIES_DEFAULT_ON.has(key) ? !(st.locked ?? []).includes(key) : (st.unlocked ?? []).includes(key);
};
const sr = {};          // key → { items, days, today, level }
let srOpen = null, srTrial = false, srReal = null;
const srRef = (key) => doc(db, "students", currentSid, "series", key);
const srState = (key) => sr[key] ?? (sr[key] = { items: {}, days: {}, today: null, level: null });
const srLevel = (key) => srState(key).level ?? 1;
// 長文は「題」で記録し、問題は「r01:0」のように題と設問の番号で出す
const srRefsOf = (key, id) => isRead(key) ? EN_BY_ID[key][id].qs.map((_, i) => `${id}:${i}`) : [id];
const srItemOf = (key, ref) => isRead(key) ? ref.split(":")[0] : ref;
function srPick(key) {
  const st = srState(key), data = EN_DATA[key], byId = EN_BY_ID[key], n = srN(key), t = localToday();
  const due = Object.entries(st.items).filter(([id, w]) => byId[id] && !byId[id].x && w.due <= t)
    .sort((a, b) => a[1].due.localeCompare(b[1].due) || (a[1].box ?? 0) - (b[1].box ?? 0)).map(([id]) => id);
  const lv = srLevel(key), order = [lv, ...[1, 2, 3].filter(x => x > lv), ...[1, 2, 3].filter(x => x < lv)];
  const fresh = order.flatMap(x => data.filter(d => d.lv === x && !st.items[d.id]).map(d => d.id));
  const reviewN = Math.min(due.length, fresh.length ? Math.max(n === 1 ? 0 : 1, Math.round(n * 0.4)) : n);
  let ids = [...due.slice(0, reviewN), ...fresh.slice(0, n - reviewN)];
  // 長文：復習の時期が来た題があっても、新しい題を優先する
  if (isRead(key)) ids = [...fresh, ...due].slice(0, n);
  if (ids.length < n) ids = [...ids, ...Object.keys(st.items).filter(id => byId[id] && !byId[id].x && !ids.includes(id)).sort((a, b) => (st.items[a].box ?? 0) - (st.items[b].box ?? 0))].slice(0, n);
  return isRead(key) ? ids : shuffle(ids);
}
// 選択肢の並び（データは先頭が正解）。前に出したときと正解の位置を変える
function srOrder(prevAt) {
  let o = shuffle([0, 1, 2, 3]);
  if (prevAt != null && o.indexOf(0) === prevAt) { const at = o.indexOf(0), j = (at + 1 + Math.floor(Math.random() * 3)) % 4; [o[at], o[j]] = [o[j], o[at]]; }
  return o;
}
async function srSave(key) {
  if (role !== "student" || srTrial || !loadedDocs.has(key)) return;
  try { await setDoc(srRef(key), sr[key]); } catch {}
}
function srStreak(key) {
  const days = srState(key).days ?? {}; let n = 0, d = localToday();
  if (!days[d]?.done) d = addDays(d, -1);
  while (days[d]?.done) { n++; d = addDays(d, -1); }
  return n;
}
function srWatch() {
  SERIES.filter(s => !s.ext && !s.builtin).forEach(s => {
    unsubs.push(onSnapshot(srRef(s.key), snap => {
      const d = snap.exists() ? snap.data() : {};
      const data = { items: d.items ?? {}, days: d.days ?? {}, today: d.today ?? null, level: d.level ?? null };
      loadedDocs.add(s.key);
      if (srTrial && srOpen === s.key) { srReal = data; return; }
      if (role === "student" && srOpen === s.key) return;   // 解いている最中は上書きしない
      sr[s.key] = data;
      renderSeriesCards();
      renderWeakCard();
      renderCalendars();
      if (homework.some(r => DAILY_HW[r.type]?.series === s.key)) { renderHomework(); renderCalendarFeed(); }
    }));
  });
}
// 鍵（まだ解放していないシリーズ）
const ICON_LOCK = `<svg viewBox="0 0 24 24" class="su-lock" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7"/><circle cx="12" cy="15.3" r="1.3" class="dot"/></svg>`;
// 先生：解放する・しまう（宿題タブ「毎日の学習」の一番上）
function renderSeriesUnlock() {
  const box = $("series-unlock");
  if (!box) return;
  if (role !== "tutor" || !currentSid) { box.hidden = true; return; }
  box.hidden = false;
  const n = SERIES.filter(s => seriesOn(s.key)).length;
  const chip = (s) => {
    const forced = seriesForced(s.key), on = seriesOn(s.key);
    return `<button type="button" class="su-chip${on ? " on" : ""}${forced ? " forced" : ""}" data-unlock="${s.key}" aria-pressed="${on}" ${forced ? "disabled" : ""}>${on ? ICON_CHECK : ICON_LOCK}${s.short}${forced ? `<small>宿題中</small>` : ""}</button>`;
  };
  const group = (subj, label) => `<div class="su-row"><span class="su-subj ${subj}">${label}</span><div class="su-chips">${SERIES.filter(s => s.subj === subj).map(chip).join("")}</div></div>`;
  if (!("unlock" in cardMoreOpen)) cardMoreOpen.unlock = false;
  box.innerHTML = `<details class="su-box" data-more="unlock"${cardMoreOpen.unlock ? " open" : ""}><summary><b>毎日シリーズを解放</b><span>${n}個 解放中</span></summary>
    ${group("english", "英語")}${group("math", "数学")}
    ${SERIES.some(s => seriesForced(s.key)) ? `<p class="su-legend"><i></i>橙＝宿題に出しているので、期間中は解放したまま</p>` : ""}</details>`;
}
$("series-unlock")?.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-unlock]");
  if (!b || role !== "tutor" || !currentSid) return;
  const key = b.dataset.unlock, st = curStudent() ?? {};
  if (seriesForced(key)) return;
  b.disabled = true;
  // 英単語・数学ⅠAは、はじめから解放（しまうと locked に入る）。ほかは解放すると unlocked に入る
  const patch = SERIES_DEFAULT_ON.has(key)
    ? { locked: (st.locked ?? []).includes(key) ? arrayRemove(key) : arrayUnion(key) }
    : { unlocked: (st.unlocked ?? []).includes(key) ? arrayRemove(key) : arrayUnion(key) };
  try { await updateDoc(doc(db, "students", currentSid), patch); }
  catch { alert("保存できませんでした。通信を確かめてください。"); b.disabled = false; }
});
// 英語3つのカード（英単語カードと同じ形：見出しの横に今日のゲージ・レベル・ボタン・円グラフ・くわしく）
function renderSeriesCards() {
  renderSeriesUnlock();
  const host = $("series-cards");
  if (!host) return;
  renderWeekly();
  ["math-2b", "math-3c", "math-adv"].forEach(k => { const el = $(`${k}-card`); if (el && !seriesOn(k)) el.hidden = true; });
  // 英単語・数学ⅠAのカードは、しまっているあいだ data-locked で隠す（カードの描き直しで hidden が戻っても隠れたまま）
  [["vocab", "vocab-card"], ["math-1a", "math-card"]].forEach(([k, id]) => $(id)?.toggleAttribute("data-locked", !!currentSid && !seriesOn(k)));
  renderExtMathCards();
  const keys = SERIES.filter(s => !s.ext && !s.builtin && currentSid && seriesOn(s.key)).map(s => s.key);
  if (keys.length) loadEn();
  host.innerHTML = keys.map(seriesCardHTML).join("");
}
function seriesCardHTML(key) {
  const S = SERIES_BY[key], st = srState(key), data = EN_DATA[key], t = localToday();
  const td = st.today?.date === t ? st.today : null, day = st.days?.[t], lv = srLevel(key);
  const statOf = (x) => { const ids = data.filter(d => d.lv === x).map(d => d.id); return { total: ids.length, learned: ids.filter(id => st.items?.[id]).length, mastered: ids.filter(id => (st.items?.[id]?.box ?? 0) >= 3).length }; };
  const cur = statOf(lv);
  const lvRow = `<div class="mc-levels ${S.subj === "english" ? "vocab" : ""}" role="group" aria-label="レベル">${[1, 2, 3].map(l => { const s = statOf(l);
    return `<button type="button" class="mc-lv${l === lv ? " on" : ""}" data-sr-level="${l}" aria-pressed="${l === lv}" ${role === "parent" ? "disabled" : ""}><b>レベル${l}</b><span>${s.total ? Math.round(s.mastered / s.total * 100) : 0}%</span></button>`; }).join("")}</div>`;
  const n = td?.refs.length ?? (isRead(key) ? srN(key) * (data[0]?.qs?.length ?? 3) : srN(key));
  let state, prog = 0, g;
  if (day?.done) { state = "done"; prog = 100; g = "完了"; }
  else if (td?.phase === "review") { state = "review"; prog = 100; g = `復習 あと${td.queue.length}`; }
  else if (td && (td.idx > 0 || td.answered)) { const k = td.idx + (td.answered ? 1 : 0); state = "doing"; prog = Math.round(k / n * 100); g = `${k}/${n}`; }
  else { state = "todo"; g = `0/${n}`; }
  let btn = "";
  if (role === "student") btn = day?.done ? `<button type="button" class="outline vc-btn" data-sr-open>見直す</button>`
    : `<button type="button" class="primary vc-btn" data-sr-open>${state === "review" ? "復習を続ける" : state === "doing" ? "続きから" : "はじめる"}</button>`;
  else if (role === "tutor") btn = `<button type="button" class="outline vc-btn" data-sr-trial>お試しで解く（記録されません）</button>`;
  const week = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6)), wk = ["日", "月", "火", "水", "木", "金", "土"];
  const weekDone = week.filter(d => st.days?.[d]?.done).length;
  const weekRow = `<div class="vc-week">${week.map(d => { const [y, m, dd] = d.split("-").map(Number);
    return `<span class="vc-day${st.days?.[d]?.done ? " done" : ""}${d === t ? " today" : ""}"><small>${wk[new Date(y, m - 1, dd).getDay()]}</small>${st.days?.[d]?.done ? ICON_CHECK : "・"}</span>`; }).join("")}</div>`;
  if (!(key in cardMoreOpen)) cardMoreOpen[key] = false;
  return `<div class="card vocab-card sr-card ${S.subj}" data-sr="${key}">
    ${cardHead(S.name, state, prog, g)}
    ${lvRow}
    ${btn}
    ${vocabProgressHTML(cur.learned, cur.mastered, cur.total, S.unit)}
    ${moreDetails(key, `${srStreak(key)}日連続・この1週間 ${weekDone}/7日`, `
    <div class="vc-stats two"><div><b>${srStreak(key)}</b><span>日連続</span></div><div><b>${weekDone}<small> / 7日</small></b><span>この1週間</span></div></div>
    <p class="vc-label">この1週間</p>${weekRow}`)}
  </div>`;
}
$("series-cards")?.addEventListener("click", (e) => {
  const card = e.target.closest("[data-sr]");
  if (!card) return;
  const key = card.dataset.sr;
  if (e.target.closest("[data-sr-open]")) srOpenView(key);
  if (e.target.closest("[data-sr-trial]")) srStartTrial(key);
  const lvb = e.target.closest("[data-sr-level]");
  if (lvb && role !== "parent") srSetLevel(key, Number(lvb.dataset.srLevel));
});
async function srSetLevel(key, lv) {
  if (role === "student" && !loadedDocs.has(key)) return;
  const st = srState(key);
  if (lv === srLevel(key)) return;
  st.level = lv;
  const td = st.today;
  if (td && td.date === localToday() && td.phase === "main" && td.idx === 0 && !td.answered) st.today = null;
  renderSeriesCards();
  if (role === "student") return srSave(key);
  if (role === "tutor") { try { await setDoc(srRef(key), { level: lv, ...(st.today ? {} : { today: null }) }, { merge: true }); } catch {} }
}
const srNewToday = (key, ids) => ({ date: localToday(), ids, refs: ids.flatMap(id => srRefsOf(key, id)), idx: 0, results: {}, order: {}, phase: "main", queue: [], answered: null });
async function srOpenView(key) {
  if (!waitLoaded(key)) return;
  await loadEn();
  if (!EN_DATA[key]?.length) { alert("問題を読み込めませんでした。通信を確かめて、もう一度押してください。"); return; }
  const st = srState(key), td = st.today;
  // まだ1問も答えていなければ、宿題の数が変わったときに作り直す
  const untouched = td?.phase === "main" && td.idx === 0 && !td.answered;
  if (td?.date !== localToday() || (untouched && td.ids.length !== srN(key))) { st.today = srNewToday(key, srPick(key)); srSave(key); }
  srOpen = key; srShow();
}
async function srStartTrial(key) {
  await loadEn();
  if (!EN_DATA[key]?.length) { alert("問題を読み込めませんでした。通信を確かめて、もう一度押してください。"); return; }
  // 14. 「もう一度」のときは、本物の記録の控えをお試しの結果で上書きしない
  if (!srTrial) srReal = srState(key);
  srTrial = true;
  const lv = srLevel(key), pool = EN_DATA[key].filter(d => d.lv === lv).map(d => d.id);
  sr[key] = { level: lv, items: {}, days: {}, today: null };
  sr[key].today = srNewToday(key, shuffle(pool).slice(0, SERIES_BY[key].n));
  srOpen = key; srShow();
}
function srShow() { $("series-view").hidden = false; document.body.classList.add("exam-open"); renderSeriesView(); }
function srClose() {
  const key = srOpen;
  if (srTrial) { sr[key] = srReal ?? { items: {}, days: {}, today: null }; srTrial = false; srReal = null; }
  srOpen = null;
  $("series-view").hidden = true;
  document.body.classList.remove("exam-open");
  renderSeriesCards();
  setTimeout(() => { renderHomework(); renderCalendarFeed(); renderCalendars(); }, 0);
}
$("series-close")?.addEventListener("click", srClose);
// 1問分のデータ：{ ask, stem（問題の上に出すもの）, c（選択肢・先頭が正解）, exp, ja, en（選択肢が英語か） }
function srQ(key, ref) {
  const it = EN_BY_ID[key][srItemOf(key, ref)];
  const kind = SERIES_BY[key].kind, ul = (s, tag) => esc(s).replace(/&lt;u&gt;/, tag[0]).replace(/&lt;\/u&gt;/, tag[1]);
  if (kind === "ul-en") return { ask: "次の英文の下線部の語に最も意味が近いものを、1から4の中から一つ選びなさい。", tag: it.tag, mean: it.mean,
    stem: `<p class="vq-stem">${ul(it.en, [`<u class="vq-ul">`, "</u>"])}</p>`, c: it.c, exp: it.exp, ja: it.ja, en: true,
    full: ul(it.en, ["<mark>", "</mark>"]) };
  if (key === "en-idiom") return { ask: "次の英文の下線部の意味として最も適切なものを、1から4の中から一つ選びなさい。", tag: it.tag,
    stem: `<p class="vq-stem">${ul(it.en, [`<u class="vq-ul">`, "</u>"])}</p>`, c: it.c, exp: it.exp, ja: it.ja, en: false,
    full: ul(it.en, ["<mark>", "</mark>"]) };
  if (kind === "blank") return { ask: "次の英文の（　）に入れるのに最も適切なものを、1から4の中から一つ選びなさい。", tag: it.tag,
    stem: `<p class="vq-stem">${esc(it.q).replace(/\(\s*\)/, `<span class="vq-blank">(　　　　)</span>`)}</p>`, c: it.c, exp: it.exp, ja: it.ja, en: true,
    full: esc(it.q).replace(/\(\s*\)/, `<mark>${esc(it.c[0])}</mark>`) };
  if (key === "en-interp") return { ask: "下線部の意味として最も適切なものを、1から4の中から一つ選びなさい。", tag: it.tag,
    stem: `<p class="vq-stem">${esc(it.en).replace(/&lt;u&gt;/, `<u class="vq-ul">`).replace(/&lt;\/u&gt;/, "</u>")}</p>`, c: it.c, exp: it.exp, ja: it.ja, en: false,
    full: esc(it.en).replace(/&lt;u&gt;/, "<mark>").replace(/&lt;\/u&gt;/, "</mark>") };
  const qi = Number(ref.split(":")[1]), q = it.qs[qi];
  return { ask: `本文の内容について、最も適切なものを1から4の中から一つ選びなさい。（${qi + 1} / ${it.qs.length}）`, tag: it.genre,
    passage: it, c: q.c, exp: q.exp, en: q.en ?? true, q: q.q };
}
function srPassageHTML(it, open) {
  return `<details class="sr-passage"${open ? " open" : ""}><summary><b>${esc(it.title)}</b><span>${String(it.p).split(/\s+/).length}語・本文${open ? "" : "を開く"}</span></summary>
    <div class="sr-p-body">${String(it.p).split(/\n\s*\n/).map(p => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("")}</div></details>`;
}
function srQuestionHTML(key, ref, answered) {
  const td = srState(key).today, q = srQ(key, ref);
  if (!td.order[ref]) td.order[ref] = srOrder(srState(key).items?.[srItemOf(key, ref)]?.at?.[ref]);
  const order = answered?.order ?? td.order[ref];
  if (answered) return srAnswerHTML(key, ref, q, answered, order);
  return `<div class="vq">
    ${q.passage ? srPassageHTML(q.passage, true) : ""}
    <p class="vq-ask">${q.ask}</p>
    ${q.passage ? `<div class="vq-sentence"><p class="vq-stem sr-q">${esc(q.q)}</p></div>` : `<div class="vq-sentence">${q.stem}</div>`}
    <div class="vq-choices">${order.map((ci, i) =>
      `<button type="button" class="vq-choice${q.en ? " en" : " ja"}" data-sr-pick="${ci}"><span class="cnum">${i + 1}</span>${esc(q.c[ci])}</button>`).join("")}</div>
  </div>`;
}
function srAnswerHTML(key, ref, q, a, order) {
  const word = q.mean ? exWord(q.tag, q.mean) : key === "en-idiom" ? exWord(q.tag, q.c[0]) : "";
  const all = q.passage?.ja && (key === "en-short" || (isRead(key) && srIsLastOf(key, ref)));   // 全訳は、その長文の最後の設問で出す
  return `<div class="vq ex">
    ${exMark(a.ok, a.pick === -1 ? "未回答" : undefined)}
    ${q.passage ? `${srPassageHTML(q.passage, false)}<p class="sr-qtext">${esc(q.q)}</p>` : `${word}${exSec(key === "en-grammar" ? "正しい文" : word ? "例文" : "英文", exLine(q.full, q.ja === q.c[0] ? "" : q.ja))}`}
    ${exChoices(order.map(ci => ({ t: q.c[ci] })), order.indexOf(0), order.indexOf(a.pick), q.en ? "" : "ja")}
    ${exSec("解説", exText(q.exp), q.tag && !word && !q.passage ? `<small>${esc(q.tag)}</small>` : "")}
    ${all ? `<details class="sr-passage"><summary><b>全訳</b><span>開く</span></summary><div class="sr-p-body ja">${String(q.passage.ja).split(/\n\s*\n/).map(p => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("")}</div></details>` : ""}
  </div>`;
}
const srIsLastOf = (key, ref) => { const [id, i] = ref.split(":"); return Number(i) === EN_BY_ID[key][id].qs.length - 1; };
function srRows(key, td) {
  return `<ul class="vx-rows">${td.refs.map(ref => { const ok = td.results[ref], q = srQ(key, ref);
    const label = q.passage ? `${esc(q.passage.title)} 問${Number(ref.split(":")[1]) + 1}` : q.mean || key === "en-idiom" ? "" : esc(q.tag ?? "");
    const text = key === "en-grammar" ? q.full : q.mean ? `${esc(q.tag)} ＝ ${esc(q.mean)}` : key === "en-idiom" ? `${esc(q.tag)} ＝ ${esc(q.c[0])}` : key === "en-interp" ? esc(q.c[0]) : esc(q.q);
    return `<li class="${ok ? "ok" : "ng"}">${ok ? ICON_CHECK : ICON_CROSS}<span class="vr-w sr-rw">${text}</span><span class="vr-j">${label}</span></li>`; }).join("")}</ul>`;
}
function renderSeriesView() {
  const key = srOpen, S = SERIES_BY[key], st = srState(key), td = st.today, body = $("series-body");
  if (!td) return;
  $("series-title").textContent = srTrial ? `【お試し】${S.name}（記録されません）` : S.name;
  const n = td.refs.length;
  if (td.phase === "main" && td.idx < n) {
    const ref = td.refs[td.idx], answered = td.answered?.ref === ref ? td.answered : null;
    $("series-progress").textContent = `${td.idx + 1} / ${n}問`;
    body.innerHTML = `<div class="pr-progress"><div style="width:${Math.round(td.idx / n * 100)}%"></div></div>
      ${srQuestionHTML(key, ref, answered)}
      ${answered ? `<div class="pr-nav"><button type="button" class="primary big-action" data-sr-next>${td.idx === n - 1 ? "結果を見る" : "次の問題へ →"}</button></div>` : ""}`;
  } else if (td.phase === "main") {
    const wrong = td.refs.filter(r => td.results[r] === false), ok = n - wrong.length;
    $("series-progress").textContent = `${ok} / ${n}問 正解`;
    body.innerHTML = `<div class="pr-done">
      <p class="pr-done-title">${wrong.length ? `${n}問おわり！` : "全問正解！"}</p>
      <p class="pr-done-score">${ok}<small> / ${n}問 正解</small></p>
      ${wrong.length ? `<p class="mock-note">まちがえた ${wrong.length}問を、選択肢を並べかえて全部正解するまで復習します。</p>${srRows(key, td)}
        <div class="pr-done-actions"><button type="button" class="primary big-action" data-sr-review>復習をはじめる</button></div>`
      : `${srRows(key, td)}<div class="pr-done-actions"><button type="button" class="primary big-action" data-sr-finish>完了にする</button></div>`}</div>`;
  } else if (td.phase === "review" && td.queue.length) {
    const ref = td.queue[0], answered = td.answered?.ref === ref ? td.answered : null;
    $("series-progress").textContent = `復習 のこり${td.queue.length}問`;
    body.innerHTML = `<p class="vq-review-tag">まちがえた問題の復習（全部正解するまで続きます）</p>
      ${srQuestionHTML(key, ref, answered)}
      ${answered ? `<div class="pr-nav"><button type="button" class="primary big-action" data-sr-next>${answered.ok && td.queue.length === 1 ? "完了！" : "次へ →"}</button></div>` : ""}`;
  } else {
    const day = st.days?.[td.date];
    $("series-progress").textContent = "完了";
    body.innerHTML = `<div class="pr-done">
      <p class="pr-done-title">${srTrial ? "お試し 完了！" : `${S.name} 完了！`}</p>
      ${srTrial ? "" : `<p class="pr-done-score">${srStreak(key)}<small> 日連続</small></p>`}
      <p class="mock-note">1回目で ${day?.first ?? td.refs.filter(r => td.results[r]).length}/${n} 問正解。また明日！</p>
      ${srRows(key, td)}
      <div class="pr-done-actions">${srTrial ? `<button type="button" class="primary" data-sr-again>もう一度</button>` : ""}<button type="button" class="outline" data-sr-close>閉じる</button></div></div>`;
  }
  $("series-view").scrollTop = 0; body.scrollTop = 0;
}
$("series-body")?.addEventListener("click", async (e) => {
  const key = srOpen; if (!key) return;
  const st = srState(key), td = st.today;
  if (e.target.closest("[data-sr-close]")) return srClose();
  if (e.target.closest("[data-sr-again]")) return srStartTrial(key);
  if (!td || (role !== "student" && !srTrial)) return;
  const pick = e.target.closest("[data-sr-pick]");
  if (pick && !td.answered) {
    const ref = td.phase === "main" ? td.refs[td.idx] : td.queue[0];
    const ci = Number(pick.dataset.srPick), ok = ci === 0, order = td.order[ref];
    td.answered = { ref, pick: ci, ok, order };
    const id = srItemOf(key, ref);
    const w = st.items[id] ?? { box: 0, ok: 0, ng: 0 };
    w.at = { ...(w.at ?? {}), [ref]: order.indexOf(0) };   // 次は正解の位置を変える
    if (td.phase === "main") {
      td.results[ref] = ok;
      w[ok ? "ok" : "ng"] = (w[ok ? "ok" : "ng"] ?? 0) + 1;
      // 長文は1題の設問を全部答えたときに、全問正解なら間をあける
      const refs = srRefsOf(key, id);
      if (refs.every(r => r in td.results)) {
        const all = refs.every(r => td.results[r]);
        w.box = all ? Math.min((w.box ?? 0) + 1, BOX_DAYS.length - 1) : 0;
        w.due = addDays(td.date, all ? BOX_DAYS[w.box] : 1);
        w.last = td.date;
      }
    }
    st.items[id] = w;
    document.querySelectorAll("#series-body [data-sr-pick]").forEach(b => {
      b.disabled = true;
      const c = Number(b.dataset.srPick);
      if (c === 0) b.classList.add("correct"); else if (b === pick) b.classList.add("wrong");
    });
    srSave(key);
    await showMark(ok, "series-view");
    renderSeriesView();
    return;
  }
  if (e.target.closest("[data-sr-next]") && td.answered) {
    if (td.phase === "main") td.idx++;
    else {
      const ref = td.queue.shift();
      if (!td.answered.ok) { td.queue.push(ref); td.order[ref] = srOrder(td.answered.order.indexOf(0)); }
      if (!td.queue.length) srFinish(key);
    }
    td.answered = null;
    renderSeriesView(); srSave(key);
    return;
  }
  if (e.target.closest("[data-sr-review]")) {
    td.phase = "review";
    td.queue = td.refs.filter(r => td.results[r] === false);
    if (!isRead(key)) td.queue = shuffle(td.queue);
    td.queue.forEach(r => { td.order[r] = srOrder(td.order[r]?.indexOf(0)); });
    td.answered = null;
    renderSeriesView(); srSave(key);
    return;
  }
  if (e.target.closest("[data-sr-finish]")) { srFinish(key); renderSeriesView(); srSave(key); }
});
// 苦手まとめ（英文法・英文解釈・英語長文）：1回目の正答率と、まちがいが多い単元
function srWeakHTML() {
  return SERIES.filter(S => !S.ext && !S.builtin).map(S => {
    const st = sr[S.key]; if (!st) return "";
    const ws = Object.entries(st.items ?? {}).filter(([id]) => EN_BY_ID[S.key][id] && !EN_BY_ID[S.key][id].x);
    if (!ws.length) return "";
    const ok = ws.reduce((a, [, w]) => a + (w.ok ?? 0), 0), ng = ws.reduce((a, [, w]) => a + (w.ng ?? 0), 0);
    const tagOf = (id) => isRead(S.key) ? EN_BY_ID[S.key][id].genre : S.key === "en-hard" || S.key === "en-idiom" ? `レベル${EN_BY_ID[S.key][id].lv}` : EN_BY_ID[S.key][id].tag;
    const tags = {};
    ws.forEach(([id, w]) => { const t = tagOf(id) || "その他"; (tags[t] ??= { ok: 0, ng: 0 }); tags[t].ok += w.ok ?? 0; tags[t].ng += w.ng ?? 0; });
    const weak = Object.entries(tags).filter(([, x]) => x.ng > 0).sort((a, b) => b[1].ng / (b[1].ok + b[1].ng) - a[1].ng / (a[1].ok + a[1].ng) || b[1].ng - a[1].ng).slice(0, 6);
    const mastered = ws.filter(([, w]) => (w.box ?? 0) >= 3).length;
    return `<section class="wk-sec">
      <p class="wk-h">${S.short}</p>
      <div class="wk-stats">
        <div><b>${ws.length}</b><span>出た${S.unit}</span></div>
        <div><b>${ok + ng ? Math.round(ok / (ok + ng) * 100) : 0}<small>%</small></b><span>1回目の正答率</span></div>
        <div><b>${mastered}</b><span>定着した${S.unit}</span></div>
      </div>
      ${weak.length ? `<p class="wk-sub">まちがいが多い${isRead(S.key) ? "ジャンル" : S.key === "en-hard" || S.key === "en-idiom" ? "レベル" : "単元"}</p>
      <ul class="wk-list">${weak.map(([t, x]) => `<li><span class="wk-w ja">${esc(t)}</span><span class="wk-j">正答率 ${Math.round(x.ok / (x.ok + x.ng) * 100)}%</span><span class="wk-n">${x.ng}回</span></li>`).join("")}</ul>` : ""}
    </section>`;
  }).join("");
}
function srFinish(key) {
  const st = srState(key), td = st.today;
  td.phase = "done";
  // units：宿題の「毎日○題」と比べる数（長文は題、ほかは問）
  st.days = { ...(st.days ?? {}), [td.date]: { done: true, first: td.refs.filter(r => td.results[r]).length, total: td.refs.length, units: td.ids.length, finishedAt: Date.now() } };
}

/* ---------- 今日の数学ⅠA：1日5問 → 1問ずつマーク → 答え合わせ → 解答・解説 → まちがえた問題は数値を変えて全部正解するまで ---------- */
// 問題の型と数値の作り方は moshi/math_daily.js。出題は「型 id ＋ seed（数値の種）」で記録し、同じ seed なら同じ問題になる
const MATH_N = 5;
// 1日の問題数：宿題「毎日の数学ⅠA」の期間中は、その宿題の数（毎日○問）。なければ5問
const mathN = () => {
  // ⅡB・ⅢC・難関大も、宿題「毎日の数学ⅡB」などの期間中はその宿題の数
  const q = typeof hwQuotaToday === "function" ? hwQuotaToday(mc.key === "math-1a" ? "daily-math" : `daily-${mc.key}`) : null;
  if (mc.key !== "math-1a") return Number.isInteger(q) && q > 0 ? Math.min(q, 30) : mc.n;
  return Number.isInteger(q) && q > 0 ? Math.min(q, 30) : MATH_N;
};
// まだ出していない型は、分野が順番にまわるように並べておく
const orderIds = (types) => {
  const by = {};
  types.forEach(x => (by[x.f] ??= []).push(x.id));
  const keys = Object.keys(by), out = [];
  for (let i = 0; out.length < types.length; i++) keys.forEach(k => { if (by[k][i]) out.push(by[k][i]); });
  return out;
};
// 数学のコース：数学ⅠA（いつも出る）と、先生が解放する ⅡB・ⅢC・難関大（moshi/math_2b.js など。作りは同じ）。
// 画面・出題・記録の流れは1つで、mc（いまのコース）と math（そのコースの記録）を切りかえて使う。
// ⅠA の記録は students/{sid}/math/state、ほかは math2b・math3c・mathadv の state。
// n＝1日の問題数、target＝1問の目安時間（秒、レベルごと）
const MC = {
  "math-1a": { key: "math-1a", title: "今日の数学ⅠA", short: "数学ⅠA", path: "math", card: "math-card", more: "math", n: 5, target: { 1: 90, 2: 150, 3: 240 }, TYPES: MATH_TYPES, BY_ID: MATH_BY_ID, FIELDS: MATH_FIELDS, makeProblem },
  "math-2b": { ...MATH_2B, title: "今日の数学ⅡB", path: "math2b", card: "math-2b-card", more: "math-2b", n: 5, target: { 1: 90, 2: 150, 3: 240 } },
  "math-3c": { ...MATH_3C, FIELDS: { func: "関数", ...MATH_3C.FIELDS }, title: "今日の数学ⅢC", path: "math3c", card: "math-3c-card", more: "math-3c", n: 5, target: { 1: 120, 2: 180, 3: 300 } },
  "math-adv": { ...MATH_ADV, title: "今日の難関大数学", path: "mathadv", card: "math-adv-card", more: "math-adv", n: 3, target: { 1: 180, 2: 300, 3: 420 } },
};
Object.values(MC).forEach(c => { c.IDS = orderIds(c.TYPES); });
const EXT_MATH = ["math-2b", "math-3c", "math-adv"];
let mc = MC["math-1a"];
let math = { items: {}, days: {}, today: null, level: 1 };
// レベル（1 基本／2 標準／3 発展）。新しい問題は選んだレベルから、復習は全レベルから出す。
// 生徒が選ぶと記録する。先生・保護者は見るだけ（mathViewLv で表示だけ切りかえる）
const mathLevel = () => ([1, 2, 3].includes(math.level) ? math.level : 1);
let mathViewLv = null;
const mathIdsOf = (lv) => mc.IDS.filter(id => mc.BY_ID[id].lv === lv);
let mathMarks = {}, mqCur = null;         // いま解いている問題のマークと、いまマークする枠（ア・イ…）
let mathTrial = false, mathReal = null;   // 先生のお試し（記録しない）
const mathRef = () => doc(db, "students", currentSid, mc.path, "state");
// ほかのコースの記録（ⅠA の記録は math のまま）と、先生が見ているレベル
const MSTATE = {}, MVIEW = {};
const mstateOf = (k) => (MSTATE[k] ??= { items: {}, days: {}, today: null, level: 1 });
let mqKey = "math-1a";   // 開いている問題画面のコース
// コース key の記録と問題に切りかえて fn を動かし、終わったら ⅠA に戻す（ほかの画面からは math はいつも ⅠA）
function withCourse(key, fn) {
  if (key === mc.key) return fn();
  const pc = mc, pm = math, pv = mathViewLv;
  mc = MC[key]; math = mstateOf(key); mathViewLv = MVIEW[key] ?? null;
  try { return fn(); } finally { MSTATE[key] = math; MVIEW[key] = mathViewLv; mc = pc; math = pm; mathViewLv = pv; }
}
// 前に出した問題（sig）と同じにならない seed を選ぶ
function freshSeed(id, avoid = []) {
  let s = 0;
  for (let k = 0; k < 40; k++) {
    s = Math.floor(Math.random() * 2 ** 31);
    if (!avoid.includes(mc.makeProblem(id, s).sig)) return s;
  }
  return s;
}
const mathProb = (e) => mc.makeProblem(e.id, e.seed);
const mathEntry = (td) => (td.phase === "main" ? td.list[td.idx] : td.queue[0]);
// 今日の5問：復習の時期が来た問題（全レベルから最大3つ）→ 選んだレベルのまだ出していない問題。どちらも前回とは別の数値で出す
// 選んだレベルを出しつくしたら、そのレベルの定着していない問題 → ほかのレベルのまだの問題 の順で補う
function pickMathDaily(lv = mathLevel(), n = mathN()) {
  const t = localToday();
  const due = Object.entries(math.items).filter(([id, w]) => mc.BY_ID[id] && w.due <= t)
    .sort((a, b) => a[1].due.localeCompare(b[1].due) || (a[1].box ?? 0) - (b[1].box ?? 0)).map(([id]) => id);
  const fresh = mathIdsOf(lv).filter(id => !math.items[id]);
  // 復習はおよそ4割（最低3問）。ただし1日の数より多くはしない（1〜2問の日に大量に出ないように）
  const reviewN = Math.min(due.length, n, fresh.length ? Math.max(Math.min(3, n), Math.round(n * .4)) : n);
  let ids = [...due.slice(0, reviewN), ...fresh.slice(0, Math.max(0, n - reviewN))];
  if (ids.length < n) {
    const byBox = (a, b) => (math.items[a].box ?? 0) - (math.items[b].box ?? 0) || (math.items[a].last ?? "").localeCompare(math.items[b].last ?? "");
    const sameLv = mathIdsOf(lv).filter(id => math.items[id] && !ids.includes(id)).sort(byBox);
    const otherFresh = [1, 2, 3].filter(l => l !== lv).sort((a, b) => Math.abs(a - lv) - Math.abs(b - lv) || a - b)
      .flatMap(l => mathIdsOf(l).filter(id => !math.items[id]));
    const rest = Object.keys(math.items).filter(id => mc.BY_ID[id] && !ids.includes(id)).sort(byBox);
    ids = [...new Set([...ids, ...sameLv, ...otherFresh, ...rest])].slice(0, n);
  }
  return shuffle(ids).map(id => ({ id, seed: freshSeed(id, [math.items[id]?.sig].filter(Boolean)) }));
}
const newMathToday = (list, level = mathLevel()) => ({ date: localToday(), level, list, idx: 0, results: {}, phase: "main", queue: [], answered: null });
const mathUntouched = (td) => td && td.phase === "main" && td.idx === 0 && !td.answered;
async function saveMath() {
  if (role !== "student" || mathTrial || !loadedDocs.has(mc.key)) return;
  try { await setDoc(mathRef(), math); } catch {}
}
function mathStreak() {
  let n = 0, d = localToday();
  if (!math.days?.[d]?.done) d = addDays(d, -1);
  while (math.days?.[d]?.done) { n++; d = addDays(d, -1); }
  return n;
}
// 1問ごとの時間：画面を見ている間だけ数える（アプリを裏に回すと止まる）。目安はレベルごと（共通テストの時間配分から）
const MATH_TARGET = { 1: 90, 2: 150, 3: 240 };
const mathTargetOf = (id) => (mc.target ?? MATH_TARGET)[mc.BY_ID[id]?.lv] ?? 150;
const fmtSec = (sec) => (sec >= 60 ? `${Math.floor(sec / 60)}分${sec % 60 ? `${sec % 60}秒` : ""}` : `${sec}秒`);
const fmtClock = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
let mqClock = { key: null, acc: 0, since: null }, mqTick = null;
// 問題ごとの経過時間を端末に覚えておく（アプリを開き直す・別のコースに行って戻っても、続きから数える）
const MQ_CLOCKS = "nobi.mqClocks";
const mqLoadAcc = (key) => { try { return JSON.parse(localStorage.getItem(MQ_CLOCKS) || "{}")[key] ?? 0; } catch { return 0; } };
function mqSaveAcc() {
  if (!mqClock.key) return;
  try {
    const m = JSON.parse(localStorage.getItem(MQ_CLOCKS) || "{}");
    m[mqClock.key] = mqClock.acc + (mqClock.since ? Date.now() - mqClock.since : 0);
    const keys = Object.keys(m); if (keys.length > 40) keys.slice(0, keys.length - 40).forEach(k => delete m[k]);
    localStorage.setItem(MQ_CLOCKS, JSON.stringify(m));
  } catch {}
}
function mqForget(key) { try { const m = JSON.parse(localStorage.getItem(MQ_CLOCKS) || "{}"); delete m[key]; localStorage.setItem(MQ_CLOCKS, JSON.stringify(m)); } catch {} }
const mqElapsed = () => Math.round((mqClock.acc + (mqClock.since ? Date.now() - mqClock.since : 0)) / 1000);
function mqStart(e) {
  const key = `${e.id}:${e.seed}`;
  if (mqClock.key !== key) { mqSaveAcc(); mqClock = { key, acc: mqLoadAcc(key), since: null }; }
  if (!mqClock.since && document.visibilityState === "visible") mqClock.since = Date.now();
  clearInterval(mqTick); mqTick = setInterval(mqShowTime, 1000); mqShowTime();
}
function mqStop() {
  if (mqClock.since) { mqClock.acc += Date.now() - mqClock.since; mqClock.since = null; }
  mqSaveAcc();
  clearInterval(mqTick); mqTick = null;
}
function mqShowTime() {
  const el = $("mq-time");
  if (!el) return;
  const sec = mqElapsed();
  el.querySelector("b").textContent = fmtClock(sec);
  el.classList.toggle("over", sec > Number(el.dataset.target));
}
document.addEventListener("visibilitychange", () => {
  if (!mqTick) return;
  if (document.visibilityState === "hidden") { if (mqClock.since) { mqClock.acc += Date.now() - mqClock.since; mqClock.since = null; } mqSaveAcc(); }
  else if (!mqClock.since) mqClock.since = Date.now();
});
const mqTimeHTML = (p) => { const tg = mathTargetOf(p.id); return `<p class="mq-time" id="mq-time" data-target="${tg}">経過 <b>0:00</b><span>目安 ${fmtClock(tg)}</span></p>`; };

// 先生・保護者向けの苦手まとめ（数学）：分野ごとの正答率と平均時間、何回もまちがえている問題、時間がかかっている問題
function mathWeakHTML() {
  const its = Object.entries(math?.items ?? {}).filter(([id, w]) => mc.BY_ID[id] && ((w.ok ?? 0) + (w.ng ?? 0)) > 0);
  if (!its.length) return "";
  const byF = {};
  its.forEach(([id, w]) => {
    const b = (byF[mc.BY_ID[id].f] ??= { ok: 0, n: 0, t: 0, tn: 0 });
    b.ok += w.ok ?? 0; b.n += (w.ok ?? 0) + (w.ng ?? 0); b.t += w.tsum ?? 0; b.tn += w.tn ?? 0;
  });
  const rows = Object.keys(mc.FIELDS).filter(f => byF[f]).map(f => {
    const b = byF[f], r = Math.round(b.ok / b.n * 100);
    return `<li class="${r < 60 ? "low" : ""}"><span class="mw-f">${esc(mc.FIELDS[f])}</span><span class="mw-bar"><i style="width:${r}%"></i></span><b>${r}%</b><small>${b.n}回${b.tn ? `・平均${fmtSec(Math.round(b.t / b.tn))}` : ""}</small></li>`;
  }).join("");
  // 一覧の1行（英単語の苦手まとめと同じ .wk-list の形）：問題名・分野とレベル・回数や時間
  const item = (id, tag, extra = "") => `<li><span class="wk-w mw-t">${esc(mc.BY_ID[id].title)}</span><span class="wk-j">${esc(mc.FIELDS[mc.BY_ID[id].f])}・レベル${mc.BY_ID[id].lv}${extra}</span>${tag}</li>`;
  const tot = its.reduce((a, [, w]) => ({ ok: a.ok + (w.ok ?? 0), n: a.n + (w.ok ?? 0) + (w.ng ?? 0), t: a.t + (w.tsum ?? 0), tn: a.tn + (w.tn ?? 0) }), { ok: 0, n: 0, t: 0, tn: 0 });
  const miss = its.filter(([, w]) => (w.ng ?? 0) >= 2 || ((w.ng ?? 0) >= 1 && (w.box ?? 0) === 0))
    .sort((a, b) => (b[1].ng ?? 0) - (a[1].ng ?? 0) || (a[1].ok ?? 0) - (b[1].ok ?? 0)).slice(0, 8);
  const slow = its.filter(([id, w]) => w.tn && w.tsum / w.tn > mathTargetOf(id) * 1.3)
    .sort((a, b) => b[1].tsum / b[1].tn / mathTargetOf(b[0]) - a[1].tsum / a[1].tn / mathTargetOf(a[0])).slice(0, 5);
  return `<div class="mw">
      <div class="wk-stats">
        <div><b>${its.length}<small>/${mc.TYPES.length}</small></b><span>解いた問題</span></div>
        <div><b>${Math.round(tot.ok / tot.n * 100)}<small>%</small></b><span>1回目の正答率</span></div>
        ${tot.tn ? `<div><b>${fmtSec(Math.round(tot.t / tot.tn))}</b><span>1問の平均時間</span></div>` : ""}
      </div>
      <p class="wk-sub">分野ごとの正答率（1回目の答え）</p>
      <ul class="mw-list">${rows}</ul>
      <p class="wk-sub">何回もまちがえている問題</p>
      ${miss.length ? `<ul class="wk-list">${miss.map(([id, w]) => item(id, `<span class="wk-n">まちがい${w.ng ?? 0}回</span>`)).join("")}</ul>`
        : `<p class="mock-note">今のところありません。</p>`}
      ${slow.length ? `<p class="wk-sub">時間がかかっている問題（平均が目安の1.3倍より長い）</p>
      <ul class="wk-list">${slow.map(([id, w]) => item(id, `<span class="wk-s">平均${fmtSec(Math.round(w.tsum / w.tn))}</span>`, `・目安${fmtSec(mathTargetOf(id))}`)).join("")}</ul>` : ""}
    </div>`;
}
// 分野ごとの正答率（1回目の答え）。2回以上解いた分野のうち、いちばん低いもの
function mathWeakField() {
  const by = {};
  Object.entries(math.items ?? {}).forEach(([id, w]) => {
    const f = mc.BY_ID[id]?.f; if (!f) return;
    const b = (by[f] ??= { ok: 0, n: 0 }); b.ok += w.ok ?? 0; b.n += (w.ok ?? 0) + (w.ng ?? 0);
  });
  const list = Object.entries(by).filter(([, b]) => b.n >= 2).map(([f, b]) => ({ f, rate: b.ok / b.n }))
    .sort((a, b) => a.rate - b.rate);
  return list[0] && list[0].rate < .8 ? list[0] : null;
}
// レベルごとの数：出た問題・定着した問題（定着＝間をあけて3回つづけて正解）
function mathLvStats(lv) {
  const ids = mathIdsOf(lv);
  const seen = ids.filter(id => math.items?.[id]).length, mastered = ids.filter(id => (math.items?.[id]?.box ?? 0) >= 3).length;
  return { total: ids.length, seen, mastered, pct: Math.round(mastered / ids.length * 100) };
}
// 習得率の円グラフ（英単語カードと同じ見た目）：定着・学習中・まだ出ていない問題
function mathProgressHTML(lv) {
  const { total, seen, mastered } = mathLvStats(lv), doing = seen - mastered, rest = total - seen;
  const pct = Math.round(mastered / total * 100);
  const C = 2 * Math.PI * 40, seg = (n) => n / total * C;
  const arc = (cls, len, off) => len > 0 ? `<circle class="${cls}" cx="50" cy="50" r="40" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}"/>` : "";
  return `<div class="vc-progress">
      <svg viewBox="0 0 100 100" class="vc-donut" role="img" aria-label="定着 ${pct}%">
        <circle class="bg" cx="50" cy="50" r="40"/>
        ${arc("m", seg(mastered), 0)}${arc("l", seg(doing), seg(mastered))}
        <text x="50" y="45" class="pct">${pct}<tspan class="unit">%</tspan></text>
        <text x="50" y="67" class="cap">定着</text>
      </svg>
      <div class="vc-legend">
        <p><i class="m"></i>定着<b>${mastered}</b>問</p>
        <p><i class="l"></i>学習中<b>${doing}</b>問</p>
        <p><i class="u"></i>未出題<b>${rest}</b>問</p>
        <p class="vc-total">レベル${lv}の${total}問のうち <b>${Math.round(seen / total * 100)}%</b> が出題済み</p>
      </div>
    </div>
`;
}
function renderMathCard() {
  const card = $(mc.card);
  if (!card) return;
  if (!currentSid || (mc.key !== "math-1a" && !mathCourseOn(mc.key))) { card.hidden = true; return; }
  card.hidden = false;
  const t = localToday(), td = math.today?.date === t ? math.today : null, day = math.days?.[t];
  const lv = role === "student" ? mathLevel() : (mathViewLv ?? mathLevel());
  const week = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const wk = ["日", "月", "火", "水", "木", "金", "土"];
  const weekRow = `<div class="vc-week">${week.map(d => {
    const [y, m, dd] = d.split("-").map(Number);
    return `<span class="vc-day${math.days?.[d]?.done ? " done" : ""}${d === t ? " today" : ""}"><small>${wk[new Date(y, m - 1, dd).getDay()]}</small>${math.days?.[d]?.done ? ICON_CHECK : "・"}</span>`;
  }).join("")}</div>`;
  const n = td && !mathUntouched(td) ? td.list.length : mathN();
  let state, prog = 0, gtext;
  if (day?.done) { state = "done"; prog = 100; gtext = "完了"; }
  else if (td?.phase === "review") { state = "review"; prog = 100; gtext = `復習 あと${td.queue.length}`; }
  else if (td && (td.idx > 0 || td.answered)) { const k = td.idx + (td.answered ? 1 : 0); state = "doing"; prog = Math.round(k / td.list.length * 100); gtext = `${k}/${td.list.length}`; }
  else { state = "todo"; gtext = `0/${n}`; }
  let btn = "";
  if (role === "student") {
    btn = day?.done ? `<button type="button" class="outline vc-btn" data-math-open>今日の問題を見直す</button>`
      : `<button type="button" class="primary vc-btn" data-math-open>${state === "review" ? "復習を続ける" : state === "doing" ? "続きから" : "はじめる"}</button>`;
  } else if (role === "tutor") btn = `<button type="button" class="outline vc-btn" data-math-trial>お試しで解く（記録されません）</button>`;
  const weak = mathWeakField();
  card.innerHTML = `
    ${cardHead(mc.title, state, prog, gtext)}
    ${levelButtons("math", lv, [1, 2, 3].map(l => mathLvStats(l).pct), false)}
    ${btn}
    ${mathProgressHTML(lv)}
    ${moreDetails(mc.more, `${mathStreak()}日連続・この1週間 ${week.filter(d => math.days?.[d]?.done).length}/7日`, `
    <div class="vc-stats two">
      <div><b>${mathStreak()}</b><span>日連続</span></div>
      <div><b>${week.filter(d => math.days?.[d]?.done).length}<small> / 7日</small></b><span>この1週間</span></div>
    </div>
    ${weak ? `<p class="mc-weak">苦手な分野：<b>${esc(mc.FIELDS[weak.f])}</b>（正答率 ${Math.round(weak.rate * 100)}%）</p>` : ""}
    <p class="vc-label">この1週間</p>
    ${weekRow}`)}`;
}
Object.values(MC).forEach(c => $(c.card)?.addEventListener("click", (e) => withCourse(c.key, () => mathCardClick(e))));
function mathCardClick(e) {
  if (e.target.closest("[data-math-open]")) openMath(mc.key);
  if (e.target.closest("[data-math-trial]")) startMathTrial();
  const lb = e.target.closest("[data-math-level]");
  if (lb) {
    const l = Number(lb.dataset.mathLevel);
    if (role === "student" && !loadedDocs.has(mc.key)) return;
    if (role === "student") {
      math.level = l;
      // まだ1問も解いていなければ、今日の問題を新しいレベルで作り直す（開いたときに作る）
      if (math.today?.date === localToday() && mathUntouched(math.today) && math.today.level !== l) math.today = null;
      saveMath();
    } else mathViewLv = l;
    renderMathCard();
  }
}
function startMathTrial() {
  mqKey = mc.key;
  if (!mathTrial) mathReal = math;
  mathTrial = true;
  const lv = mathViewLv ?? mathLevel();
  math = { items: {}, days: {}, level: lv, today: newMathToday(shuffle(mathIdsOf(lv)).slice(0, mathN()).map(id => ({ id, seed: freshSeed(id) })), lv) };
  showMathView();
}
// key：開くコース（ホームや宿題からはⅠA）
function openMath(key = "math-1a") {
  if (key !== mc.key) return withCourse(key, () => openMath(key));
  if (!waitLoaded(key)) return;
  mqKey = key;
  const td = math.today;
  if (td?.date !== localToday() || (mathUntouched(td) && ((td.level ?? 1) !== mathLevel() || td.list.length !== mathN()))) { math.today = newMathToday(pickMathDaily()); saveMath(); }
  showMathView();
}
function showMathView() {
  mathMarks = {}; mqCur = null;
  $("math-view").hidden = false;
  document.body.classList.add("exam-open");
  renderMath();
}
function closeMath() {
  if (mqKey !== mc.key) return withCourse(mqKey, closeMath);
  mqStop();
  // ホーム・カレンダーなどはⅠAの記録で描くので、コースを戻してから
  setTimeout(() => { renderCalendars(); renderTodayCard(); renderHomework(); renderCalendarFeed(); renderWeakCard(); }, 0);
  if (mathTrial) { math = mathReal ?? { items: {}, days: {}, today: null, level: 1 }; mathTrial = false; }
  $("math-view").hidden = true;
  document.body.classList.remove("exam-open");
  renderMathCard();
}
$("math-close").addEventListener("click", closeMath);

// 答えの形：[ア] を枠にする。マークした枠には数字を入れ、まだの枠は記号（ア・イ…）のまま
const MQ_BLANK = /\[([^\]\s]{1,4})\]/g;
// 枠に入れた値の見せ方：選ぶ問題の枠は ⓪①…、ほかは数字・符号のまま
const mqShow = (p, l, v) => (v !== undefined && v !== "" && p.opts?.[l] ? CIRC[Number(v)] : v);
// 解答欄の数式だけ、枠を押して選べるよう \htmlClass（枠ごとの目じるし mqb-番号）を許して描く
const mqTex = (t) => {
  if (!window.katex) return esc(t);
  try { return window.katex.renderToString(t, { throwOnError: false, strict: false, trust: (c) => c.command === "\\htmlClass", macros: { ...KATEX_MACROS } }); }
  catch { return esc(t); }
};
// cur：問題を解いているとき、いまマークする枠（光らせる）。解答の画面では渡さない
function mathFormHTML(p, vals, cur) {
  // 枠の大きさをそろえる：幅は全角1文字分で中身を中央に、高さは「ア」と数字の両方が入る分。中身は \smash で高さを0にして、
  // − のように上下の出っ張りがちがう文字でも枠が伸びないようにする（ア・3・− のどれでも同じ大きさ）
  const box = (x) => `\\boxed{\\vphantom{\\text{ア}0}\\kern0.55em\\mathclap{\\smash{${x}}}\\kern0.55em}`;
  const boxTeX = (l) => { const v = vals?.[l]; return box(v ? (v === "−" ? "{-}" : p.opts?.[l] ? `\\text{${mqShow(p, l, v)}}` : `\\mathbf{${v}}`) : `\\text{${l}}`); };
  const pick = cur !== undefined;
  const boxAt = (l) => (pick ? `\\htmlClass{mqb mqb-${p.labels.indexOf(l)}${l === cur ? " mq-cur" : ""}}{${boxTeX(l)}}` : boxTeX(l));
  return String(p.form).split("$").map((seg, i) => {
    if (i % 2) { const t = seg.replace(MQ_BLANK, (m, l) => (p.labels.includes(l) ? boxAt(l) : m)); return pick ? mqTex(t) : renderTex(t); }
    // 答えが2つ以上あるときは「、」「。」で行を分け、式の途中で折り返さないようにする
    return esc(seg).replace(/[、。]\s*/g, "<br>").replace(MQ_BLANK, (m, l) => (p.labels.includes(l) ? `<span class="blank${p.opts?.[l] ? " ch" : ""}${pick && l === cur ? " mq-cur" : ""}"${pick ? ` data-mq-slot="${esc(l)}"` : ""}>${esc(mqShow(p, l, vals?.[l]) || l)}</span>` : m));
  }).join("");
}
// d＝テストのときの難易度（1〜10）。毎日の学習はレベル1〜3
const mqHead = (p, d) => `<div class="mq-head"><span class="mq-field">${esc(p.field)}</span>${d ? wtLvChip(d) : `<span class="qlv"><b>レベル${p.lv}</b>${lvBars(p.lv, 3)}</span>`}<span class="mq-title">${esc(p.title)}</span></div>`;
// マーク：数字のボタンは1組だけ。上の枠の列（ア・イ…）か解答欄の枠を押して、マークする枠を選ぶ。
// マークすると次のまだの枠へ進む。いまの枠が ⓪①… から選ぶ枠なら、ボタンも ⓪〜 になる
const mqCurOf = (p) => (p.labels.includes(mqCur) ? mqCur : (p.labels.find(l => !mathMarks[l]) ?? p.labels[0]));
function mathPadHTML(p) {
  const cur = mqCurOf(p), opts = p.opts?.[cur] ?? MARK_OPTS;
  const slots = `<div class="mq-slots" role="group" aria-label="マークする枠">${p.labels.map(l => `<button type="button" class="mq-slot${l === cur ? " on" : ""}${mathMarks[l] ? " filled" : ""}" data-mq-slot="${esc(l)}" aria-pressed="${l === cur}"><span>${esc(l)}</span><b>${esc(mqShow(p, l, mathMarks[l]) || "")}</b></button>`).join("")}</div>`;
  const keys = `<div class="mq-keys${p.opts?.[cur] ? " ch" : ""}" role="group" aria-label="${esc(cur)} にマーク">${opts.map(o =>
    `<button type="button" class="bubble${mathMarks[cur] === o ? " on" : ""}" data-mq-key="${esc(o)}" aria-label="${esc(cur)} に ${esc(mqShow(p, cur, o))}">${esc(mqShow(p, cur, o))}</button>`).join("")}<button type="button" class="bubble mq-del" data-mq-key="" aria-label="${esc(cur)} のマークを消す" ${mathMarks[cur] ? "" : "disabled"}>消す</button></div>`;
  return slots + keys;
}
// マークを変えたら、解答欄・ボタン・答え合わせのボタンを描き直す
function mqRefresh(p) {
  $("mq-form").innerHTML = mathFormHTML(p, mathMarks, mqCurOf(p));
  $("mq-pad").innerHTML = mathPadHTML(p);
  const n = mqMissing(p), ck = $("math-body").querySelector("[data-mq-check]");
  ck.disabled = !!n; ck.textContent = mqCheckLabel(n);
}
// パソコン：数字キー・「-」でマーク、Backspace で消す
document.addEventListener("keydown", (ev) => {
  if ($("math-view").hidden || !$("mq-pad") || ev.metaKey || ev.ctrlKey || ev.altKey || ev.target.closest?.("input,textarea,select")) return;
  const k = ev.key === "-" ? "−" : ev.key === "Backspace" ? "" : /^[0-9]$/.test(ev.key) ? ev.key : null;
  if (k === null) return;
  const b = [...$("mq-pad").querySelectorAll("[data-mq-key]")].find(x => x.dataset.mqKey === k);
  if (b && !b.disabled) { ev.preventDefault(); b.click(); }
});
// 会話（太郎・花子）、図、⓪①… の選択肢。図と選択肢の図はアプリが作った SVG なのでそのまま入れる
function mqBodyHTML(p, sm = false) {
  const talkHTML = p.talk?.length ? `<div class="mq-talk">${p.talk.map(([who, txt]) => `<p class="mq-say ${who === "太郎" ? "a" : "b"}"><b>${esc(who)}</b><span>${richText(txt)}</span></p>`).join("")}</div>` : "";
  const isSvg = (c) => String(c).startsWith("<svg");
  // 図の選択肢：横長の図（箱ひげ図など）は1列で大きく、正方形に近い図（グラフ）は2列
  const wide = (c) => { const v = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(c); return !!v && v[1] / v[2] > 2; };
  // 短い文字の選択肢（曜日・数値など）は横に並べて場所をとらない
  const figCls = p.choices?.some(isSvg) ? (p.choices.some(wide) ? " fig wide" : " fig")
    : p.choices?.every(c => String(c).length <= 14) ? " short" : "";
  const choicesHTML = p.choices?.length ? `<ol class="mq-choices${figCls}">${p.choices.map((c, k) => `<li><span class="mq-cn">${CIRC[k]}</span><div>${isSvg(c) ? c : richText(c)}</div></li>`).join("")}</ol>` : "";
  return `${talkHTML}<div class="mq-text${sm ? " sm" : ""}">${richText(p.q)}</div>${p.fig ? `<div class="mq-fig">${p.fig}</div>` : ""}${choicesHTML}`;
}
const mqMissing = (p) => p.labels.filter(l => !mathMarks[l]).length;
const mqCheckLabel = (n) => (n ? `あと${n}か所マークすると答え合わせ` : "答え合わせ");
function mathQuestionHTML(p) {
  const n = mqMissing(p);
  return `<div class="vq mq">
      ${mqHead(p)}
      ${mqTimeHTML(p)}
      ${mqBodyHTML(p)}
      <p class="mq-label">解答欄</p>
      <div class="exam-t mq-form pick" id="mq-form">${mathFormHTML(p, mathMarks, mqCurOf(p))}</div>
      <div class="mq-pad" id="mq-pad">${mathPadHTML(p)}</div>
      <button type="button" class="primary big-action mq-check" data-mq-check ${n ? "disabled" : ""}>${mqCheckLabel(n)}</button>
      <button type="button" class="outline mq-pass" data-mq-pass>パスして解答・解説を見る</button>
    </div>`;
}
// 解答・解説の画面（問題とは別の画面）：結果 → 正しい答え（とあなたの答え）→ 解き方 → ポイント
// inList＝テストの結果の一覧の中（題名はもう出ている）
function mathAnswerHTML(p, a, inList) {
  const wrong = a.ok || a.pass ? [] : p.labels.filter(l => a.marks[l] !== p.key[l]);
  return `<div class="vq ex mq-ans">
      ${exMark(a.ok, a.pass ? (inList ? "未回答" : "パス") : undefined, a.sec != null && !a.pass ? `<small>${fmtSec(a.sec)}（目安 ${fmtSec(mathTargetOf(p.id))}）</small>` : "")}
      ${inList ? "" : `<p class="ex-ttl">${esc(p.field)}　${esc(p.title)}</p>`}
      ${mqBodyHTML(p, true)}
      ${exSec("答え", `<div class="exam-t mq-form">${mathFormHTML(p, p.key)}</div>${wrong.length ? `<p class="ex-mine">あなたの答え　${wrong.map(l => `<span>${esc(l)}：${esc(mqShow(p, l, a.marks[l]) || "なし")}</span>`).join("")}</p>` : ""}`)}
      ${exSec("考え方", `<div class="ex-t">${richText(p.point)}</div>`)}
      ${exSec("解き方", p.steps.map(x => `<div class="ex-step">${richText(x)}</div>`).join(""))}
    </div>`;
}
// 結果画面の一覧（分野・型）
function mathRows(list, td) {
  return `<ul class="vx-rows">${list.map(e => {
    const p = mathProb(e), ok = td.results[e.id], ps = td.passed?.[e.id];
    return `<li class="${ok ? "ok" : "ng"}">${ok ? ICON_CHECK : ICON_CROSS}<span class="vr-w mq-rw">${esc(p.title)}</span><span class="vr-j">${esc(p.field)}${ps ? "・パス" : ""}</span></li>`;
  }).join("")}</ul>`;
}
function renderMath() {
  if (mqKey !== mc.key) return withCourse(mqKey, renderMath);
  const td = math.today;
  if (!td) return;
  $("math-title").textContent = mathTrial ? `【お試し】${mc.title}（記録されません）` : mc.title;
  const n = td.list.length, body = $("math-body");
  if ((td.phase === "main" && td.idx < n) || (td.phase === "review" && td.queue.length)) {
    const e = mathEntry(td), p = mathProb(e);
    const answered = td.answered && td.answered.id === e.id && td.answered.seed === e.seed ? td.answered : null;
    const main = td.phase === "main";
    $("math-progress").textContent = main ? `${td.idx + 1} / ${n}問` : `復習 のこり${td.queue.length}問`;
    const last = main ? td.idx === n - 1 : answered?.ok && td.queue.length === 1;
    if (answered) mqStop(); else setTimeout(() => mqStart(e), 0);
    body.innerHTML = `${main ? `<div class="pr-progress"><div style="width:${Math.round(td.idx / n * 100)}%"></div></div>`
        : `<p class="vq-review-tag">まちがえた問題の復習（数値を変えて出します。全部正解するまで続きます）</p>`}
      ${answered ? mathAnswerHTML(p, answered) : mathQuestionHTML(p)}
      ${answered ? `<div class="pr-nav"><button type="button" class="primary big-action" data-mq-next>${main ? (last ? "結果を見る" : "次の問題へ →") : (last ? "完了！" : "次へ →")}</button></div>` : ""}`;
  } else if (td.phase === "main") {
    mqStop();
    const wrong = td.list.filter(e => td.results[e.id] === false), ok = n - wrong.length;
    $("math-progress").textContent = `${ok} / ${n}問 正解`;
    body.innerHTML = `<div class="pr-done">
        <p class="pr-done-title">${wrong.length ? `${n}問おわり！` : "全問正解！"}</p>
        <p class="pr-done-score">${ok}<small> / ${n}問 正解</small></p>
        ${mathRows(td.list, td)}
        ${wrong.length ? `<p class="mock-note">まちがえた ${wrong.length}問は、数値を変えた問題で全部正解するまで復習します。</p>
          <div class="pr-done-actions"><button type="button" class="primary big-action" data-mq-review>復習をはじめる</button></div>`
        : `<div class="pr-done-actions"><button type="button" class="primary big-action" data-mq-finish>完了にする</button></div>`}
      </div>`;
  } else {
    const day = math.days?.[td.date];
    $("math-progress").textContent = "完了";
    body.innerHTML = `<div class="pr-done">
        <p class="pr-done-title">${mathTrial ? "お試し 完了！" : `${mc.title} 完了！`}</p>
        ${mathTrial ? "" : `<p class="pr-done-score">${mathStreak()}<small> 日連続</small></p>`}
        <p class="mock-note">1回目で ${day?.first ?? td.list.filter(e => td.results[e.id]).length}/${day?.total ?? n} 問正解。また明日！</p>
        <p class="vx-rows-h">今日の${n}問（まちがえた問題は、次は別の数値で出ます）</p>
        ${mathRows(td.list, td)}
        <div class="pr-done-actions">
          ${mathTrial ? `<button type="button" class="primary" data-mq-trial-again>もう一度（別の${mathN()}問）</button>` : ""}
          <button type="button" class="outline" data-mq-close>閉じる</button></div>
      </div>`;
  }
  body.scrollTop = 0;
}
$("math-body").addEventListener("click", (ev) => withCourse(mqKey, () => mathBodyClick(ev)));
async function mathBodyClick(ev) {
  const td = math.today;
  if (ev.target.closest("[data-mq-trial-again]")) return startMathTrial();
  if (ev.target.closest("[data-mq-close]")) return closeMath();
  if (!td || (role !== "student" && !mathTrial)) return;
  // マークする枠を選ぶ：枠の列のボタン、または解答欄の枠（mqb-番号）を押す
  const slot = ev.target.closest("[data-mq-slot], .mqb");
  if (slot && !slot.disabled && !td.answered) {
    const p = mathProb(mathEntry(td));
    const l = slot.dataset.mqSlot ?? p.labels[Number([...slot.classList].find(c => /^mqb-\d+$/.test(c))?.slice(4))];
    if (l) { mqCur = l; mqRefresh(p); }
    return;
  }
  // マーク：同じ値をもう一度押すか「消す」で取り消し。マークしたら次のまだの枠へ
  const key = ev.target.closest("[data-mq-key]");
  if (key && !key.disabled && !td.answered) {
    const p = mathProb(mathEntry(td)), l = mqCurOf(p), o = key.dataset.mqKey;
    mathMarks[l] = o === "" || mathMarks[l] === o ? "" : o;
    if (mathMarks[l]) { const i = p.labels.indexOf(l); mqCur = [...p.labels.slice(i + 1), ...p.labels.slice(0, i)].find(x => !mathMarks[x]) ?? l; }
    else mqCur = l;
    mqRefresh(p);
    return;
  }
  // 答え合わせ、またはパス（わからないとき。不正解と同じ扱いで、翌日にまた出て、その日の復習にも入る）
  const pass = !!ev.target.closest("[data-mq-pass]");
  if ((ev.target.closest("[data-mq-check]") || pass) && !td.answered) {
    const e = mathEntry(td), p = mathProb(e);
    if (!pass && mqMissing(p)) return;
    const marks = Object.fromEntries(p.labels.map(l => [l, mathMarks[l] ?? ""]));
    const ok = !pass && p.labels.every(l => marks[l] === p.key[l]);
    const sec = mqElapsed(); mqStop(); mqForget(mqClock.key);   // 答えた問題の時間は、もう覚えておかない
    td.answered = { id: e.id, seed: e.seed, marks, ok, sec, ...(pass ? { pass: true } : {}) };
    const w = math.items[e.id] ?? { box: 0, ok: 0, ng: 0 };
    if (td.phase === "main") {
      td.results[e.id] = ok;
      if (pass) { td.passed = { ...(td.passed ?? {}), [e.id]: true }; w.pass = (w.pass ?? 0) + 1; }
      // 次に出す日：正解なら間をあけ、まちがえたら翌日（1→2→4→7→15→30日）
      w.box = ok ? Math.min((w.box ?? 0) + 1, BOX_DAYS.length - 1) : 0;
      w.due = addDays(td.date, ok ? BOX_DAYS[w.box] : 1);
      w[ok ? "ok" : "ng"] = (w[ok ? "ok" : "ng"] ?? 0) + 1;
      w.last = td.date;
      // かかった時間（秒）：合計・回数・前回。先生の苦手まとめで平均を出す
      // パスした時間は「時間がかかっている問題」の平均に入れない
      if (!pass) { w.tsum = (w.tsum ?? 0) + sec; w.tn = (w.tn ?? 0) + 1; w.tlast = sec; }
      td.secs = { ...(td.secs ?? {}), [e.id]: sec };
    }
    w.sig = p.sig;   // 次に出すときは、これと違う数値にする
    math.items[e.id] = w;
    saveMath();
    // パスは○✕の演出なしで、すぐ解答・解説へ
    if (!pass) {
      navigator.vibrate?.(ok ? 30 : [60, 40, 60]);
      // 枠の列に、合っていた枠・まちがえた枠を色で出す（○✕の演出の間）
      $("math-body").querySelectorAll("[data-mq-key]").forEach(b => { b.disabled = true; });
      $("math-body").querySelectorAll(".mq-slot").forEach(b => { const l = b.dataset.mqSlot; b.disabled = true; b.classList.remove("on"); b.classList.add(marks[l] === p.key[l] ? "correct" : "wrong"); });
      $("math-body").querySelectorAll("[data-mq-check],[data-mq-pass]").forEach(b => { b.disabled = true; });
      await showMark(ok, "math-view");
    }
    renderMath();   // mqKey のコースで描き直す
    return;
  }
  if (ev.target.closest("[data-mq-next]") && td.answered) {
    if (td.phase === "main") td.idx++;
    else {
      // 復習：正解ならその問題は終わり。まちがえたら数値を変えて列の最後へ
      const e = td.queue.shift();
      if (!td.answered.ok) td.queue.push({ id: e.id, seed: freshSeed(e.id, [mathProb(e).sig]) });
      if (!td.queue.length) finishMath();
    }
    td.answered = null; mathMarks = {}; mqCur = null;
    renderMath(); saveMath();
    return;
  }
  if (ev.target.closest("[data-mq-review]")) {
    td.phase = "review";
    // その日に出した問題とは別の数値で出す
    td.queue = shuffle(td.list.filter(e => td.results[e.id] === false)).map(e => ({ id: e.id, seed: freshSeed(e.id, [mathProb(e).sig]) }));
    td.answered = null; mathMarks = {}; mqCur = null;
    renderMath(); saveMath();
    return;
  }
  if (ev.target.closest("[data-mq-finish]")) { finishMath(); renderMath(); saveMath(); }
}
function finishMath() {
  const td = math.today;
  td.phase = "done";
  const first = td.list.filter(e => td.results[e.id]).length;
  math.days = { ...(math.days ?? {}), [td.date]: { done: true, first, total: td.list.length, finishedAt: Date.now() } };
}

// 解放した数学のコース（ⅡB・ⅢC・難関大）：カードの描画・記録の購読・苦手まとめ
// 出すかどうか：先生が解放したか、宿題「毎日の数学ⅡB」などの期間中（seriesOn も宿題中は解放にするが、念のためここでも見る）
const mathCourseOn = (k) => seriesOn(k) || hwQuotaToday(`daily-${k}`) != null;
function renderExtMathCards() { EXT_MATH.forEach(k => withCourse(k, renderMathCard)); }
function resetExtMath() { EXT_MATH.forEach(k => { delete MSTATE[k]; delete MVIEW[k]; }); renderExtMathCards(); }
function watchExtMath() {
  EXT_MATH.forEach(k => {
    unsubs.push(onSnapshot(doc(db, "students", currentSid, MC[k].path, "state"), snap => {
      const d = snap.exists() ? snap.data() : {};
      const data = { items: d.items ?? {}, days: d.days ?? {}, today: d.today ?? null, level: d.level ?? 1 };
      loadedDocs.add(k);
      const open = !$("math-view").hidden && mqKey === k;
      if (mathTrial && open) { mathReal = data; return; }
      if (role === "student" && open) return;   // 解いている最中は上書きしない
      MSTATE[k] = data;
      withCourse(k, renderMathCard);
      renderWeakCard();
      renderCalendars();
      if (homework.some(r => r.type === `daily-${k}`)) { renderHomework(); renderCalendarFeed(); }
    }));
  });
}
function extMathWeakHTML() {
  return EXT_MATH.filter(k => mathCourseOn(k)).map(k => withCourse(k, () => { const h = mathWeakHTML(); return h ? `<section class="wk-sec"><p class="wk-h wk-math">${esc(mc.short)}</p>${h}</section>` : ""; })).join("");
}

/* ---------- 毎週テスト（1週間に1回、日曜しめきり。英語50問・数学50問を別々に受ける） ----------
   宿題と同じ並びに出す：土日は「今日やること」、平日は「これからの宿題」。月曜から日曜の夜まで、いつでも進められる
   英語：単語10（英→日5・日→英5）／英単語10（毎日の形式）／文法・解釈10／短い長文10／苦手10（苦手なジャンルほど多く）
   数学：先生が選んだ単元から同じくらいずつ
   月一模試（kind: "mock"）も同じ仕組みで動かす。月の最後の日が入る週（月〜日）に1回。英語50問60分・数学30問70分で、
   まちがえた問題にかたよらせず、いまの実力の前後の難易度をまんべんなく出す。記録は weekly/{土曜の日付}-mock-{en|math}
   どの枠も、前にまちがえた問題（形・選択肢・数値・問題を変えて）を先に入れ、残りを新しい問題と復習でうめる。
   記録は students/{sid}/weekly/{その週の土曜の日付}-{en|math}。提出するまで正解は出さない。提出したら毎日の学習の記録（次に出す日）にも入れる */
const WT_N = 50, WT_BLOCK = 10;
const WT_START = "2027-01-02";   // 最初の回（土曜）。この日までは生徒・保護者に出さない（先生のお試しはできる）
const wtBegun = () => localToday() >= WT_START;
const MOCK_START = "2027-01";     // 月一模試の最初の月
const MOCK_SET = { en: { n: 50, min: 60 }, math: { n: 30, min: 70 } };
const WT_NAME = { en: "英語", math: "数学" };
const WT_SEC = [["word", "単語の意味"], ["vocab", "英単語"], ["gram", "文法・解釈"], ["read", "長文"], ["weak", "苦手"]];
const WT_EN = ["vocab", "en-grammar", "en-interp", "en-short", "en-idiom", "en-hard"];
// 数学の6科目 → [科目, 名前, コース, 分野]
const WT_SUB = [["1", "数学Ⅰ", "math-1a", ["num", "quad", "trig", "data"]], ["A", "数学A", "math-1a", ["prob", "geo", "int"]],
  ["2", "数学Ⅱ", "math-2b", ["eq", "geo", "trig", "exp", "calc"]], ["B", "数学B", "math-2b", ["seq", "stat"]],
  ["3", "数学Ⅲ", "math-3c", ["func", "lim", "diff", "int"]], ["C", "数学C", "math-3c", ["vec", "curve", "cplx"]]];
const WT_MSEC = [["vocab", "英単語"], ["grammar", "文法"], ["interp", "解釈"], ["long", "長文"]];   // 月一模試の英語
const wtSecName = (s) => WT_SEC.find(x => x[0] === s)?.[1] ?? WT_MSEC.find(x => x[0] === s)?.[1] ?? WT_SUB.find(x => x[0] === s)?.[1] ?? "";
let wt = null, wtTrial = false, wtLast = null, wtSel = null, wtMode = "pt", wtTried = false;   // いま開いているテスト／先生のお試し／「前と次」を押した位置／推移で選んだ回／推移に出すもの（pt スコア・pct 正解率）
let wtKind = "week", wtTick = null;                  // 推移に出すテスト（week 毎週・mock 月一）／月一模試の残り時間
const wtRangeOpen = { week: false, mock: false };    // 先生の「数学の出題範囲」を開いているか
const wtDow = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d).getDay(); };
// その日が入る回（月曜〜日曜。土曜の日付で呼ぶ）と、しめきり（日曜）
const wtWeek = (iso = localToday()) => { const w = wtDow(iso); return w === 0 ? addDays(iso, -1) : addDays(iso, 6 - w); };
// 前の形（英語10問・数学5問を1回で）の記録には subj がない
const wtId = (w) => w.kind === "mock" ? `${w.week}-mock-${w.subj}` : w.subj ? `${w.week}-${w.subj}` : w.week;
const wtKindOf = (w) => w.kind ?? "week";
const wtRef = (w) => doc(db, "students", currentSid, "weekly", wtId(w));
const wtFind = (week, subj, kind = "week") => weekly.find(w => w.week === week && w.subj === subj && wtKindOf(w) === kind) ?? (kind === "week" ? weekly.find(w => w.week === week && !w.subj) : undefined);
// 月一模試の週か：その週の月曜と次の月曜で月が変わる＝月の最後の日が入っている。入っていればその月（"2027-01"）を返す
const wtMockMonth = (week) => { const m = addDays(week, -5).slice(0, 7); return m >= MOCK_START && m !== addDays(week, 2).slice(0, 7) ? m : null; };
const wtMockWeek = () => { let w = wtWeek(); while (!wtMockMonth(w)) w = addDays(w, 7); return w; };   // 今週か、次に来る模試の週
const wtMonthName = (week) => `${Number(addDays(week, -5).slice(5, 7))}月`;
const wtMockSpan = (week) => `${fmtMD(addDays(week, -5))}（月）〜${fmtMD(wtDue(week))}（日）`;
const wtDue = (week = wtWeek()) => addDays(week, 1);
// 数学の範囲：単元ごと（"math-1a:num" の形）。毎週テストと月一模試で別々に決められる。
// 決めていなければ、月一模試は毎週テストと同じ。毎週テストは、前に選んだ科目か、解放中のコースの全単元
const WT_UNITS = WT_SUB.flatMap(([sub, , key, fs]) => fs.map(f => ({ sub, key, f, id: `${key}:${f}` })));
function wtUnits(kind = "week") {
  const st = curStudent() ?? {}, set = kind === "mock" ? st.mockUnits ?? st.weeklyUnits : st.weeklyUnits;
  return WT_UNITS.filter(u => Array.isArray(set) ? set.includes(u.id) : Array.isArray(st.weeklyMath) ? st.weeklyMath.includes(u.sub) : seriesOn(u.key));
}
const wtUnitName = (u) => MC[u.key].FIELDS[u.f];
// 「数学Ⅰ、数学B（数列）」：全部選んだ科目は名前だけ、一部なら単元も書く
const wtRangeText = (kind) => { const on = wtUnits(kind); return WT_SUB.map(([sub, name, , fs]) => { const x = on.filter(u => u.sub === sub); return !x.length ? "" : x.length === fs.length ? name : `${name}（${x.map(wtUnitName).join("・")}）`; }).filter(Boolean).join("、"); };
const wtSubjs = (kind = "week") => [...(WT_EN.some(k => SERIES_BY[k] && seriesOn(k)) ? ["en"] : []), ...(wtUnits(kind).length ? ["math"] : [])];

/* 日々トレの問題（毎週テスト・月一模試だけで使う。毎日の学習には出さない）。テストを開くときに読む。
   数学 moshi/hibi_math.js（219型）、英語 moshi/hibi_en.js（英単語・文法・解釈・長文）。どちらも tools/hibi/sync.mjs で日々トレから取りこむ。
   HB[コース・シリーズ] に一覧、HB_D に英単語の難易度。ほかの問題は、それ自体に難易度 d が付いている */
const HB = {}, HB_D = {};
let hbMath = null, hbEn = null;
const loadHbMath = () => hbMath ??= import("./moshi/hibi_math.js").then(m => {
  Object.entries(m.HIBI).forEach(([key, ts]) => {
    const c = MC[key], by = Object.fromEntries(ts.map(t => [t.id, t])), base = c.makeProblem;
    HB[key] = ts; c.HB_BY = by;
    c.makeProblem = (id, seed) => by[id] ? m.makeHibi(key, by[id], c.FIELDS[by[id].f], seed) : base(id, seed);
  });
}).catch(() => { hbMath = null; });
const loadHbEn = () => hbEn ??= loadEn().then(() => import("./moshi/hibi_en.js")).then(m => {
  m.HIBI_WORDS.forEach(o => { const id = `${o.w}:${o.pos}`; if (VOCAB_BY_ID[id]) return;
    VOCAB_BY_ID[id] = [o.w, o.pos, o.ja, o.ex, o.exj, o.grp, o.tip]; SYN[id] = [o.syn, o.synj]; EX[id] = { form: o.form, d: o.d }; HB_D[id] = o.d9; });
  HB.vocab = Object.keys(HB_D).map(id => ({ id, lv: 4, x: 1 }));
  HB_CANDS.push(...candsOf(Object.keys(HB_D).map(id => VOCAB_BY_ID[id])), ...VOCAB_CANDS.filter(c => wtDiffOf("vocab", c.src) >= 5));
  [["en-grammar", m.HIBI_GRAMMAR], ["en-interp", m.HIBI_INTERP], ["en-reading", m.HIBI_READING]].forEach(([k, list]) => { HB[k] = list; list.forEach(d => { EN_BY_ID[k][d.id] = d; }); });
}).catch(() => { hbEn = null; });
// 数学の型（ノビノートの型か、日々トレの型）
const wtType = (key, id) => MC[key]?.BY_ID[id] ?? MC[key]?.HB_BY?.[id];

// 短い長文のデータ（テストを開くときだけ読む）
let EN_SHORT = [], SHORT_BY = {}, shortLoading = null;
const loadShort = () => shortLoading ??= import("./moshi/en_short.js").then(m => { EN_SHORT = m.EN_SHORT; SHORT_BY = Object.fromEntries(EN_SHORT.map(x => [x.id, x])); }).catch(() => { shortLoading = null; });
async function wtLoad(subjs) {
  const en = subjs.includes("en"), ma = subjs.includes("math");
  await Promise.all([...(en ? [loadHbEn(), loadShort()] : []), ...(ma ? [loadHbMath()] : [])]);
  if ((!en || (HB.vocab && EN_SHORT.length)) && (!ma || HB["math-1a"])) return true;
  alert("問題を読み込めませんでした。通信を確かめて、もう一度押してください。"); return false;
}
// 短い長文の記録は、これまでの毎週テストの結果からまとめる
function wtShortItems() {
  const h = {};
  [...weekly].filter(w => w.phase === "done").sort((a, b) => a.week.localeCompare(b.week)).forEach(w => w.items.forEach((it, i) => {
    if (it.k !== "p") return;
    const x = (h[it.id] ??= { ok: 0, ng: 0, box: 0 }), ok = w.res[i];
    x[ok ? "ok" : "ng"]++; x.box = ok ? x.box + 1 : 0; x.last = w.week;
  }));
  return h;
}

// 弱さの点数：まちがえた回数が多い・まだ直っていない・最近まちがえた ほど高い
const wtScore = (w, t) => (w.ng ?? 0) - (w.ok ?? 0) * .3 + ((w.box ?? 0) === 0 ? 1.5 : 0) + ((w.last ?? "") >= addDays(t, -14) ? 1 : 0);
const wtIsMiss = (w) => (w.ng ?? 0) > 0 && (w.box ?? 0) < 3;
const wtMissed = (items, has) => { const t = localToday();
  return Object.entries(items ?? {}).filter(([id, w]) => has(id) && wtIsMiss(w)).sort((a, b) => wtScore(b[1], t) - wtScore(a[1], t)).map(([id]) => id); };
// まちがいのない復習：定着していないもの → 前に出したのが古いもの
const wtReview = (items, has) => Object.entries(items ?? {}).filter(([id, w]) => has(id) && !wtIsMiss(w))
  .sort((a, b) => (a[1].box ?? 0) - (b[1].box ?? 0) || (a[1].last ?? "").localeCompare(b[1].last ?? "")).map(([id]) => id);
// 正答率の低い順の単元（2回以上解いて8割未満）
function wtWeakUnits(items, unitOf) {
  const by = {};
  Object.entries(items ?? {}).forEach(([id, w]) => { const u = unitOf(id); if (!u) return; const b = (by[u] ??= { ok: 0, n: 0 }); b.ok += w.ok ?? 0; b.n += (w.ok ?? 0) + (w.ng ?? 0); });
  return Object.entries(by).filter(([, b]) => b.n >= 2 && b.ok / b.n < .8).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).map(([u]) => u);
}
/* 難易度（1〜10）は問題1つずつに付けてある（moshi/difficulty.js）。英語も数学も同じ物さし。
   単発の英単語は、文の中で答える形よりやさしいので1つ下げる。データにない問題は、レベル1〜3から見積もる */
// 基礎：公式や単語をそのまま使う（教科書の例題・英検準2級の入口まで）／基本：2〜3つ組み合わせる（教科書の章末・準2級）／標準：場合分けや誘導がある（共通テスト・2級）
// 応用：単元をまたぐ、誘導が少ない（MARCH・地方国公立・準1級の入口）／発展：方針を自分で立てる（旧帝大・早慶・準1級以上）
const WT_LV = ["基礎", "基本", "標準", "応用", "発展"];
const wtStage = (d) => Math.max(1, Math.min(5, Math.ceil(Math.round(d) / 2)));   // 難易度1〜10 → 5つの名前（2段ずつ）
const lvBars = (n, of) => `<i aria-hidden="true">${Array.from({ length: of }, (_, i) => `<s${i < n ? ` class="on"` : ""}></s>`).join("")}</i>`;
const wtLvChip = (d) => `<span class="qlv"><b>難易度${Number.isInteger(d) ? d : d.toFixed(1)}</b>${lvBars(wtStage(d), 5)}<span>${WT_LV[wtStage(d) - 1]}</span></span>`;
const wtDiffMap = {};
function wtDiffOf(key, id) {
  if (!wtDiffMap[key]) {
    const d = DIFF[key], data = key === "en-short" ? EN_SHORT : EN_DATA[key];
    if (key === "vocab") wtDiffMap.vocab = Object.fromEntries(Object.entries(d).flatMap(([n, ids]) => ids.split("|").map(x => [x, Number(n)])));
    else if (typeof d === "object") wtDiffMap[key] = d;
    else if (d && data?.length) wtDiffMap[key] = Object.fromEntries(data.map((x, i) => [x.id, Number(d[i]) || (d[i] === "0" ? 10 : null)]));
  }
  const x = key === "vocab" ? HB_D[id] : MC[key] ? MC[key].HB_BY?.[id]?.d : EN_BY_ID[key]?.[id]?.x && EN_BY_ID[key][id].d;
  if (x) return x;
  const lv = key === "vocab" ? LEVEL_OF[id] : MC[key] ? MC[key].BY_ID[id]?.lv : key === "en-short" ? SHORT_BY[id]?.lv : EN_BY_ID[key]?.[id]?.lv;
  return wtDiffMap[key]?.[id] ?? (key === "en-reading" ? [4, 6, 8] : key === "math-adv" ? [8, 9, 10] : [3, 5, 8])[(lv || 1) - 1];
}
// 作ったときの難易度を問題に残してある（d）。ない回は、いまのデータから求める
const wtDiff = (it) => it.d ?? Math.max(1, wtDiffOf(it.key, it.id) - (it.k === "w" ? 1 : 0));
/* 難易度の自動調整：ジャンル・科目ごとに、ねらう難易度（1〜10）を持つ。毎週テストの正答率が8割以上なら上げ（9割以上は大きく）、
   5割未満なら下げ（3割5分未満は大きく）、その間は同じ。最初は、生徒がいま選んでいるレベルの平均。
   使った値は aim、その枠で出せる範囲は rng としてテストに残す。半分以上が未回答の枠は、実力とみなさず動かさない */
function wtStep(w, sec) {
  let ok = 0, n = 0, blank = 0;
  w.items.forEach((it, i) => { if (it.sec !== sec) return; n++; if (w.res?.[i]) ok++; if (w.ans?.[i] == null) blank++; });
  if (n < 4 || blank * 2 >= n) return 0;
  const p = ok / n;
  return p >= .9 ? 1.2 : p >= .8 ? .7 : p < .35 ? -1.2 : p < .5 ? -.7 : 0;
}
const wtClamp = (x, [lo, hi] = [1, 10]) => Math.round(Math.max(lo, Math.min(hi, x)) * 100) / 100;
const wtMean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 5;
// その枠で出せる難易度の範囲（両はしの1割は、数が少ないので除く）
const wtRange = (ds) => { const a = ds.slice().sort((x, y) => x - y); return a.length ? [a[Math.floor((a.length - 1) * .1)], a[Math.ceil((a.length - 1) * .9)]] : [1, 10]; };
function wtLevel(subj, sec, start, rng) {
  return [...weekly].filter(w => w.phase === "done" && w.subj === subj && wtKindOf(w) === "week" && w.items.some(it => it.sec === sec)).sort((a, b) => a.week.localeCompare(b.week))
    .reduce((l, w) => wtClamp((w.aim?.[sec] ?? l) + wtStep(w, sec), rng), wtClamp(start, rng));
}
// steps の順に n 個選ぶ。steps＝[候補の id, 理由, その段で入れる最大数, 入れかえ（なくてもよい）]。used に入っているものは出さない。
// はじめは L から離れすぎない問題だけで選び、足りない分を、近い順に足す。新しい問題は、平均が L になるように選ぶ。
// spread（月一模試）があるときは、L からのずれをその順に変えて、やさしい問題から難しい問題まで混ぜる
function wtPick(used, key, n, steps, L, spread) {
  const out = [], dOf = (id) => wtDiffOf(key, id), free = (id) => !used.has(`${key}|${id}`); let sum = 0;
  const add = (id, why) => { used.add(`${key}|${id}`); sum += dOf(id); out.push({ id, why }); };
  for (const near of [spread ? 3.5 : 2.5, 99]) for (const [ids, why, max, swap] of steps) {
    let c = out.filter(x => x.why === why).length;
    if (why === "new" || spread) {
      const pool = ids.filter(id => free(id) && Math.abs(dOf(id) - L) <= near);
      while (pool.length && out.length < n && c < max) {
        const T = spread ? L + spread[out.length % spread.length] : Math.max(L - 2, Math.min(L + 2, L + (L * out.length - sum) * .5));
        let at = 0, best = Infinity;
        pool.forEach((id, i) => { const v = Math.abs(dOf(id) - T) + Math.random() * 1.2; if (v < best) { best = v; at = i; } });
        add(pool.splice(at, 1)[0], why); c++;
      }
      continue;
    }
    const list = near < 99 ? ids : ids.slice().sort((a, b) => Math.abs(dOf(a) - L) - Math.abs(dOf(b) - L));
    for (const id0 of list) {
      if (out.length >= n || c >= max) break;
      const id = swap ? swap(id0) : id0;
      if (!free(id) || Math.abs(dOf(id) - L) > near) continue;
      add(id, why); c++;
    }
  }
  return out;
}
// 意味が重なるか（漢字・カタカナを含む2文字が同じなら重なりとみなす）。答えが2つにならないように使う
const wtBits = (s) => { const x = []; for (let i = 0; i < s.length - 1; i++) { const b = s.slice(i, i + 2); if (/[一-龥ァ-ヶ]/.test(b)) x.push(b); } return x; };
const wtNear = (a, b) => { const B = new Set(wtBits(b)); return a === b || wtBits(a).some(x => B.has(x)); };
// 熟語・難単語のアレンジ：いつもの「下線部の意味」ではなく、日本語から英語を選ぶ形にする
const wtMeanOf = (it) => it.mean || it.c[0];
function wtReverseChoices(key, id) {
  const it = EN_BY_ID[key][id], mean = wtMeanOf(it);
  const pool = shuffle(EN_DATA[key].filter(d => d.id !== id && d.tag !== it.tag && !wtNear(wtMeanOf(d), mean)));
  // 意味の終わりの形（〜する・〜な）と難しさが近いものを先に。形だけで答えが分からないようにする
  const pos = (d) => { const m = senses(wtMeanOf(d))[0] ?? ""; return /[うくぐすつぬぶむる]$/.test(m) ? "動" : /[いなのた]$/.test(m) ? "形" : "名"; };
  const rank = (d) => (pos(d) === pos(it) ? 0 : 20) + Math.abs(wtDiffOf(key, d.id) - wtDiffOf(key, id)), ds = pool.sort((a, b) => rank(a) - rank(b)).slice(0, 3);
  return shuffle([it.tag, ...ds.map(d => d.tag)]);
}
// 単発の英単語：同じ品詞で意味の重ならない3語を混ぜる。list は英語と日本語の組で、英→日・日→英のどちらにも使う
function wtWordChoices(key, id) {
  if (key !== "vocab") return wtReverseChoices(key, id).map(t => ({ t, ja: wtMeanOf(EN_DATA[key].find(d => d.tag === t)) }));
  const v = VOCAB_BY_ID[id], mine = new Set(senses(v[2])), syn = synOf(id).t.toLowerCase(), lv = wtDiffOf("vocab", id);
  const ok = (c) => c[0] !== v[0] && c[0].toLowerCase() !== syn && synOf(`${c[0]}:${c[1]}`).t.toLowerCase() !== v[0].toLowerCase() && !(v[5] && c[5] === v[5]) && !senses(c[2]).some(s => mine.has(s)) && !wtNear(c[2], v[2]);
  const pool = shuffle([...VOCAB, ...Object.keys(HB_D).map(x => VOCAB_BY_ID[x])].filter(ok)), rank = (c) => (c[1] === v[1] ? 0 : 20) + Math.abs(wtDiffOf("vocab", `${c[0]}:${c[1]}`) - lv);
  const out = [];
  for (const c of pool.sort((a, b) => rank(a) - rank(b))) { if (out.length === 3) break; if (!out.some(o => o[0] === c[0] || wtNear(o[2], c[2]))) out.push(c); }
  return shuffle([v, ...out]).map(c => ({ t: c[0], ja: c[2] }));
}
// 英語1問：k＝"w"（単発の英単語） | "v"（英単語・毎日の形式） | "s"（シリーズ） | "r"（日本語から選ぶ） | "p"（短い長文） | "l"（長文の設問）
function wtMakeEn(key, { id, why }, sec) {
  const base = { key, id, why, sec, d: wtDiffOf(key, id) };
  if (key === "vocab") {
    const w = vocab.words?.[id];
    // 前とちがう形式にする（空所補充 ⇔ 近い意味）。選択肢も前とちがうものにする
    const fmt = !EX[id]?.d?.length || w?.lastFmt === "blank" ? "syn" : "blank";
    return { k: "v", ...base, fmt, list: (fmt === "blank" ? makeBlankChoices(id, w?.bpos) : makeChoices(id, w?.prev)).map(c => ({ t: c.t, ja: c.ja ?? "" })) };
  }
  if (key === "en-short") return { k: "p", ...base, order: srOrder(null) };
  if (why === "miss" && (key === "en-idiom" || key === "en-hard")) return { k: "r", ...base, list: wtReverseChoices(key, id) };
  return { k: "s", ...base, order: srOrder(srState(key).items?.[id]?.at?.[id]) };
}
const MOCK_SPREAD = [-2, 0, 2, -1, 1, 0];   // 月一模試：ねらう難易度からのずれ
function wtBuildEn(mock) {
  const used = new Set(), short = wtShortItems(), t = localToday();
  const itemsOf = (k) => k === "vocab" ? vocab.words ?? {} : k === "en-short" ? short : srState(k).items;
  const listOf = (k) => [...(k === "vocab" ? VOCAB_IDS.map(id => ({ id, lv: LEVEL_OF[id] })) : k === "en-short" ? EN_SHORT : EN_DATA[k]), ...(HB[k] ?? [])];
  const has = (k) => (id) => k === "vocab" ? !!VOCAB_BY_ID[id] : k === "en-short" ? !!SHORT_BY[id] : !!EN_BY_ID[k][id];
  // 枠ごとのねらう難易度と、出せる範囲。英単語の難しいほうは、難単語シリーズの語で足す
  const dOf = (k) => listOf(k).map(d => wtDiffOf(k, d.id)), lvD = (k, lv) => wtMean(listOf(k).filter(d => d.lv === lv && !d.x).map(d => wtDiffOf(k, d.id)));
  const words = [...dOf("vocab"), ...dOf("en-hard")], rng = { word: wtRange(words.map(d => Math.max(1, d - 1))), vocab: wtRange(words), gram: wtRange([...dOf("en-grammar"), ...dOf("en-interp")]), read: wtRange(dOf("en-short")) };
  const start = { word: lvD("vocab", vocabLevel()) - 1, vocab: lvD("vocab", vocabLevel()), gram: wtMean([lvD("en-grammar", srLevel("en-grammar")), lvD("en-interp", srLevel("en-grammar"))]), read: lvD("en-short", vocabLevel()) };
  const aim = Object.fromEntries(Object.keys(rng).map(k => [k, wtLevel("en", k, start[k], rng[k])]));
  const aimOf = (k) => k === "vocab" || k === "en-idiom" ? aim.vocab : k === "en-short" || k === "en-reading" ? aim.read : k === "en-hard" ? Math.max(7, aim.vocab) : aim.gram;
  // 文法・解釈でまちがえた問題は、同じ単元で難易度の近い別の問題に入れかえる（まだ出ていないもの→定着していないもの。なければ同じ問題を並べかえて）
  const swapOf = (k, L) => k !== "en-grammar" && k !== "en-interp" ? null : (id) => {
    const it = EN_BY_ID[k][id], st = srState(k).items;
    const c = shuffle(listOf(k).filter(d => d.tag === it.tag && d.id !== id && !used.has(`${k}|${d.id}`)));
    return (c.filter(d => !st[d.id]).sort((a, b) => Math.abs(wtDiffOf(k, a.id) - L) - Math.abs(wtDiffOf(k, b.id) - L))[0] ?? c.find(d => wtIsMiss(st[d.id])))?.id ?? id;
  };
  // 1つのジャンルから n 問：まちがえた問題（6割まで）→ 苦手な単元 → 復習 → 新しい問題。part は、英単語のまちがいを2つの枠に分けるとき
  const pick = (k, n, part, L = aimOf(k)) => {
    const items = itemsOf(k), miss = wtMissed(items, has(k)), rev = wtReview(items, has(k)), swap = swapOf(k, L);
    const fresh = listOf(k).filter(d => !items[d.id]).map(d => d.id);
    if (mock) return wtPick(used, k, n, [[fresh, "new", n], [rev, "rev", n], [miss, "miss", n]], L, MOCK_SPREAD);
    const weak = swap ? wtWeakUnits(items, id => EN_BY_ID[k][id]?.tag).flatMap(u => shuffle(listOf(k).filter(d => d.tag === u && !items[d.id] && wtDiffOf(k, d.id) <= L + 1.5)).slice(0, 2).map(d => d.id)) : [];
    const cap = Math.ceil(n * .6);
    return wtPick(used, k, n, [[part == null ? miss : miss.filter((_, j) => j % 2 === part), "miss", cap, swap], [weak, "weak", Math.ceil(n * .2)],
      [rev.filter(id => (items[id].due ?? "") <= t && k !== "en-short"), "rev", Math.floor(n * .2)], [fresh, "new", n], [miss, "miss", n], [rev, "rev", n]], L);
  };
  // 英単語 n 問。難易度6.5を超えたら、超えた分だけ難単語シリーズの語を混ぜる（8.5で半分）
  const pickWords = (n, part, L) => { const h = Math.round(n * Math.max(0, Math.min(.5, (L - 6.5) / 4)));
    return [...pick("vocab", n - h, part, L).map(x => ["vocab", x]), ...pick("en-hard", h, null, L).map(x => ["en-hard", x])]; };
  if (mock) {
    // 長文：まだ読んでいないものを先に、やさしい・ふつう・ふつう・難しい の4題。1題につき設問3つ
    const seen = new Set([...Object.keys(srState("en-reading").items), ...weekly.flatMap(w => w.items.filter(it => it.k === "l").map(it => it.id))]), all = shuffle(listOf("en-reading").filter(d => d.qs.length >= 3)), got = [];
    [-2, 0, 0, 2].forEach(o => { const d = all.filter(x => !got.includes(x)).sort((a, b) => (seen.has(a.id) - seen.has(b.id)) * 20 + Math.abs(wtDiffOf("en-reading", a.id) - aim.read - o) - Math.abs(wtDiffOf("en-reading", b.id) - aim.read - o))[0]; if (d) got.push(d); });
    return { items: [...pickWords(16, null, aim.vocab).map(([k, x]) => wtMakeEn(k, x, "vocab")), ...pick("en-grammar", 11).map(x => wtMakeEn("en-grammar", x, "grammar")), ...pick("en-interp", 11).map(x => wtMakeEn("en-interp", x, "interp")),
      ...got.sort((a, b) => wtDiffOf("en-reading", a.id) - wtDiffOf("en-reading", b.id)).flatMap(d => [0, 1, 2].map(qi => ({ k: "l", key: "en-reading", id: d.id, qi, why: seen.has(d.id) ? "rev" : "new", sec: "long", d: wtDiffOf("en-reading", d.id), order: srOrder(null) })))] };
  }
  const word = pickWords(10, 0, aim.word + 1).map(([key, x], i) => ({ k: "w", key, ...x, sec: "word", d: Math.max(1, wtDiffOf(key, x.id) - 1), dir: i % 2 ? "je" : "ej", list: wtWordChoices(key, x.id) })).sort((a, b) => a.dir.localeCompare(b.dir));
  const out = [...word,
    ...pickWords(10, 1, aim.vocab).map(([k, x]) => wtMakeEn(k, x, "vocab")),
    ...["en-grammar", "en-interp"].flatMap(k => pick(k, 5).map(x => wtMakeEn(k, x, "gram"))),
    ...pick("en-short", 10).map(x => wtMakeEn("en-short", x, "read"))];
  // 苦手10問：正答率の低いジャンルほど多く。記録の少ないジャンルは、ほかのジャンルの平均と同じとみなす。長文は時間がかかるので4問まで
  const g = WT_EN.filter(k => k === "en-hard" ? aim.vocab >= 6 || seriesOn(k) : k !== "en-idiom" || seriesOn(k) || Object.keys(itemsOf(k)).length).map(k => {
    const x = Object.values(itemsOf(k)).reduce((a, w) => ({ ok: a.ok + (w.ok ?? 0), n: a.n + (w.ok ?? 0) + (w.ng ?? 0) }), { ok: 0, n: 0 });
    return { k, rate: x.n < 5 ? null : x.ok / x.n, got: 0, max: k === "en-short" ? 4 : 10 };
  });
  const known = g.filter(x => x.rate != null), mean = known.length ? known.reduce((a, x) => a + x.rate, 0) / known.length : .7;
  g.forEach(x => { x.w = (1.05 - (x.rate ?? mean)) ** 2; });
  for (let i = 0; i < 10; i++) g.filter(x => x.got < x.max).sort((a, b) => b.w / (b.got + 1) - a.w / (a.got + 1))[0].got++;
  g.forEach(x => { if (x.got) out.push(...pick(x.k, x.got).map(y => wtMakeEn(x.k, y, "weak"))); });
  if (out.length < WT_N) out.push(...pick("vocab", WT_N - out.length).map(x => wtMakeEn("vocab", x, "weak")));
  return { items: out, aim, rng };
}
// 数学：選んだ単元を同じ数ずつ。単元の中では、まちがえた型（6割まで）→ 復習の日が来た型 → いまの難易度に合う新しい型 の順（月一模試は、難易度をちらして全部の型から）
function wtBuildMath(mock) {
  const cells = wtUnits(mock ? "mock" : "week").map(u => ({ ...u, n: 0 })), N = mock ? MOCK_SET.math.n : WT_N;
  if (!cells.length) return { items: [] };
  const turn = shuffle(cells); for (let i = 0; i < N; i++) turn[i % turn.length].n++;
  const t = localToday(), used = new Set(), aim = {}, rng = {};
  WT_SUB.filter(x => cells.some(c => c.sub === x[0])).forEach(([sub, , key]) => withCourse(key, () => {
    // 範囲は、選んだ単元で出せる問題から決める。最初の難易度は、生徒がいま選んでいるレベルの問題（ノビノートの型）の平均
    const fs = cells.filter(c => c.sub === sub).map(c => c.f), ts = [...mc.TYPES, ...(HB[key] ?? [])].filter(x => fs.includes(x.f)), now = ts.filter(x => !x.x && x.lv === mathLevel());
    rng[sub] = wtRange(ts.map(x => wtDiffOf(key, x.id)));
    aim[sub] = wtLevel("math", sub, wtMean((now.length ? now : ts.filter(x => x.lv === mathLevel())).map(x => wtDiffOf(key, x.id))), rng[sub]);
  }));
  const items = cells.flatMap(({ sub, key, f, n }, ci) => !n ? [] : withCourse(key, () => {
    const all = [...mc.TYPES, ...(HB[key] ?? [])].filter(x => x.f === f).map(x => x.id), has = (id) => all.includes(id), items = math.items ?? {}, L = aim[sub];
    const miss = wtMissed(items, has), rev = wtReview(items, has), fresh = all.filter(id => !items[id]);
    const got = mock ? wtPick(used, key, n, [[all, "new", n]], L, MOCK_SPREAD.map((_, i) => MOCK_SPREAD[(i + ci) % MOCK_SPREAD.length]))
      : wtPick(used, key, n, [[miss, "miss", Math.ceil(n * .6)], [rev.filter(id => (items[id].due ?? "") <= t), "rev", Math.ceil(n * .3)], [fresh, "new", n], [miss, "miss", n], [rev, "rev", n]], L);
    // 型が足りないとき（単元を少しだけ選んだときなど）は、難易度の近い型から順に、別の数値で出す
    const base = got.slice().sort((a, b) => Math.abs(wtDiffOf(key, a.id) - L) - Math.abs(wtDiffOf(key, b.id) - L)); for (let i = 0; got.length < n; i++) got.push(base[i % base.length]);
    const sigs = {};
    return got.map(({ id, why }) => {
      const seen = (sigs[id] ??= [items[id]?.sig].filter(Boolean)), seed = freshSeed(id, seen);   // 数値はいつも、前に出したものと変える
      seen.push(mc.makeProblem(id, seed).sig);
      return { k: "m", key, id, why: mock ? (!items[id] ? "new" : wtIsMiss(items[id]) ? "miss" : "rev") : why, sec: sub, seed, d: wtDiffOf(key, id) };
    }).sort((a, b) => a.d - b.d);
  }));
  return mock ? { items } : { items, aim, rng };
}
function wtBuild(subj, kind = "week") {
  const mock = kind === "mock";
  return { week: mock ? wtMockWeek() : wtWeek(), subj, ...(mock ? { kind, minutes: MOCK_SET[subj].min } : {}), phase: "main", idx: 0, ans: {}, ...(subj === "en" ? wtBuildEn(mock) : wtBuildMath(mock)), startedAt: Date.now() };
}

/* 解く */
const wtSubj = (it) => (it.k === "m" ? "math" : "en");
const wtSubjsOf = (w) => [...new Set(w.items.map(wtSubj))];
// 問題データを直したあとでも、前の回を開けるように確かめる
const wtHas = (it) => it.k === "m" ? !!wtType(it.key, it.id) : it.k === "p" ? !!SHORT_BY[it.id] : it.key === "vocab" ? !!VOCAB_BY_ID[it.id] : !!EN_BY_ID[it.key]?.[it.id];
const wtAnswered = (i) => { const it = wt.items[i], a = wt.ans[i]; if (a == null) return false;
  return it.k === "m" ? withCourse(it.key, () => mathProb(it).labels.every(l => a[l])) : true; };
// 単発の英単語（英単語・難単語シリーズの両方）
const wtWord = (it) => { if (it.key === "vocab") { const v = VOCAB_BY_ID[it.id]; return { w: v[0], ja: v[2], pos: POS_NAME[v[1]] ?? v[1] }; } const d = EN_BY_ID[it.key][it.id]; return { w: d.tag, ja: wtMeanOf(d), pos: "" }; };
const wtSrQ = (it) => srQ(it.key, it.k === "l" ? `${it.id}:${it.qi}` : it.id);
const wtRight = (it) => it.k === "w" ? wtWord(it).w : it.k === "v" ? rightOf(it.id, it.fmt).t : it.k === "r" ? EN_BY_ID[it.key][it.id].tag : 0;
const wtOk = (it, a) => { if (a == null || !wtHas(it)) return false;
  return it.k === "m" ? withCourse(it.key, () => { const p = mathProb(it); return p.labels.every(l => a[l] === p.key[l]); }) : a === wtRight(it); };
async function wtSave() {
  if (role !== "student" || wtTrial || !wt) return;
  try { await setDoc(wtRef(wt), wt); } catch { alert("テストを保存できませんでした。通信を確かめてください。"); }
}
// what＝"en" "math"（毎週テスト）、"mock-en" "mock-math"（月一模試）
async function wtStart(what, trial = false) {
  const mock = what.startsWith("mock-"), subj = mock ? what.slice(5) : what, kind = mock ? "mock" : "week";
  const need = ["weekly", ...(subj === "en" ? ["vocab", "en-grammar", "en-interp", "en-idiom", "en-hard", "en-reading"] : wtUnits(kind).map(u => u.key))];
  const wait = need.find(k => !loadedDocs.has(k));
  if (wait) { waitLoaded(wait); return; }
  if (!trial && (mock ? !wtMockMonth(wtWeek()) : !wtBegun())) return;
  const saved = trial ? null : wtFind(wtWeek(), subj, kind);
  if (mock && !saved && !trial && !confirm(`月一模試 ${WT_NAME[subj]}\n${MOCK_SET[subj].n}問・${MOCK_SET[subj].min}分。始めると時間は止まりません。時間になると自動で提出されます。\n始めますか？`)) return;
  if (!(await wtLoad(saved ? wtSubjsOf(saved) : [subj]))) return;
  wtTrial = trial;
  wt = saved ? structuredClone(saved) : wtBuild(subj, kind);
  if (!wt.items.length) { wt = null; wtTrial = false; alert("出せる問題がありません。先生に出題範囲を選んでもらってください。"); return; }
  if (!saved) wtSave();
  wtShow();
  wtTime();
}
// 終わった回を見る（先生・保護者・生徒）
async function wtView(id) {
  const w = weekly.find(x => wtId(x) === id);
  if (!w || w.phase !== "done") return;
  if (!(await wtLoad(wtSubjsOf(w)))) return;
  wtTrial = false; wt = structuredClone(w); wtShow();
}
// 月一模試の残り時間。始めた時刻から数えるので、閉じても止まらない。時間になったら提出する
const wtLeft = (w) => w.startedAt + w.minutes * 60000 - Date.now();
function wtTime() {
  clearInterval(wtTick); wtTick = null; $("weekly-timer").textContent = "";
  if (!wt?.minutes || wt.phase !== "main") return;
  const tick = () => {
    if (!wt?.minutes || wt.phase !== "main") return wtTime();
    const left = wtLeft(wt);
    if (left <= 0) { wtSubmit(); wtTime(); alert("時間になったので提出しました。"); return; }
    $("weekly-timer").textContent = `残り ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")}`;
    $("weekly-timer").classList.toggle("soon", left < 300000);
  };
  wtTick = setInterval(tick, 1000); tick();
}
// 途中で閉じたまま時間が過ぎた模試は、生徒がアプリを開いたときに、そこまでの答えで採点する
let wtGrading = false;
async function wtGradeOver() {
  const w = weekly.find(x => x.kind === "mock" && x.phase === "main" && wtLeft(x) <= 0);
  if (!w || role !== "student" || wt || wtGrading) return;
  const need = w.subj === "en" ? ["vocab", "en-grammar", "en-interp", "en-hard"] : [...new Set(w.items.map(it => it.key))];
  wtGrading = true;
  try {
    for (let i = 0; i < 20 && need.some(k => !loadedDocs.has(k)); i++) await new Promise(ok => setTimeout(ok, 500));
    if (need.some(k => !loadedDocs.has(k)) || !(await wtLoad([w.subj])) || wt || !weekly.includes(w)) return;
    wt = structuredClone(w); wtTrial = false; wtGrade();
    weekly = weekly.map(x => x === w ? wt : x); wt = null;
    renderWeekly(); renderTodayCard();
  } finally { wtGrading = false; }
}
function wtShow() { mathMarks = {}; mqCur = null; wtLast = null; $("weekly-view").hidden = false; document.body.classList.add("exam-open"); renderWeeklyView(); }
function wtClose() {
  if (wt?.phase === "main") wtSave();
  // 閉じたあと、届くのを待たずにカードへ反映する
  if (!wtTrial && wt && role === "student") weekly = [wt, ...weekly.filter(w => wtId(w) !== wtId(wt))].sort((a, b) => b.week.localeCompare(a.week));
  wt = null; wtTrial = false; mathMarks = {}; mqCur = null; wtTime();
  $("weekly-view").hidden = true; $("weekly-body").innerHTML = "";
  document.body.classList.remove("exam-open");
  renderWeekly(); renderTodayCard();
}
$("weekly-close").addEventListener("click", wtClose);
const wtShortQ = (it) => { const d = SHORT_BY[it.id]; return { ask: "次の文章を読んで、質問の答えとして最も適切なものを、1から4の中から一つ選びなさい。", passage: d, q: d.q, c: d.c, exp: d.exp, en: true }; };
function wtQuestionHTML(it, a) {
  if (!wtHas(it)) return `<div class="vq"><p class="vq-ask">この問題は、今は表示できません。</p></div>`;
  const choice = (val, label, i, cls) => `<button type="button" class="vq-choice ${cls}${a === val ? " sel" : ""}" data-wt-pick="${i}" aria-pressed="${a === val}"><span class="cnum">${i + 1}</span>${esc(label)}</button>`;
  if (it.k === "m") return withCourse(it.key, () => { const p = mathProb(it);
    return `<div class="vq mq">${mqHead(p, wtDiff(it))}${mqBodyHTML(p)}<p class="mq-label">解答欄</p>
      <div class="exam-t mq-form pick" id="mq-form">${mathFormHTML(p, mathMarks, mqCurOf(p))}</div><div class="mq-pad" id="mq-pad">${mathPadHTML(p)}</div></div>`; });
  const lv = `<div class="mq-head">${wtLvChip(wtDiff(it))}</div>`;
  if (it.k === "w") { const v = wtWord(it), ej = it.dir === "ej";
    return `<div class="vq">${lv}<p class="vq-ask">${ej ? "この単語の意味は？" : "この意味の単語は？"}</p>
      <div class="vq-sentence wt-word"><p class="${ej ? "en" : "ja"}">${esc(ej ? v.w : v.ja)}</p>${v.pos ? `<small>${esc(v.pos)}</small>` : ""}</div>
      <div class="vq-choices">${it.list.map((c, i) => choice(c.t, ej ? c.ja : c.t, i, ej ? "ja" : "en")).join("")}</div></div>`; }
  if (it.k === "v") { const v = VOCAB_BY_ID[it.id], blank = it.fmt === "blank";
    return `<div class="vq">${lv}<p class="vq-ask">${blank ? "次の英文の（　　）に入れるのに最も適切なもの" : "次の英文の下線部の語に最も意味が近いもの"}を、1から4の中から一つ選びなさい。</p>
      <div class="vq-sentence"><p class="vq-stem">${markForm(v[3], formOf(it.id), b => blank ? `<span class="vq-blank">(　　　　)</span>` : `<u class="vq-ul">${b}</u>`)}</p></div>
      <div class="vq-choices">${it.list.map((c, i) => choice(c.t, c.t, i, "en")).join("")}</div></div>`; }
  if (it.k === "r") { const d = EN_BY_ID[it.key][it.id];
    return `<div class="vq">${lv}<p class="vq-ask">次の意味を表す${it.key === "en-idiom" ? "熟語" : "語"}として最も適切なものを、1から4の中から一つ選びなさい。</p>
      <div class="vq-sentence"><p class="wt-mean">${esc(wtMeanOf(d))}</p>${d.ja ? `<p class="vq-exj">例：${esc(d.ja)}</p>` : ""}</div>
      <div class="vq-choices">${it.list.map((t, i) => choice(t, t, i, "en")).join("")}</div></div>`; }
  const q = it.k === "p" ? wtShortQ(it) : wtSrQ(it);
  return `<div class="vq">${lv}<p class="vq-ask">${q.ask}</p>${q.passage ? `${wtPassageHTML(q.passage)}<div class="vq-sentence"><p class="vq-stem sr-q">${esc(q.q)}</p></div>` : `<div class="vq-sentence">${q.stem}</div>`}
      <div class="vq-choices">${it.order.map((ci, i) => choice(ci, q.c[ci], i, q.en ? "en" : "ja")).join("")}</div></div>`;
}
const wtPassageHTML = (d) => `<div class="wt-passage"><b>${esc(d.title)}</b><p>${esc(d.p).replace(/\n/g, "<br>")}</p></div>`;
// 番号のまとまり。英語は枠ごと、数学は10問ずつ（「1–10」）
const wtBlocks = () => { const out = [];
  wt.items.forEach((it, i) => { const b = out.at(-1), same = b && (wt.subj === "en" ? wt.items[b.s].sec === it.sec : b.x.length < WT_BLOCK); if (same) b.x.push(i); else out.push({ s: i, x: [i] }); });
  out.forEach(b => { b.name = wt.subj === "en" ? wtSecName(wt.items[b.s].sec) : `${b.s + 1}–${b.s + b.x.length}`; }); return out; };
const wtBlockOf = (bs) => bs.find(b => b.x.includes(wt.idx));
const wtNumHTML = (i) => { const f = wtAnswered(i), on = i === wt.idx; return `<button type="button" class="wt-num${f ? " fill" : ""}${on ? " on" : ""}" data-wt-go="${i}" aria-label="問${i + 1}${f ? " 解答ずみ" : ""}"${on ? ` aria-current="true"` : ""}>${i + 1}</button>`; };
const wtSecsHTML = (bs, b) => bs.length < 2 ? "" : `<div class="wt-secs" style="grid-template-columns:repeat(${bs.length},minmax(0,1fr))" role="group" aria-label="問題のまとまり">${bs.map(x => { const f = x.x.filter(wtAnswered).length;
  return `<button type="button" class="wt-sec${x === b ? " on" : ""}" data-wt-go="${x.x.find(i => !wtAnswered(i)) ?? x.s}"${x === b ? ` aria-current="true"` : ""}><span>${x.name}</span><small>${f}/${x.x.length}</small></button>`; }).join("")}</div>`;
function renderWeeklyView() {
  if (!wt) return;
  const body = $("weekly-body"), n = wt.items.length, mock = wt.kind === "mock", name = `${mock ? "月一模試" : "毎週テスト"}${wt.subj ? " " + WT_NAME[wt.subj] : ""}`;
  $("weekly-title").textContent = wtTrial ? `【お試し】${name}（記録されません）` : `${name} ${mock ? wtMonthName(wt.week) : fmtMD(wt.week)}`;
  if (wt.phase === "done") { $("weekly-progress").textContent = "結果"; body.innerHTML = wtResultHTML(wt); body.scrollTop = 0; return; }
  const bs = wtBlocks();
  if (wt.idx >= n) {
    const rest = wt.items.map((_, i) => i).filter(i => !wtAnswered(i));
    $("weekly-progress").textContent = "見直し";
    body.innerHTML = `<div class="pr-done"><p class="pr-done-title">${rest.length ? `まだ答えていない問題が${rest.length}問あります` : "全部答えました"}</p>
      <p class="mock-note">番号を押すと、その問題に戻れます。提出すると答えは直せません。</p>
      ${bs.map(b => `<p class="wt-bh">${b.name}</p><div class="wt-nums">${b.x.map(wtNumHTML).join("")}</div>`).join("")}
      <div class="pr-done-actions"><button type="button" class="primary big-action" data-wt-submit>提出して答え合わせ</button></div></div>`;
    body.scrollTop = 0; return;
  }
  const it = wt.items[wt.idx], b = wtBlockOf(bs);
  mathMarks = it.k === "m" ? { ...(wt.ans[wt.idx] ?? {}) } : {};
  if (wtLast !== wt.idx) { mqCur = null; wtLast = wt.idx; }
  $("weekly-progress").textContent = `${it.k === "m" ? wtSecName(it.sec) : ""}　${wt.idx + 1} / ${n}問`.trim();
  body.innerHTML = `${wtSecsHTML(bs, b)}<div class="wt-nums" role="group" aria-label="問題の番号">${b.x.map(wtNumHTML).join("")}</div>${wtQuestionHTML(it, wt.ans[wt.idx])}
    <div class="pr-nav wt-nav"><button type="button" class="outline" data-wt-go="${wt.idx - 1}" ${wt.idx ? "" : "disabled"}>前へ</button><button type="button" class="outline" data-wt-go="${n}">見直し</button><button type="button" class="primary big-action" data-wt-go="${wt.idx + 1}">${wt.idx === n - 1 ? "見直しへ" : "次へ"}</button></div>`;
  body.scrollTop = 0;
}
// 答えたら、番号とまとまりの数だけ描き直す（問題はそのまま）
function wtMarkDone() {
  const b = $("weekly-body"), bs = wtBlocks(), x = wtBlockOf(bs);
  b.querySelector(".wt-num.on")?.classList.toggle("fill", wtAnswered(wt.idx));
  const s = b.querySelector(".wt-sec.on small"); if (s) s.textContent = `${x.x.filter(wtAnswered).length}/${x.x.length}`;
}
function wtMathRefresh(it) {
  wt.ans[wt.idx] = { ...mathMarks };
  if (!Object.values(mathMarks).some(Boolean)) delete wt.ans[wt.idx];
  const b = $("weekly-body");
  withCourse(it.key, () => { const p = mathProb(it); b.querySelector("#mq-form").innerHTML = mathFormHTML(p, mathMarks, mqCurOf(p)); b.querySelector("#mq-pad").innerHTML = mathPadHTML(p); });
  wtMarkDone();
}
$("weekly-body").addEventListener("click", (e) => {
  const sp = e.target.closest("[data-speak]");
  if (sp) return speak(sp.dataset.speak);
  if (e.target.closest("[data-wt-close]")) return wtClose();
  if (e.target.closest("[data-wt-again]")) return wtStart(`${wt.kind === "mock" ? "mock-" : ""}${wt.subj}`, true);
  if (!wt || wt.phase === "done" || (role !== "student" && !wtTrial)) return;
  const go = e.target.closest("[data-wt-go]");
  if (go && !go.disabled) { wt.idx = Math.max(0, Math.min(wt.items.length, Number(go.dataset.wtGo))); renderWeeklyView(); wtSave(); return; }
  if (e.target.closest("[data-wt-submit]")) return wtSubmit();
  const it = wt.items[wt.idx]; if (!it) return;
  const pick = e.target.closest("[data-wt-pick]");
  if (pick) {
    const i = Number(pick.dataset.wtPick);
    wt.ans[wt.idx] = it.k === "v" || it.k === "w" ? it.list[i].t : it.k === "r" ? it.list[i] : it.order[i];
    $("weekly-body").querySelectorAll("[data-wt-pick]").forEach(b => { b.classList.toggle("sel", b === pick); b.setAttribute("aria-pressed", b === pick); });
    wtMarkDone(); return;   // 保存は「次へ」などで動いたとき（通信の回数をへらす）
  }
  if (it.k !== "m") return;
  const slot = e.target.closest("[data-mq-slot], .mqb"), key = e.target.closest("[data-mq-key]");
  if (!slot && (!key || key.disabled)) return;
  const p = withCourse(it.key, () => mathProb(it));
  if (slot) { mqCur = slot.dataset.mqSlot ?? p.labels[Number([...slot.classList].find(c => /^mqb-\d+$/.test(c))?.slice(4))] ?? mqCur; return wtMathRefresh(it); }
  const l = mqCurOf(p), o = key.dataset.mqKey;
  mathMarks[l] = o === "" || mathMarks[l] === o ? "" : o;
  if (mathMarks[l]) { const i = p.labels.indexOf(l); mqCur = [...p.labels.slice(i + 1), ...p.labels.slice(0, i)].find(x => !mathMarks[x]) ?? l; } else mqCur = l;
  wtMathRefresh(it);
});
// パソコン：数字キー・「-」・Backspace（数学）、1〜4（英語）
document.addEventListener("keydown", (ev) => {
  if ($("weekly-view").hidden || !wt || wt.phase === "done" || ev.metaKey || ev.ctrlKey || ev.altKey) return;
  const k = ev.key === "-" ? "−" : ev.key === "Backspace" ? "" : /^[0-9]$/.test(ev.key) ? ev.key : null;
  if (k === null) return;
  const b = wt.items[wt.idx]?.k === "m" ? [...$("weekly-body").querySelectorAll("[data-mq-key]")].find(x => x.dataset.mqKey === k) : $("weekly-body").querySelector(`[data-wt-pick="${Number(k) - 1}"]`);
  if (b && !b.disabled) { ev.preventDefault(); b.click(); }
});
function wtSubmit() {
  // 別の端末で先に提出していたら、そちらを正とする
  const other = !wtTrial && weekly.find(w => wtId(w) === wtId(wt) && w.phase === "done");
  if (other) { wt = structuredClone(other); return renderWeeklyView(); }
  wtGrade();
  renderWeeklyView();
}
function wtGrade() {
  wt.res = Object.fromEntries(wt.items.map((it, i) => [i, wtOk(it, wt.ans[i])]));
  const sum = (s) => { const x = wt.items.map((it, i) => [it, i]).filter(([it]) => wtSubj(it) === s); return { ok: x.filter(([, i]) => wt.res[i]).length, n: x.length }; };
  wt.score = { en: sum("en"), math: sum("math") };
  wt.point = Object.fromEntries(["en", "math"].map(s => [s, wtPoint(wt, s)]).filter(([, x]) => x));
  wt.phase = "done"; wt.finishedAt = Date.now();
  if (role === "student" && !wtTrial) { wtRecord(); wtSave(); }
}
// 毎日の学習の記録に入れる：まちがいは翌日にまた出す。正解は、復習の日が来ていたものだけ間をあける
function wtRecord() {
  const t = localToday(), srKeys = new Set(), mKeys = new Set(); let v = false;
  const mark = (w, ok) => {
    w[ok ? "ok" : "ng"] = (w[ok ? "ok" : "ng"] ?? 0) + 1;
    // 同じ型を1回のテストで2度出したとき、まちがいのあとの正解で「直った」ことにしない
    if (!ok) { w.box = 0; w.due = addDays(t, 1); }
    else if (!w.due || w.due <= t) { w.box = Math.min((w.box ?? 0) + 1, BOX_DAYS.length - 1); w.due = addDays(t, BOX_DAYS[w.box]); }
    w.last = t; return w;
  };
  const blank = () => ({ box: 0, ok: 0, ng: 0 });
  wt.items.forEach((it, i) => {
    if (!wtHas(it) || it.k === "p" || it.k === "l") return;   // 長文は、テストの結果そのものを記録として使う
    const ok = wt.res[i];
    if (it.k === "m") { withCourse(it.key, () => { math.items[it.id] = { ...mark(math.items[it.id] ?? blank(), ok), sig: mathProb(it).sig }; }); mKeys.add(it.key); return; }
    if (it.key === "vocab") {
      const w = mark(vocab.words[it.id] ?? blank(), ok);
      if (it.k === "v") {
        const r = wtRight(it), pos = it.list.findIndex(c => c.t === r);
        w.lastFmt = it.fmt;
        if (it.fmt === "blank") w.bpos = pos; else w.prev = { ch: it.list.filter(c => c.t !== r).map(c => c.t), pos };
      }
      vocab.words[it.id] = w; v = true; return;
    }
    const st = srState(it.key), w = mark(st.items[it.id] ?? blank(), ok);
    if (it.k === "s") w.at = { ...(w.at ?? {}), [it.id]: it.order.indexOf(0) };
    st.items[it.id] = w; srKeys.add(it.key);
  });
  if (v) saveVocab();
  srKeys.forEach(srSave);
  mKeys.forEach(k => withCourse(k, saveMath));
  renderVocabCard(); renderMathCard(); renderSeriesCards();
}

/* 結果 */
const WT_WHY = { miss: "前にまちがえた問題のアレンジ", weak: "苦手な単元", rev: "復習", new: "新しい問題" };
const wtArea = (it) => !wtHas(it) ? "その他" : it.k === "m" ? `${wtSecName(it.sec) || MC[it.key].short} ${MC[it.key].FIELDS[wtType(it.key, it.id).f]}` : it.k === "p" ? `長文 ${SHORT_BY[it.id].genre}` : it.k === "l" ? `長文 ${EN_BY_ID[it.key][it.id].genre}` : it.key === "en-grammar" || it.key === "en-interp" ? `${SERIES_BY[it.key].short} ${EN_BY_ID[it.key][it.id].tag}` : SERIES_BY[it.key].short;
const wtLabel = (it) => { if (!wtHas(it)) return "この問題は、今は表示できません";
  if (it.k === "m") return wtType(it.key, it.id).title;
  if (it.k === "p") return SHORT_BY[it.id].title;
  if (it.k === "l") return `${EN_BY_ID[it.key][it.id].title} 問${it.qi + 1}`;
  if (it.key === "vocab") return `${VOCAB_BY_ID[it.id][0]} ＝ ${VOCAB_BY_ID[it.id][2]}`;
  const d = EN_BY_ID[it.key][it.id];
  return it.key === "en-idiom" || it.key === "en-hard" ? `${d.tag} ＝ ${wtMeanOf(d)}` : it.key === "en-interp" ? d.c[0] : d.q.replace(/\(\s*\)/, d.c[0]); };
// 枠・科目ごとの正解数（前の形の記録には枠がないので空になる）
function wtSecs(w) {
  const by = {};
  w.items.forEach((it, i) => { if (!it.sec) return; const b = (by[it.sec] ??= { ok: 0, n: 0 }); b.n++; if (w.res?.[i]) b.ok++; });
  return by;
}
/* スコア：難易度（1〜10。出た問題の平均）× 正答率 × 250/3。同じ6割でも、難易度3なら150、難易度10なら500になる */
// 提出したときに残した値を使う（あとで問題データを直しても変わらない）。残っていない回は問題から計算し、できなければ null
function wtPoint(w, s) {
  if (w.point?.[s]) return w.point[s];
  const x = w.score?.[s], its = w.items.filter(it => wtSubj(it) === s);
  if (!x?.n || !its.every(it => it.d || wtHas(it))) return null;
  const lv = Math.round(wtMean(its.map(wtDiff)) * 10) / 10;
  return { lv, pt: Math.round(lv * x.ok / x.n * 250 / 3) };
}
const wtPct = (x) => Math.round(x.ok / x.n * 100);
const wtBarLi = (name, b) => `<li class="${b.ok / b.n < .6 ? "low" : ""}"><span class="mw-f">${esc(name)}</span><span class="mw-bar"><i style="width:${wtPct(b)}%"></i></span><b>${b.ok}/${b.n}</b></li>`;
// 次の回の難易度がどう変わるか
function wtNextHTML(w) {
  if (!w.aim || wtTrial) return "";
  const x = Object.keys(w.aim).map(s => [s, wtClamp(w.aim[s] + wtStep(w, s), w.rng?.[s]) - w.aim[s]]), names = (f) => x.filter(([, d]) => f(d)).map(([s]) => wtSecName(s)).join("、");
  const up = names(d => d > 0), down = names(d => d < 0);
  return `<div class="wt-next"><b>次の回の難しさ</b>${up ? `<span>上げる：${up}</span>` : ""}${down ? `<span>下げる：${down}</span>` : ""}${up || down ? "" : "<span>今回と同じ</span>"}</div>`;
}
function wtResultHTML(w) {
  const { en, math: ma } = w.score, tot = en.ok + ma.ok, all = en.n + ma.n, secs = Object.entries(wtSecs(w));
  const prev = !wtTrial && w.subj && weekly.filter(x => x.phase === "done" && x.subj === w.subj && wtKindOf(x) === wtKindOf(w) && x.week < w.week).sort((a, b) => b.week.localeCompare(a.week))[0];
  const by = {};
  w.items.forEach((it, i) => { const b = (by[wtArea(it)] ??= { ok: 0, n: 0 }); b.n++; if (w.res[i]) b.ok++; });
  const areas = Object.entries(by).filter(([, b]) => b.ok < b.n).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n || b[1].n - a[1].n).slice(0, 8);
  const xs = w.items.map((it, i) => [it, i]), miss = xs.filter(([it]) => it.why === "miss"), fixed = miss.filter(([, i]) => w.res[i]).length;
  const row = ([it, i]) => `<details class="wt-q ${w.res[i] ? "ok" : "ng"}" data-wt-q="${i}"><summary>${w.res[i] ? ICON_CIRCLE : ICON_CROSS}<span class="wt-q-no">${i + 1}</span><span class="wt-q-t">${esc(wtLabel(it))}<small>${esc(wtArea(it))}・難易度${wtDiff(it)}・${WT_WHY[it.why] ?? ""}${w.ans[i] == null ? "・未回答" : ""}</small></span></summary><div class="wt-q-b"></div></details>`;
  const ng = xs.filter(([, i]) => !w.res[i]), good = xs.filter(([, i]) => w.res[i]);
  return `<div class="wt-res">
    ${["en", "math"].filter(s => w.score[s].n).map(s => { const x = w.score[s], q = wtPoint(w, s), pq = prev ? wtPoint(prev, s) : null, d = q && pq ? q.pt - pq.pt : null;
      return `<div class="wt-score"><p><small>${w.subj ? "" : WT_NAME[s]}スコア</small>${q ? q.pt : "—"}</p>
      <div>${q ? wtLvChip(q.lv) : ""}<span>正解 <b>${x.ok}</b> / ${x.n}（${wtPct(x)}%）</span>${d == null ? "" : `<span>前回 ${pq.pt} から <b>${d > 0 ? `＋${d}` : d < 0 ? `−${-d}` : "±0"}</b></span>`}</div></div>`; }).join("")}
    ${w.minutes ? `<p class="mock-note">解答時間 ${Math.min(w.minutes, Math.max(1, Math.round((w.finishedAt - w.startedAt) / 60000)))}分（制限 ${w.minutes}分）</p>` : ""}
    <p class="mock-note">スコア＝難易度×正答率</p>
    ${miss.length ? `<p class="wt-fixed">前にまちがえた${miss.length}問のうち、<b>${fixed}問</b>が解けるようになりました。</p>` : ""}
    ${secs.length ? `<p class="wk-sub">${w.subj === "math" ? "科目" : "ジャンル"}ごとの正解</p><ul class="mw-list wt-areas">${secs.map(([s, b]) => wtBarLi(wtSecName(s), b)).join("")}</ul>` : ""}
    ${wtNextHTML(w)}
    ${areas.length ? `<p class="wk-sub">まちがいのあった単元（正解の割合が低い順）</p><ul class="mw-list wt-areas">${areas.map(([a, b]) => wtBarLi(a, b)).join("")}</ul>` : ""}
    ${ng.length ? `<p class="wk-sub">まちがえた問題（${ng.length}問）<small>押すと解説が開きます</small></p>${ng.map(row).join("")}` : ""}
    ${good.length ? `<details class="wt-good"><summary>正解した問題（${good.length}問）</summary>${good.map(row).join("")}</details>` : ""}
    <div class="pr-done-actions">${wtTrial ? `<button type="button" class="primary" data-wt-again>もう一度（問題を選び直す）</button>` : ""}<button type="button" class="outline" data-wt-close>閉じる</button></div></div>`;
}
// 解説は開いたときに作る（毎日の学習と同じ解説の画面を使う）
function wtExplainHTML(it, a, ok) {
  if (!wtHas(it)) return "";
  if (it.k === "m") return withCourse(it.key, () => { const p = mathProb(it); return mathAnswerHTML(p, { marks: a ?? {}, ok, ...(a == null ? { pass: true } : {}) }, true); });
  if (it.k === "v") return vocabAnswerHTML(VOCAB_BY_ID[it.id], { ok, pick: a ?? "未回答", fmt: it.fmt }, it.list);
  const at = (list, t) => list.findIndex(c => c.t === t), label = a == null ? "未回答" : undefined;
  if (it.k === "w") {
    const v = wtWord(it), d = it.key === "vocab" ? VOCAB_BY_ID[it.id] : null, q = d ? null : srQ(it.key, it.id);
    return `<div class="vq ex">${exMark(ok, label)}
      ${exWord(v.w, v.pos ? `${v.ja}（${v.pos}）` : v.ja, "", speakBtn(v.w, "発音"))}
      ${d ? exSec("例文", exLine(markForm(d[3], formOf(it.id), (b) => `<mark>${b}</mark>`), d[4]), speakBtn(d[3], "聞く")) : exSec("例文", exLine(q.full, q.ja))}
      ${exChoices(it.list, at(it.list, v.w), at(it.list, a))}
      ${d ? "" : exSec("解説", exText(q.exp))}</div>`;
  }
  if (it.k === "p") return srAnswerHTML("en-short", it.id, wtShortQ(it), { ok, pick: a ?? -1 }, it.order);
  const q = wtSrQ(it);
  if (it.k === "r") {
    const list = it.list.map(t => { const d = EN_DATA[it.key].find(x => x.tag === t); return { t, ja: d ? wtMeanOf(d) : "" }; }), r = wtRight(it);
    return `<div class="vq ex">${exMark(ok, label)}${exWord(r, list[at(list, r)]?.ja ?? "")}${exSec("例文", exLine(q.full, q.ja))}${exChoices(list, at(list, r), at(list, a))}${exSec("解説", exText(q.exp))}</div>`;
  }
  return srAnswerHTML(it.key, it.k === "l" ? `${it.id}:${it.qi}` : it.id, q, { ok, pick: a ?? -1 }, it.order);
}
$("weekly-body").addEventListener("toggle", (e) => {
  const d = e.target.closest?.("[data-wt-q]"); if (!d?.open || !wt) return;
  const b = d.querySelector(".wt-q-b"), i = Number(d.dataset.wtQ);
  if (!b.innerHTML) b.innerHTML = wtExplainHTML(wt.items[i], wt.ans[i] ?? null, wt.res[i]);
}, true);

/* カード：やることタブ（受ける・先生は数学の範囲を選ぶ）と、成績タブ（推移とこれまでの結果） */
const wtScoreOf = (w, s) => { const x = w?.phase === "done" ? w.score[s] : null; return x?.n ? x : null; };
// 先生が数学の単元を選ぶところ（毎週テスト・月一模試で共通）
function wtRangeHTML(kind) {
  const on = new Set(wtUnits(kind).map(u => u.id)), mock = kind === "mock", own = !mock || Array.isArray(curStudent()?.mockUnits), started = wtFind(mock ? wtMockWeek() : wtWeek(), "math", kind);
  return `<details class="wt-range" data-wt-range="${kind}"${wtRangeOpen[kind] ? " open" : ""}><summary><b>数学の出題範囲</b><span>${on.size ? `${on.size}単元${own ? "" : "（毎週テストと同じ）"}` : "なし"}</span></summary>
    ${WT_SUB.map(([sub, name]) => { const us = WT_UNITS.filter(u => u.sub === sub), all = us.every(u => on.has(u.id));
      return `<div class="wt-sub"><div class="wt-sub-h"><b>${name}</b><button type="button" class="small outline" data-wt-suball="${kind}|${sub}">${all ? "すべて外す" : "すべて選ぶ"}</button></div>
        <div class="wt-units">${us.map(u => { const x = on.has(u.id); return `<button type="button" class="su-chip${x ? " on" : ""}" data-wt-unit="${kind}|${u.id}" aria-pressed="${x}">${x ? ICON_CHECK : ""}${wtUnitName(u)}</button>`; }).join("")}</div></div>`; }).join("")}
    ${mock && own ? `<button type="button" class="small outline" data-wt-same>毎週テストと同じ範囲に戻す</button>` : ""}
    <p class="mock-note">${on.size ? `選んだ単元から同じくらいずつ、合わせて${mock ? MOCK_SET.math.n : WT_N}問出ます。` : "1つも選んでいないので、数学は出ません。"}${started ? `${mock ? "今回" : "今週"}の数学はもう始まっているので、変更は次の回からです。` : ""}</p></details>`;
}
const wtStateText = (w, s) => { const sc = wtScoreOf(w, s); return sc ? `${wtPoint(w, s) ? `スコア ${wtPoint(w, s).pt}・` : ""}${sc.ok}/${sc.n} 正解` : ""; };
function renderWeekly() {
  // 毎週テストは、生徒と保護者には宿題と同じ並びで出すので、カードは先生だけ（お試し・数学の範囲）
  const card = $("weekly-card");
  card.hidden = !currentSid || role !== "tutor";
  if (!card.hidden) {
    const week = wtWeek();
    card.innerHTML = `<div class="wt-head"><p class="vc-kicker">毎週テスト</p><span>${wtBegun() ? `しめきり ${fmtMD(wtDue(week))}（日）` : `${fmtMD(WT_START)}（土）から始まります`}</span></div>
      ${wtSubjs().map(s => { const cur = wtFind(week, s), done = wtStateText(cur, s);
        return `<div class="wt-line"><b>${WT_NAME[s]}<small>${WT_N}問</small></b><span>${done || (cur ? `${Object.keys(cur.ans ?? {}).length}問まで解答` : wtBegun() ? "まだ始めていません" : "")}</span>${done ? `<button type="button" class="small outline" data-wt-view="${wtId(cur)}">結果</button>` : ""}<button type="button" class="small outline" data-wt-trial="${s}">お試し</button></div>`; }).join("")}
      ${wtRangeHTML("week")}`;
  }
  renderMonthly();
  renderWeeklyHist();
}
// 月一模試のカード（模試タブ）。期間の前は、次の期間と範囲を知らせる
function renderMonthly() {
  const card = $("monthly-card"), subjs = currentSid ? wtSubjs("mock") : [], tutor = role === "tutor";
  card.hidden = !currentSid || (!tutor && !subjs.length);
  if (card.hidden) { card.innerHTML = ""; return; }
  const week = wtMockWeek(), open = week === wtWeek(), range = wtRangeText("mock");
  card.innerHTML = `<div class="wt-head"><p class="vc-kicker">月一模試 ${wtMonthName(week)}</p><span>${wtMockSpan(week)}</span></div>
    ${subjs.map(s => { const cur = wtFind(week, s, "mock"), done = wtStateText(cur, s), over = cur && !done && wtLeft(cur) <= 0;
      return `<div class="wt-line"><b>${WT_NAME[s]}<small>${MOCK_SET[s].n}問・${MOCK_SET[s].min}分</small></b><span>${done || (over ? "時間切れ（採点待ち）" : cur ? "受験中" : !open ? "期間前" : tutor ? "まだ受けていません" : "")}</span>${done ? `<button type="button" class="small outline" data-wt-view="${wtId(cur)}">結果</button>` : role === "student" && open ? `<button type="button" class="small primary" data-wt-start="mock-${s}">${cur ? "続きから" : "はじめる"}</button>` : ""}${tutor ? `<button type="button" class="small outline" data-wt-trial="mock-${s}">お試し</button>` : ""}</div>`; }).join("")}
    ${tutor ? wtRangeHTML("mock") : `${range ? `<p class="mock-note"><b>数学の範囲</b>　${esc(range)}</p>` : ""}<p class="mock-note">期間中に、英語と数学を1回ずつ受けます。始めると時間は止まりません。</p>`}`;
}
// 推移：回ごとの正解率（英語・数学）→ ジャンル・科目ごとの推移 → 回ごとの結果
function renderWeeklyHist() {
  const hist = $("weekly-hist"), fin = weekly.filter(w => w.phase === "done"), kinds = ["week", "mock"].filter(k => fin.some(w => wtKindOf(w) === k));
  hist.hidden = !currentSid || !fin.length;
  if (hist.hidden) return;
  if (!kinds.includes(wtKind)) wtKind = kinds[0];
  const mock = wtKind === "mock", kn = mock ? "月一模試" : "毎週テスト", done = fin.filter(w => wtKindOf(w) === wtKind), nm = mock ? wtMonthName : fmtMD;
  // スコアを残していない回があれば、問題データを読んで計算してから描き直す（1回だけ）
  if (!wtTried && done.some(w => ["en", "math"].some(s => w.score[s].n && !wtPoint(w, s)))) { wtTried = true; Promise.all([loadHbEn(), loadShort(), loadHbMath()]).then(renderWeeklyHist); }
  const open = [...hist.querySelectorAll("details[open]")].map(d => d.dataset.wtFold);
  const weeks = [...new Set(done.map(w => w.week))].sort().slice(-12), at = (wk, s) => { const w = done.filter(x => x.week === wk && wtScoreOf(x, s)); return w.find(x => x.subj) ?? w[0]; };
  if (!weeks.includes(wtSel)) wtSel = weeks.at(-1);
  const subjs = ["en", "math"].filter(s => weeks.some(k => at(k, s))), col = { en: subjectColor("english").line, math: subjectColor("math").line };
  // 点の形も変える（英語＝丸、数学＝四角）
  const dot = (s, x, y, r) => s === "en" ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${col.en}" stroke="#fff" stroke-width="2"/>` : `<rect x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}" fill="${col.math}" stroke="#fff" stroke-width="2"/>`;
  const W = 340, H = 190, L = 32, R = 14, T = 10, B = 26, n = weeks.length;
  const X = (i) => n === 1 ? (L + W - R) / 2 : L + 10 + (W - R - L - 20) * i / (n - 1), vOf = (w, s) => wtMode === "pt" ? wtPoint(w, s)?.pt : wtPct(w.score[s]),
    top = wtMode === "pt" ? Math.max(200, Math.ceil(Math.max(0, ...weeks.flatMap(k => subjs.map(s => at(k, s) ? vOf(at(k, s), s) ?? 0 : 0))) / 100) * 100) : 100, Y = (p) => H - B - (H - B - T) * p / top, slot = n === 1 ? W - L - R : (W - R - L - 20) / (n - 1), step = Math.ceil(n / 6);
  const chart = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${kn}の${wtMode === "pt" ? "スコア" : "正解率"}の推移">
    ${[0, top / 2, top].map(p => `<line x1="${L}" y1="${Y(p)}" x2="${W - R}" y2="${Y(p)}" style="stroke:var(--line)"/><text x="${L - 5}" y="${Y(p) + 4}" font-size="12" text-anchor="end" style="fill:var(--muted)">${p}</text>`).join("")}
    <line x1="${X(weeks.indexOf(wtSel))}" y1="${T}" x2="${X(weeks.indexOf(wtSel))}" y2="${H - B}" style="stroke:var(--muted)"/>
    ${weeks.map((k, i) => (n - 1 - i) % step ? "" : `<text x="${X(i)}" y="${H - 7}" font-size="12" text-anchor="middle" style="fill:var(--muted)">${nm(k)}</text>`).join("")}
    ${subjs.map(s => { const ps = weeks.map((k, i) => [at(k, s), i]).filter(([w]) => w && vOf(w, s) != null).map(([w, i]) => [X(i), Y(vOf(w, s))]);
      return `<polyline fill="none" stroke="${col[s]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${ps.map(p => p.join(",")).join(" ")}"/>${ps.map(([x, y]) => dot(s, x, y, 4.5)).join("")}`; }).join("")}
    ${weeks.map((k, i) => `<rect class="wt-hit" x="${X(i) - slot / 2}" y="0" width="${slot}" height="${H}" fill="transparent" data-wt-wk="${k}"/>`).join("")}</svg>`;
  const key = (s) => `<svg viewBox="0 0 12 12" class="wt-key" aria-hidden="true">${dot(s, 6, 6, 4.5)}</svg>`;
  const val = (s) => { const w = at(wtSel, s), q = w && wtPoint(w, s); return `<span>${key(s)}${WT_NAME[s]} ${w ? (wtMode === "pt" ? `<b>${q ? q.pt : "—"}</b><small>${q ? `難易度${q.lv.toFixed(1)}・` : ""}${wtPct(w.score[s])}%</small>` : `<b>${wtPct(w.score[s])}%</b><small>${w.score[s].ok}/${w.score[s].n}</small>`) : "受けていません"}</span>`; };
  // ジャンル・科目ごと：小さな折れ線、いちばん新しい回の正解率、その前の回との差
  const part = (s) => { const rows = (s === "math" ? WT_SUB : mock ? WT_MSEC : WT_SEC).map(([id, name]) => {
      const v = weeks.map((k, i) => [i, at(k, s)]).map(([i, w]) => [i, w && wtSecs(w)[id]]).filter(([, b]) => b);
      if (!v.length) return "";
      const x = (i) => n === 1 ? 45 : 5 + 80 * i / (n - 1), y = (b) => 23 - 18 * b.ok / b.n, last = v.at(-1), pre = v.at(-2), d = pre ? wtPct(last[1]) - wtPct(pre[1]) : null;
      return `<li><span class="wt-p-n">${name}</span><svg viewBox="0 0 90 28" class="wt-spark" aria-hidden="true"><line x1="0" y1="23" x2="90" y2="23" style="stroke:var(--line)"/><polyline fill="none" stroke="${col[s]}" stroke-width="2" stroke-linejoin="round" points="${v.map(([i, b]) => `${x(i)},${y(b)}`).join(" ")}"/>${dot(s, x(last[0]), y(last[1]), 3.5)}</svg><b>${wtPct(last[1])}%</b><small>${d == null ? "" : d > 0 ? `＋${d}` : d < 0 ? `−${-d}` : "±0"}</small></li>`; }).join("");
    return rows ? `<p class="wk-sub">${WT_NAME[s]}の${s === "en" ? "ジャンル" : "科目"}ごとの正解率<small>（右は前の回との差）</small></p><ul class="wt-parts">${rows}</ul>` : ""; };
  const cell = (k, s) => { const w = at(k, s); return `<td>${w ? `<button type="button" class="small outline" data-wt-view="${esc(wtId(w))}" aria-label="${nm(k)} ${WT_NAME[s]}の結果を見る">${wtPoint(w, s)?.pt ?? "—"}<small>${w.score[s].ok}/${w.score[s].n}</small></button>` : "—"}</td>`; };
  hist.innerHTML = `<h3>${kinds.length > 1 ? "テストの推移" : `${kn}の推移`}</h3>
    ${kinds.length > 1 ? `<div class="wt-mode" role="group" aria-label="テストの種類">${[["week", "毎週テスト"], ["mock", "月一模試"]].map(([k, l]) => `<button type="button" class="hw-chip${wtKind === k ? " active" : ""}" data-wt-kind="${k}" aria-pressed="${wtKind === k}">${l}</button>`).join("")}</div>` : ""}
    <div class="wt-mode" role="group" aria-label="グラフに出すもの">${[["pt", "スコア"], ["pct", "正解率"]].map(([k, l]) => `<button type="button" class="hw-chip${wtMode === k ? " active" : ""}" data-wt-mode="${k}" aria-pressed="${wtMode === k}">${l}</button>`).join("")}</div>
    <p class="wt-sel"><b>${nm(wtSel)}</b>${subjs.map(val).join("")}</p>
    <div class="wt-chart">${chart}</div>
    ${n === 1 ? `<p class="mock-note">2回目からは、線でつながって推移が見えます。</p>` : ""}
    ${subjs.map(part).join("")}
    <details class="wt-good" data-wt-fold="all"${open.includes("all") ? " open" : ""}><summary>回ごとの結果と解説</summary>
      <table class="wt-table"><thead><tr><th>回</th>${subjs.map(s => `<th>${WT_NAME[s]}</th>`).join("")}</tr></thead><tbody>${[...new Set(done.map(w => w.week))].sort().reverse().map(k => `<tr><th>${nm(k)}</th>${subjs.map(s => cell(k, s)).join("")}</tr>`).join("")}</tbody></table></details>`;
}
["click", "pointerover"].forEach(ev => $("weekly-hist").addEventListener(ev, (e) => {
  const k = e.target.dataset?.wtWk; if (k && k !== wtSel) { wtSel = k; renderWeeklyHist(); }
}));
[$("weekly-card"), $("monthly-card"), $("weekly-hist")].forEach(el => el.addEventListener("click", async (e) => {
  const md = e.target.closest("[data-wt-mode]"); if (md) { wtMode = md.dataset.wtMode; return renderWeeklyHist(); }
  const kd = e.target.closest("[data-wt-kind]"); if (kd) { wtKind = kd.dataset.wtKind; return renderWeeklyHist(); }
  const go = e.target.closest("[data-wt-start]"); if (go) return wtStart(go.dataset.wtStart);
  const tr = e.target.closest("[data-wt-trial]"); if (tr) return wtStart(tr.dataset.wtTrial, true);
  const v = e.target.closest("[data-wt-view]"); if (v) return wtView(v.dataset.wtView);
  const b = e.target.closest("[data-wt-unit], [data-wt-suball], [data-wt-same]");
  if (!b || role !== "tutor" || !currentSid) return;
  let set = { mockUnits: null };   // null＝毎週テストと同じ
  if (!("wtSame" in b.dataset)) {
    const [kind, id] = (b.dataset.wtUnit ?? b.dataset.wtSuball).split("|"), on = new Set(wtUnits(kind).map(u => u.id));
    const ids = b.dataset.wtUnit ? [id] : WT_UNITS.filter(u => u.sub === id).map(u => u.id), add = !ids.every(x => on.has(x));
    ids.forEach(x => add ? on.add(x) : on.delete(x));
    set = { [kind === "mock" ? "mockUnits" : "weeklyUnits"]: WT_UNITS.map(u => u.id).filter(x => on.has(x)) };
  }
  b.disabled = true;
  try { await updateDoc(doc(db, "students", currentSid), set); }
  catch { alert("保存できませんでした。通信を確かめてください。"); b.disabled = false; }
}));
[$("weekly-card"), $("monthly-card")].forEach(el => el.addEventListener("toggle", (e) => { const k = e.target.dataset?.wtRange; if (k && e.target.isConnected) wtRangeOpen[k] = e.target.open; }, true));
// 解いている途中で画面を離れても、最後の答えが残るように
document.addEventListener("visibilitychange", () => { if (document.hidden && wt?.phase === "main") wtSave(); });
// 宿題と同じ行（英語・数学で1行ずつ。先生・保護者には受けたかどうかだけ）
function wtTodo() {
  const week = wtWeek(), due = wtDue(week), row = (kind, s) => {
    const mock = kind === "mock", cur = wtFind(week, s, kind), done = cur?.phase === "done", got = cur && !done ? Object.keys(cur.ans ?? {}).length : 0, size = mock ? `${MOCK_SET[s].n}問・${MOCK_SET[s].min}分` : `${WT_N}問`;
    return { done, due, mock, running: mock && cur && !done, group: s === "en" ? "english" : "math", mark: done ? "ok" : "", chip: subjectChip(s === "en" ? "english" : "math"), title: mock ? "月一模試" : "毎週テスト", sub: done ? wtStateText(cur, s) || "受けました" : `${hwRelDue({ dueDate: due })}・${size}${cur ? `中${got}問 解答ずみ` : ""}`,
      side: done ? `<button type="button" class="small outline" data-wt-view="${wtId(cur)}">結果</button>` : role === "student" ? `<button type="button" class="small primary" data-wt-start="${mock ? "mock-" : ""}${s}">${cur ? "続きから" : "はじめる"}</button>` : "" };
  };
  return [...(wtBegun() ? wtSubjs().map(s => row("week", s)) : []), ...(wtMockMonth(week) ? wtSubjs("mock").map(s => row("mock", s)) : [])];
}

/* ---------- 成績（外部の模試・テスト） ---------- */
const JUDGMENT_RANKS = ["A", "B", "C", "D", "E"];
// 採点済みの模試（このアプリの実力テスト）を、成績の行として加える（保存はしない・表示だけ）
// 今回の実力テスト（数学第1〜3部・英語）は、成績では「1回の模試」として数える
const MOCK_SERIES = { math1: "jitsu1", math2: "jitsu1", math3: "jitsu1", eng: "jitsu1" };
const MOCK_SERIES_NAME = { jitsu1: "ノビノート実力テスト" };
function mockTestRows() {
  const isoOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  return mocks.filter(m => m.status === "graded").map(m => {
    const def = mockDef(m.mockId);
    if (!def || def.base) return null;
    const st = mockStats(def, m.scores);
    const series = MOCK_SERIES[def.id] ?? def.id;
    return { id: "mock-" + m.id, mockRow: true, series, examName: MOCK_SERIES_NAME[series] ?? def.title, partName: def.title,
      date: isoOf(m.submittedAt ?? m.gradedAt ?? Date.now()),
      subject: def.subject === "english" ? "english" : "math", score: st.got, max: st.max || def.total };
  }).filter(Boolean);
}
// グラフ用：同じ回の模試は教科ごとに合計して1点にする
function chartRows(rows) {
  const out = [], agg = {};
  rows.forEach(r => {
    if (!r.mockRow) { out.push(r); return; }
    const k = r.series + "|" + r.subject;
    if (!agg[k]) { agg[k] = { ...r, score: 0, max: 0 }; out.push(agg[k]); }
    agg[k].score += r.score; agg[k].max += r.max;
    if (r.date > agg[k].date) agg[k].date = r.date;
  });
  return out.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
}
function renderTests() {
  const byExam = {};
  const allTests = [...tests, ...mockTestRows()].sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  allTests.forEach(t => {
    const key = t.mockRow ? "mock:" + t.series : (t.examName || "模試");
    const ex = (byExam[key] ??= { date: t.date, name: t.examName || "模試", mock: !!t.mockRow, rows: [] });
    ex.rows.push(t);
    if (t.date > ex.date) ex.date = t.date;
  });
  const exams = Object.entries(byExam).sort((a, b) => b[1].date.localeCompare(a[1].date));
  const canEdit = role === "student";
  $("test-list").innerHTML = exams.length ? exams.map(([key, ex]) => {
    const name = ex.name;
    if (ex.mock) {
      const got = ex.rows.reduce((s, r) => s + r.score, 0), max = ex.rows.reduce((s, r) => s + r.max, 0);
      const parts = Object.entries(MOCK_SERIES).filter(([, v]) => v === ex.rows[0].series).length || ex.rows.length;
      const order = (r) => MOCKS_ALL.findIndex(m => m.title === r.partName);
      const rows = [...ex.rows].sort((a, b) => order(a) - order(b));
      return `<article class="item">
        <div class="meta"><span class="date">${fmtDate(ex.date)}</span><span class="label">${esc(name)}</span></div>
        <p class="score">${got}<small> / ${max}（${pct(got, max)}%）合計</small></p>
        ${ex.rows.length < parts ? `<p class="hint left">採点済み ${ex.rows.length} / ${parts}</p>` : ""}
        <div class="test-rows">
          ${rows.map(r => `<div class="test-row">
            ${subjectChip(r.subject)}
            <span class="score">${r.partName.replace(/^.*実力テスト\s*/, "") ? `<small>${esc(r.partName.replace(/^.*実力テスト\s*/, ""))}</small> ` : ""}${r.score}<small> / ${r.max}（${pct(r.score, r.max)}%）</small></span>
            <button type="button" class="small outline" data-go-mock-result="${esc(r.id.slice(5))}">成績表</button>
          </div>`).join("")}
        </div>
      </article>`;
    }
    const totalScore = ex.rows.reduce((s, r) => s + Number(r.score), 0);
    const totalMax = ex.rows.reduce((s, r) => s + Number(r.max), 0);
    const slug = examSlug(ex.date, name);
    const meta = examMeta[slug] ?? {};
    const judgments = meta.judgments ?? [];
    return `
    <article class="item">
      <div class="meta"><span class="date">${fmtDate(ex.date)}</span><span class="label">${esc(name)}</span></div>
      <p class="score">${totalScore}<small> / ${totalMax}（${Math.round(totalScore / totalMax * 100)}%）合計</small></p>
      <p class="hint left rank-row">順位：<span data-rank-view>${esc(meta.rank || "未登録")}</span></p>
      <div class="test-rows">
        ${ex.rows.map(r => `<div class="test-row">
          ${subjectChip(r.subject)}
          <span class="score">${r.score}<small> / ${r.max}（${Math.round(r.score / r.max * 100)}%）</small>${r.deviation != null ? `<small> 偏差値${r.deviation}</small>` : ""}</span>
        </div>`).join("")}
      </div>
      <div class="judgment-block">
        <p class="label">志望校判定</p>
        ${judgments.length ? judgments.map(j => `<div class="judgment-row">
          <span class="badge">${esc(j.school)}</span><span class="judgment-rank">${esc(j.rank)}判定</span>
        </div>`).join("") : `<p class="hint left">まだ登録がありません。</p>`}
      </div>
      ${canEdit ? `<details class="more test-edit"><summary>編集する（順位・判定の追加・削除）</summary>
        <div class="te-body">
          <button type="button" class="small outline" data-rank-edit="${slug}">順位を${meta.rank ? "直す" : "入れる"}</button>
          <p class="label">志望校判定を追加</p>
          ${targetSchools.length ? `<div class="judgment-add">
            <select data-judgment-school="${slug}">${targetSchools.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("")}</select>
            <select data-judgment-rank="${slug}">${JUDGMENT_RANKS.map(r => `<option value="${r}">${r}判定</option>`).join("")}</select>
            <button type="button" class="small outline" data-judgment-add="${slug}">追加</button>
          </div>` : `<p class="hint left">設定タブで志望校を登録すると、判定を追加できます。</p>`}
          ${judgments.length ? `<p class="label">判定を消す</p>${judgments.map((j, i) => `<div class="te-row"><span>${esc(j.school)} ${esc(j.rank)}判定</span>
            <button type="button" class="te-del" data-judgment-del="${slug}" data-idx="${i}">削除</button></div>`).join("")}` : ""}
          <p class="label">教科の点を消す</p>
          ${ex.rows.map(r => `<div class="te-row"><span>${esc(subjectLabel(r.subject))} ${r.score} / ${r.max}</span>
            <button type="button" class="te-del" data-test-del="${esc(r.id)}">削除</button></div>`).join("")}
        </div></details>` : ""}
    </article>`;
  }).join("") : `<div class="empty">まだ成績がありません。</div>`;
  drawChart(chartRows(allTests));
}
$("test-list").addEventListener("click", async (e) => {
  const gm = e.target.closest("[data-go-mock-result]");
  if (gm) { openResult(gm.dataset.goMockResult); return; }
  const d = e.target.closest("[data-test-del]");
  const r = e.target.closest("[data-rank-edit]");
  const ja = e.target.closest("[data-judgment-add]");
  const jd = e.target.closest("[data-judgment-del]");
  if (d && confirm("削除しますか？")) await deleteDoc(doc(db, "students", currentSid, "tests", d.dataset.testDel));
  else if (r) {
    const cur = r.parentElement.querySelector("[data-rank-view]").textContent;
    const val = prompt("順位を入力してください（例：12/120）", cur === "未登録" ? "" : cur);
    if (val !== null) await setDoc(doc(db, "students", currentSid, "examMeta", r.dataset.rankEdit), { rank: val.trim() }, { merge: true });
  } else if (ja) {
    const slug = ja.dataset.judgmentAdd;
    const school = document.querySelector(`[data-judgment-school="${slug}"]`).value;
    const rank = document.querySelector(`[data-judgment-rank="${slug}"]`).value;
    if (!school) return alert("設定タブで志望校を登録してください。");
    const cur = (examMeta[slug]?.judgments) ?? [];
    await setDoc(doc(db, "students", currentSid, "examMeta", slug), { judgments: [...cur, { school, rank }] }, { merge: true });
  } else if (jd) {
    const slug = jd.dataset.judgmentDel, idx = Number(jd.dataset.idx);
    const cur = (examMeta[slug]?.judgments) ?? [];
    await setDoc(doc(db, "students", currentSid, "examMeta", slug), { judgments: cur.filter((_, i) => i !== idx) }, { merge: true });
  }
});
function drawChart(rows) {
  $("chart-legend").innerHTML = "";
  if (rows.length < 2) { $("chart").innerHTML = `<p class="hint">2件以上登録すると推移グラフが表示されます。</p>`; return; }
  // スマホの幅（約340px）で、文字が実寸で12px以上になる大きさで描く
  const W = 340, H = 220, P = 30, PT = 12;
  const bySubject = {};
  rows.forEach(r => (bySubject[r.subject] ??= []).push(r));
  // 横は日付：どの教科も同じ日なら同じ位置。下に日付（多いときは間引く）
  const dates = [...new Set(rows.map(r => r.date))].sort(), nd = dates.length;
  const xd = (d) => P + 8 + (W - P - 28) * (nd === 1 ? .5 : dates.indexOf(d) / (nd - 1));
  const step = Math.ceil(nd / 5);
  const ys = (p) => H - 24 - (H - 24 - PT) * (p / 100);
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="得点率の推移">`;
  [0, 50, 100].forEach(p => {
    svg += `<line x1="${P}" y1="${ys(p)}" x2="${W - 8}" y2="${ys(p)}" style="stroke:var(--line)"/>`
        +  `<text x="${P - 5}" y="${ys(p) + 4}" font-size="12" style="fill:var(--muted)" text-anchor="end">${p}</text>`;
  });
  dates.forEach((d, i) => {
    if (i % step && i !== nd - 1) return;
    const [, m, dd] = d.split("-").map(Number);
    svg += `<text x="${xd(d)}" y="${H - 6}" font-size="12" style="fill:var(--muted)" text-anchor="middle">${m}/${dd}</text>`;
  });
  Object.entries(bySubject).forEach(([subject, list]) => {
    const c = subjectColor(subject).line;
    const pts = list.map(r => [xd(r.date), ys(r.score / r.max * 100)]);
    svg += `<polyline fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" points="${pts.map(p => p.join(",")).join(" ")}"/>`;
    pts.forEach(([x, y]) => svg += `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="${c}" stroke-width="3"/>`);
  });
  $("chart").innerHTML = svg + `</svg>`;
  $("chart-legend").innerHTML = Object.keys(bySubject).map(sub =>
    `<span><i style="background:${subjectColor(sub).line}"></i>${esc(subjectLabel(sub))}</span>`).join("");
}
$("test-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const deviation = $("t-deviation").value.trim();
  await addDoc(collection(db, "students", currentSid, "tests"), {
    examName: $("t-exam").value.trim(), date: $("t-date").value, subject: $("t-subject").value,
    score: Number($("t-score").value), max: Number($("t-max").value),
    deviation: deviation ? Number(deviation) : null, createdAt: serverTimestamp()
  });
  $("t-score").value = ""; $("t-deviation").value = ""; $("t-subject").selectedIndex = 0;
});

/* ---------- 連絡（役割別の既読つき） ---------- */
let messages = [];
let replyTo = null;
function renderMessages(rows) {
  messages = rows;
  const byId = Object.fromEntries(rows.map(r => [r.id, r]));
  const byDate = {};
  rows.forEach(r => {
    const d = r.createdAt?.toDate ? r.createdAt.toDate() : new Date();
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    (byDate[iso] ??= []).push(r);
  });
  const dates = Object.keys(byDate).sort();
  $("msg-list").innerHTML = dates.length ? dates.map(iso => `
    <div class="feed-date-group">
      <h4 class="feed-date-heading">${fmtDateLong(iso)}</h4>
      ${byDate[iso].map(r => {
        const readBy = r.readBy ?? {};
        const readers = ["tutor", "student", "parent"]
          .filter(k => k !== r.authorRole && readBy[k])
          .map(k => ROLE_LABEL[k]);
        const readLine = readers.length ? `既読：${readers.join("・")}` : "未読";
        const time = r.createdAt?.toDate ? r.createdAt.toDate().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" }) : "";
        const quoted = r.replyTo && byId[r.replyTo];
        // チャットの形：自分の発言は右に青、相手の発言は左に白。操作は小さな文字のボタンにする
        const me = r.authorRole === role, photos = r.photos ?? (r.photo ? [r.photo] : []);
        return `
        <article class="msg ${me ? "me" : "them"}">
          <p class="msg-who">${me ? "" : `<b>${esc(ROLE_LABEL[r.authorRole] ?? r.authorRole)}</b>`}<span>${time}</span></p>
          <div class="msg-bubble">
            ${quoted ? `<div class="reply-quote"><span class="label">${esc(ROLE_LABEL[quoted.authorRole])}への返信</span><p>${esc(quoted.text ?? "")}</p></div>` : ""}
            ${r.text ? `<p class="msg-text">${esc(r.text)}</p>` : ""}
            ${photos.length ? `<div class="hw-photo-grid">${photos.map(src => `<img class="hw-photo" src="${esc(src)}" alt="添付写真">`).join("")}</div>` : ""}
          </div>
          <div class="msg-foot">
            ${me ? `<span class="msg-read ${readers.length ? "read" : "unread"}">${readLine}</span>` : ""}
            <button type="button" class="msg-act" data-msg-reply="${esc(r.id)}">返信</button>
            ${me ? `<button type="button" class="msg-act" data-msg-edit="${esc(r.id)}">編集</button>
            <button type="button" class="msg-act danger" data-msg-del="${esc(r.id)}">取り消し</button>` : ""}
          </div>
        </article>`;
      }).join("")}
    </div>`).join("") : `<div class="empty">まだメッセージはありません。</div>`;
  $("msg-list").lastElementChild?.scrollIntoView({ block: "nearest" });
  // 連絡タブを見ているときだけ既読にし、見ていないときはタブに未読の数を出す
  if (!$("tab-messages").hidden) markMessagesRead(rows);
  updateMsgBadge();
}
$("msg-list").addEventListener("click", async (e) => {
  const d = e.target.closest("[data-msg-del]");
  const r = e.target.closest("[data-msg-reply]");
  const ed = e.target.closest("[data-msg-edit]");
  if (d && confirm("このメッセージを削除しますか？")) {
    await deleteDoc(doc(db, "students", currentSid, "messages", d.dataset.msgDel));
  } else if (ed) {
    const target = messages.find(m => m.id === ed.dataset.msgEdit);
    if (!target) return;
    const val = prompt("メッセージを編集", target.text ?? "");
    if (val !== null && val.trim()) await updateDoc(doc(db, "students", currentSid, "messages", target.id), { text: val.trim(), editedAt: serverTimestamp() });
  } else if (r) {
    const target = messages.find(m => m.id === r.dataset.msgReply);
    if (!target) return;
    replyTo = target.id;
    $("m-reply-text").textContent = `${ROLE_LABEL[target.authorRole]}「${target.text}」への返信`;
    $("m-reply-preview").hidden = false;
    $("m-text").focus();
  }
});
$("m-reply-cancel").addEventListener("click", () => {
  replyTo = null;
  $("m-reply-preview").hidden = true;
});
document.querySelectorAll(".quick-reply-btn").forEach(btn => {
  btn.addEventListener("click", async () => {
    const data = { text: btn.dataset.quick, authorRole: role, createdAt: serverTimestamp(), readBy: { [role]: true } };
    if (replyTo) data.replyTo = replyTo;
    await addDoc(collection(db, "students", currentSid, "messages"), data);
    replyTo = null;
    $("m-reply-preview").hidden = true;
  });
});
function updateMsgBadge() {
  const n = messages.filter(m => m.authorRole !== role && !m.readBy?.[role]).length;
  const b = $("msg-badge");
  if (!b) return;
  b.hidden = !n || !$("tab-messages").hidden;
  b.textContent = n > 9 ? "9+" : String(n);
}
function markMessagesRead(rows) {
  if (!role) return;
  rows.filter(r => r.authorRole !== role && !(r.readBy ?? {})[role]).forEach(r => {
    r.readBy = { ...(r.readBy ?? {}), [role]: true };   // 画面の未読の数はすぐに消す
    updateDoc(doc(db, "students", currentSid, "messages", r.id), { [`readBy.${role}`]: true }).catch(() => {});
  });
  updateMsgBadge();
}
$("msg-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const files = [...$("m-photo").files];
  const photos = (await Promise.all(files.map(f => fileToDataUrl(f).catch(() => "")))).filter(Boolean);
  const data = {
    text: $("m-text").value.trim(), authorRole: role, createdAt: serverTimestamp(),
    readBy: { [role]: true }
  };
  if (photos.length) data.photos = photos;
  if (replyTo) data.replyTo = replyTo;
  await addDoc(collection(db, "students", currentSid, "messages"), data);
  e.target.reset();
  replyTo = null;
  $("m-reply-preview").hidden = true;
});

/* ---------- 設定：プロフィール ---------- */
// 名前・誕生日：生徒とチューターが編集可、保護者は閲覧のみ
// 志望校・得意/苦手科目：生徒のみ編集可、チューター・保護者は閲覧のみ
let targetSchools = [];
function renderTargetChips() {
  const editable = role === "student";
  $("p-target-chips").innerHTML = targetSchools.map((t, i) =>
    `<span class="tuition-chip">${esc(t)}${editable ? `<button type="button" data-remove-target="${i}">×</button>` : ""}</span>`
  ).join("");
}
$("p-target-add").addEventListener("click", () => {
  const v = $("p-target-input").value.trim();
  if (!v) return;
  if (targetSchools.length >= 10) return alert("志望校は最大10件までです。");
  targetSchools.push(v);
  renderTargetChips();
  $("p-target-input").value = "";
});
$("p-target-input").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("p-target-add").click(); } });
$("p-target-chips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-remove-target]");
  if (b) { targetSchools.splice(Number(b.dataset.removeTarget), 1); renderTargetChips(); }
});
async function loadProfile() {
  const sid = currentSid;
  const snap = await getDoc(doc(db, "students", sid));
  if (sid !== currentSid) return;   // 読んでいる間に別の生徒に切り替わった
  const d = snap.data() ?? {};
  // 先生・保護者には、だれのプロフィールかを見出しに出す
  $("profile-title").textContent = role === "student" || !d.name ? "プロフィール" : `${d.name}さんのプロフィール`;
  const nameEditable = role !== "parent";
  const targetSubjectsEditable = role === "student";

  $("p-name").value = d.name ?? "";
  $("p-name").disabled = !nameEditable;
  $("p-birthday").value = d.birthday ?? "";
  $("p-birthday").disabled = !targetSubjectsEditable;

  targetSchools = Array.isArray(d.targetSchools) ? d.targetSchools.slice(0, 10) : (d.targetSchool ? [d.targetSchool] : []);
  renderTargetChips();
  $("p-target-input").hidden = !targetSubjectsEditable;
  $("p-target-add").hidden = !targetSubjectsEditable;

  setMultiSelect("p-good", d.goodSubjects ?? []);
  setMultiSelect("p-weak", d.weakSubjects ?? []);
  setPickerDisabled("p-good", !targetSubjectsEditable);
  setPickerDisabled("p-weak", !targetSubjectsEditable);

  $("p-save-btn").hidden = !(nameEditable || targetSubjectsEditable);
  $("p-save-btn").classList.remove("dirty");
}
function setMultiSelect(id, values) {
  $(id).querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = values.includes(cb.value); });
}
function getMultiSelect(id) { return [...$(id).querySelectorAll('input[type="checkbox"]:checked')].map(cb => cb.value); }
function setPickerDisabled(id, disabled) {
  $(id).querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.disabled = disabled; });
}
$("profile-form").addEventListener("input", () => $("p-save-btn").classList.add("dirty"));
$("profile-form").addEventListener("change", () => $("p-save-btn").classList.add("dirty"));
$("p-target-chips").addEventListener("click", () => $("p-save-btn").classList.add("dirty"));
$("profile-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = {};
  if (role !== "parent") {
    data.name = $("p-name").value.trim();
  }
  if (role === "student") {
    data.birthday = $("p-birthday").value;
    data.targetSchools = targetSchools.slice(0, 10);
    data.goodSubjects = getMultiSelect("p-good");
    data.weakSubjects = getMultiSelect("p-weak");
  }
  await updateDoc(doc(db, "students", currentSid), data);
  $("p-save-btn").classList.remove("dirty");
  alert("保存しました。");
});

/* ---------- 設定：チューター管理 ---------- */
function codeTaken(code, exceptId) {
  return students.some(s => s.id !== exceptId && (s.studentPasscode === code || s.parentPasscode === code));
}
function renderStudentAdmin() {
  if (role !== "tutor") return;
  $("student-admin").innerHTML = students.length ? students.map(s => `
    <article class="item">
      <div class="meta"><span class="date">${esc(s.name)}</span></div>
      <div class="grid">
        <label>生徒用パスコード<input type="password" inputmode="numeric" autocomplete="off" value="${esc(s.studentPasscode ?? "")}" data-pass-student="${esc(s.id)}"></label>
        <label>保護者用パスコード<input type="password" inputmode="numeric" autocomplete="off" value="${esc(s.parentPasscode ?? "")}" data-pass-parent="${esc(s.id)}"></label>
      </div>
      <div class="actions">
        <button type="button" class="small outline" data-pass-show="${esc(s.id)}">パスコードを見る</button>
        <button class="small save-btn" data-save="${esc(s.id)}">保存</button>
        <button class="small outline danger" data-remove="${esc(s.id)}">この生徒を削除</button>
      </div>
    </article>`).join("") : `<div class="empty">生徒がまだ登録されていません。</div>`;
}
$("student-admin").addEventListener("input", (e) => {
  const btn = e.target.closest("article")?.querySelector("[data-save]");
  if (btn) btn.classList.add("dirty");
});
$("student-admin").addEventListener("click", async (e) => {
  // パスコードはふだん「●●●●」で隠し、押したときだけ見せる（画面共有や横からのぞかれても分からないように）
  const sh = e.target.closest("[data-pass-show]");
  if (sh) {
    const box = sh.closest("article"), hide = box.querySelector("input").type === "text";
    box.querySelectorAll("input[data-pass-student],input[data-pass-parent]").forEach(i => { i.type = hide ? "password" : "text"; });
    sh.textContent = hide ? "パスコードを見る" : "隠す";
    return;
  }
  const save = e.target.closest("[data-save]"), rm = e.target.closest("[data-remove]");
  if (save) {
    const id = save.dataset.save;
    const studentPasscode = document.querySelector(`[data-pass-student="${id}"]`).value.trim();
    const parentPasscode = document.querySelector(`[data-pass-parent="${id}"]`).value.trim();
    if (!studentPasscode || !parentPasscode) return alert("両方のパスコードを入力してください。");
    if (studentPasscode === parentPasscode) return alert("生徒用と保護者用は別のパスコードにしてください。");
    if (codeTaken(studentPasscode, id) || codeTaken(parentPasscode, id)) return alert("他の生徒と同じパスコードは使えません。");
    await updateDoc(doc(db, "students", id), { studentPasscode, parentPasscode });
    alert("保存しました。");
  } else if (rm) {
    const s = students.find(x => x.id === rm.dataset.remove);
    if (confirm(`${s?.name} を削除しますか？（記録は残りますが一覧から消えます）`)) {
      await deleteDoc(doc(db, "students", rm.dataset.remove));
      if (currentSid === rm.dataset.remove) { currentSid = null; refreshStudentUI(); }
    }
  }
});
$("add-student-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const studentPasscode = $("s-pass-student").value.trim();
  const parentPasscode = $("s-pass-parent").value.trim();
  if (studentPasscode === parentPasscode) return alert("生徒用と保護者用は別のパスコードにしてください。");
  if (codeTaken(studentPasscode) || codeTaken(parentPasscode)) return alert("他の生徒と同じパスコードは使えません。");
  await addDoc(collection(db, "students"), { name: $("s-name").value.trim(), studentPasscode, parentPasscode });
  e.target.reset();
});
$("tutor-pass-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const code = $("tp-new").value.trim();
  if (!code) return;
  await setDoc(doc(db, "config", "tutor"), { passcode: code });
  store.set(TUTOR_KEY, code);
  e.target.reset();
  alert("チューターのパスコードを変更しました。他の端末では再入力が必要です。");
});

/* ---------- 初期値 ---------- */
$("l-date").value = today();
$("t-date").value = today();
$("sc-date").value = today();

/* ---------- PWA / 通知 ---------- */
const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent);
if (isIOS && !standalone) $("install-hint").hidden = false;

// 通知用の Service Worker は、アプリ本体（sw.js）と別の場所に登録する。
// 同じ場所（./）だと2つが入れかわり続け、そのたびに「更新」と見なされてページが読み込み直され、
// ログインした直後に入口の画面へ戻されていた。
const PUSH_SCOPE = "./firebase-cloud-messaging-push-scope";
if ("serviceWorker" in navigator) {
  // clients.claim()は初回読み込み時にも発火しうるため、「既にこのタブがSWに制御されていた状態から
  // 切り替わった」場合（＝本当のバージョン更新）だけリロードする。
  // さらにsessionStorageで1タブにつき1回しかリロードしないように制限し、
  // 万一controllerchangeが繰り返し発火してもリロードが連鎖しないようにする。
  const hadController = !!navigator.serviceWorker.controller;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
    navigator.serviceWorker.register("./firebase-messaging-sw.js", { scope: PUSH_SCOPE }).catch(() => {});
  });
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController) return; // 初回制御開始（初訪問・初回インストール）ではリロードしない
    let alreadyReloaded = false;
    try { alreadyReloaded = sessionStorage.getItem("tnote.swReloaded") === "1"; } catch {}
    if (alreadyReloaded) return;
    try { sessionStorage.setItem("tnote.swReloaded", "1"); } catch {}
    // ログイン中なら、読み込み直したあと同じ入口から自動で入り直す（入口の画面に戻されないように）
    if (role) { try { sessionStorage.setItem(RESUME_KEY, role === "tutor" ? "tutor" : "family"); } catch {} }
    location.reload();
  });
}
const NOTIF_DISMISS_KEY = "tnote.notifDismissed";
function updateNotifBar() {
  const bar = $("notif-bar");
  const settingsBtn = $("settings-notif");
  if (settingsBtn) settingsBtn.hidden = !("Notification" in window) || Notification.permission === "granted";
  if (!("Notification" in window) || !role) { bar.hidden = true; return; }
  if (Notification.permission === "granted" || store.get(NOTIF_DISMISS_KEY) === "1") { bar.hidden = true; return; }
  if (isIOS && !standalone) {
    $("notif-text").textContent = "通知を使うには、共有ボタンから「ホーム画面に追加」してこのアプリを開いてください。";
    $("notif-enable").hidden = true;
  } else {
    $("notif-text").textContent = "宿題や連絡を通知で受け取る";
    $("notif-enable").hidden = false;
  }
  bar.hidden = false;
}
$("notif-dismiss")?.addEventListener("click", () => { store.set(NOTIF_DISMISS_KEY, "1"); $("notif-bar").hidden = true; });
$("settings-notif")?.addEventListener("click", () => { store.del(NOTIF_DISMISS_KEY); $("notif-enable").click(); });
$("logout-settings")?.addEventListener("click", () => { if (confirm("ログアウトしますか？")) $("logout").click(); });
$("notif-enable").addEventListener("click", async () => {
  try {
    if (await Notification.requestPermission() !== "granted") { updateNotifBar(); return; }
    await registerPushToken();
    $("notif-bar").hidden = true;
  } catch (e) {
    alert("通知を設定できませんでした（" + (e?.message ?? e) + "）");
  }
});
async function registerPushToken() {
  if (!currentSid || !(await isSupported())) return;
  if (Notification.permission !== "granted") return;
  const messaging = getMessaging(app);
  const reg = await navigator.serviceWorker.register("./firebase-messaging-sw.js", { scope: PUSH_SCOPE });
  const tokenVal = await getToken(messaging, { vapidKey, serviceWorkerRegistration: reg });
  if (!tokenVal) return;
  await setDoc(doc(db, "students", currentSid, "tokens", tokenVal), { role, updatedAt: serverTimestamp() });
  onMessage(messaging, ({ notification }) => {
    reg.showNotification(notification?.title ?? "ノビノート", {
      body: notification?.body ?? "", icon: "./icon-192.png"
    });
  });
}

/* ---------- 保存/追加ボタン：変更が入るまでグレー、変更後は青 ---------- */
wireDirtySave("hw-form", "h-save-btn");
wireDirtySave("schedule-form", "sc-save-btn");
wireDirtySave("lesson-form", "l-save-btn");
wireDirtySave("mock-form", "mk-save-btn");
wireDirtySave("test-form", "t-save-btn");
wireDirtySave("tuition-form", "tu-save-btn");
wireDirtySave("plan-form", "pl-save-btn");
wireDirtySave("msg-form", "m-save-btn");
wireDirtySave("add-student-form", "s-save-btn");
wireDirtySave("tutor-pass-form", "tp-save-btn");
