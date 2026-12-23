// 連続日数で山を登る絵（日々トレの hero.js と同じ絵。アイコンだけのぞいた）。三角・四角だけで描き、時間帯で色が変わる。
// ・連続日数に合わせて、登っている人が山頂に近づく（100日で山頂）
// ・100日ごとに山頂に立つ人が1人ずつ増える（表示は10人まで）。101日目からは次の人が登りはじめる
// ・左上に連続日数
// グラデーションや光る効果は使わず、平らな色だけで作る。

const W = 400, H = 300;
// 登山道（ふもと → 山頂）。山の三角形の内側を折り返しながら登る
// 真横から見た山。左の平地から歩きはじめ、右の大きな山の左の斜面をまっすぐ登って、右上の山頂へ
const GROUND_Y = 286;                       // 地面の高さ
// 山は左右対称。中心 x=300、山頂の平らな所は幅 50
const MC = 300, BASE_L = MC - 160, TOP_L = MC - 25, TOP_R = MC + 25, BASE_R = MC + 160;
const SUMMIT_Y = 150, SUMMIT_X = (TOP_L + TOP_R) / 2;
const TRAIL = [[44, GROUND_Y], [BASE_L, GROUND_Y], [TOP_L, SUMMIT_Y], [SUMMIT_X, SUMMIT_Y]];

// 時間帯ごとの色（朝・昼・夕方・夜）
export const THEMES = {
  morning: { sky: "#9cc3e6", sky2: "#f4cfae", sun: "#f6a85b", far: "#8ea9c8", mid: "#6f8fb4", main: "#4d6f98", side: "#3e5d84", snow: "#f3f6fb", ground: "#5c8a6a", ground2: "#4c7a5b", tree: "#2f5e45", cloud: "#ffffff", trail: "#e7eef7" },
  day: { sky: "#5aa6e6", sky2: "#a8d3f4", sun: "#ffd25e", far: "#8fb3d6", mid: "#6894c2", main: "#3f6ea3", side: "#335d8d", snow: "#ffffff", ground: "#62a36f", ground2: "#4f9160", tree: "#2e6b45", cloud: "#ffffff", trail: "#eaf2fb" },
  evening: { sky: "#6e5d97", sky2: "#f0a070", sun: "#f27b4d", far: "#8c7aa6", mid: "#6f5f8f", main: "#4f4675", side: "#3f3863", snow: "#f6e3e0", ground: "#5d6a5a", ground2: "#4b5849", tree: "#33423a", cloud: "#f7d2c0", trail: "#efe1ea" },
  night: { sky: "#0d1b3a", sky2: "#1d3263", sun: "#f3f1e3", far: "#243a66", mid: "#1d3158", main: "#172a4d", side: "#122240", snow: "#c9d3e6", ground: "#1f3a3a", ground2: "#183030", tree: "#0f2526", cloud: "#2c4373", trail: "#5b6f96" },
};
export function themeOf(hour) {
  if (hour >= 5 && hour < 9) return "morning";
  if (hour >= 9 && hour < 16) return "day";
  if (hour >= 16 && hour < 19) return "evening";
  return "night";
}

// 登山道の上で、割合 t（0〜1）の位置と進む向き
function onTrail(t) {
  const seg = TRAIL.slice(1).map((p, i) => Math.hypot(p[0] - TRAIL[i][0], p[1] - TRAIL[i][1]));
  let d = Math.max(0, Math.min(1, t)) * seg.reduce((a, b) => a + b, 0);
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const a = TRAIL[i], b = TRAIL[i + 1], r = seg[i] ? Math.min(1, d / seg[i]) : 0;
      return { x: a[0] + (b[0] - a[0]) * r, y: a[1] + (b[1] - a[1]) * r, dir: 1 };
    }
    d -= seg[i];
  }
  return { x: SUMMIT_X, y: SUMMIT_Y, dir: 1 };
}

// 人（足もとが (x, y)）。ニット帽＋ぼんぼり、マフラー、ジャケット、リュック（上に丸めたマット）、ストック、ブーツ
function person(x, y, dir, cls, color, i = 0, s = 1.4) {
  const scarf = color === "#f0a030" ? "#3f6fd8" : "#f5c842";
  return `<g class="${cls}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${dir * s} ${s})" style="--i:${i}">
    <g class="hk-body">
      <line class="hk-pole" x1="3.6" y1="-8" x2="5.4" y2="0" />
      <g class="hk-leg hk-l1"><rect x="-1.9" y="-6.2" width="1.9" height="5.4" rx=".8" fill="#2d3a55"/><rect x="-2.4" y="-1.2" width="2.8" height="1.3" rx=".5" fill="#3a2a20"/></g>
      <g class="hk-leg hk-l2"><rect x="0" y="-6.2" width="1.9" height="5.4" rx=".8" fill="#26324a"/><rect x="-.3" y="-1.2" width="2.8" height="1.3" rx=".5" fill="#3a2a20"/></g>
      <rect x="-5.2" y="-12.6" width="3.2" height="6" rx="1" fill="#6b4a2e" />
      <rect x="-5.4" y="-14.2" width="3.6" height="1.8" rx=".9" fill="#c9a36a" />
      <rect x="-2.6" y="-12.8" width="5" height="7.2" rx="1.6" fill="${color}" />
      <line x1="-.1" y1="-12" x2="-.1" y2="-6.2" stroke="rgba(255,255,255,.45)" stroke-width=".5" />
      <rect x="-2.4" y="-13.6" width="4.8" height="1.6" rx=".8" fill="${scarf}" />
      <line class="hk-arm" x1="1.2" y1="-11.2" x2="3.6" y2="-8" />
      <circle cx="0" cy="-15.8" r="2.4" fill="#f2c9a0" />
      <path d="M-2.5 -16.2 A2.5 2.5 0 0 1 2.5 -16.2 Z" fill="${scarf === "#f5c842" ? "#2d3a55" : "#e0533d"}" />
      <circle cx="0" cy="-18.9" r=".9" fill="#ffffff" />
      <circle cx="1.2" cy="-15.6" r=".35" fill="#2b2b2b" />
    </g></g>`;
}

const COLORS = ["#e0533d", "#f0a030", "#2f9e6f", "#3f6fd8", "#8a5bd6", "#d84f8f", "#1f9bb3", "#c9862a", "#5c6bc0", "#43a047"];

/**
 * @param o.streak 表示する連続日数
 * @param o.climb  登った量（日）。いまの連続日数＋前の連続で山頂に着いた人数×100
 * @param o.hour   いまの時（0〜23）
 */
// 雪のふち（山頂から SNOW_Y までの高さ）で、斜面上の x を求める
const SNOW_Y = SUMMIT_Y + 28;
const snow = (top, base) => top + ((base - top) * (SNOW_Y - SUMMIT_Y)) / (GROUND_Y - SUMMIT_Y);
// 雪のふち：左右の斜面の点から、中心をはさんで対称にギザギザ（谷・山・谷…）
function snowPts() {
  const l = snow(TOP_L, BASE_L), r = snow(TOP_R, BASE_R), n = 6, pts = [[TOP_L, SUMMIT_Y], [TOP_R, SUMMIT_Y], [r, SNOW_Y]];
  for (let i = 1; i < n; i++) pts.push([r + ((l - r) * i) / n, i % 2 ? SNOW_Y + 9 : SNOW_Y - 2]);
  pts.push([l, SNOW_Y]);
  return pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
}

// 季節：3〜5月 春（桜・花びら）、6〜8月 夏（濃い緑）、9〜11月 秋（紅葉・落ち葉）、12〜2月 冬（雪の木・雪）
export function seasonOf(month) { return month >= 3 && month <= 5 ? "spring" : month >= 6 && month <= 8 ? "summer" : month >= 9 && month <= 11 ? "autumn" : "winter"; }
const SEASON = {
  spring: { leaf: ["#f2a7c3", "#f7c6d6"], ground: null, fall: "#f7c6d6" },
  summer: { leaf: ["#2e7d4f", "#3f9a5f"], ground: null, fall: null },
  autumn: { leaf: ["#d9622b", "#e8a03a"], ground: "#8a7a4a", fall: "#e07a35" },
  winter: { leaf: ["#e9eef5", "#ffffff"], ground: "#e6ecf3", fall: "#ffffff" },
};
export function heroHTML({ streak, climb, hour, month = new Date().getMonth() + 1 }) {
  const se = SEASON[seasonOf(month)];
  const th = THEMES[themeOf(hour)], night = themeOf(hour) === "night";
  const summitN = Math.floor(climb / 100);               // 山頂に立っている人（100日ごとに1人）
  const shown = Math.min(10, summitN);
  const rest = climb - summitN * 100;                    // いま登っている人の進み（0〜100日）
  const climbing = summitN === 0 || rest > 0;            // ちょうど100の倍数のときは全員山頂
  // 今日1教科でも進めば、その日は1日ぶん登ったと数える（連続1日 → あと99日）
  const left = Math.max(0, 100 - Math.ceil(rest));

  // 星（夜だけ）。小さな四角を45度回す
  const stars = night ? [[30, 30], [72, 58], [118, 24], [160, 46], [250, 30], [292, 60], [338, 22], [372, 50], [96, 92], [318, 96], [52, 120], [356, 118]]
    .map(([x, y], i) => `<rect class="hero-star" style="--i:${i}" x="${x}" y="${y}" width="2.6" height="2.6" fill="#fff" transform="rotate(45 ${x + 1.3} ${y + 1.3})"/>`).join("") : "";
  // 太陽・月（月は丸を2つ重ねて三日月に）
  const sunY = { morning: 128, day: 100, evening: 132, night: 104 }[themeOf(hour)];
  const sun = night
    ? `<g class="hero-sun"><circle cx="236" cy="${sunY}" r="14" fill="${th.sun}"/><circle cx="243" cy="${sunY - 4}" r="12" fill="${th.sky}"/></g>`
    : `<g class="hero-sun"><circle cx="236" cy="${sunY}" r="${themeOf(hour) === "day" ? 15 : 19}" fill="${th.sun}"/></g>`;
  // 雲：四角を3つ重ねたもの。ゆっくり横に流れる
  const cloud = (x, y, s, i) => `<g class="hero-cloud" style="--i:${i}" transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="8" width="54" height="10" rx="5" fill="${th.cloud}" opacity=".9"/><rect x="10" y="0" width="22" height="14" rx="6" fill="${th.cloud}" opacity=".9"/><rect x="26" y="3" width="18" height="11" rx="5" fill="${th.cloud}" opacity=".9"/></g>`;
  // 木：三角2つ＋四角の幹
  // 夜は季節の色を暗くする（いつもの木の色と半分まぜる）
  const lc = (i) => (night ? th.tree : se.leaf[i]);
  const tree = (x, y, s, i = 0) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-1.5" y="-4" width="3" height="5" fill="#5a3b25"/><polygon points="0,-22 -8,-8 8,-8" fill="${lc(i % 2)}"/><polygon points="0,-15 -10,-3 10,-3" fill="${lc((i + 1) % 2)}"/></g>`;
  // 舞うもの（花びら・落ち葉・雪）：小さな四角が斜めに落ちる
  const falls = se.fall ? [[60, 0], [130, 1], [190, 2], [250, 3], [300, 4], [360, 5], [95, 6], [220, 7]].map(([x, i]) => `<rect class="hero-fall" style="--i:${i}" x="${x}" y="-10" width="${se.fall === "#ffffff" ? 2.6 : 3.4}" height="${se.fall === "#ffffff" ? 2.6 : 2.2}" rx="1" fill="${se.fall}" opacity="${night ? 0.6 : 0.9}"/>`).join("") : "";

  // 山頂の人（最大10人、横に並ぶ）。旗も立てる
  const summit = [...Array(shown)].map((_, i) => {
    // 旗をはさんで左右交互に並ぶ
    const x = SUMMIT_X + (i % 2 ? 1 : -1) * (4 + Math.floor(i / 2) * 4);
    return person(x, SUMMIT_Y, i % 2 ? -1 : 1, "hk hk-top", COLORS[i % COLORS.length], i);
  }).join("");
  // 旗：細い棒の先に金の玉、赤一色の燕尾旗
  const fx = SUMMIT_X, fy = SUMMIT_Y - 30;
  const flag = `<line x1="${fx}" y1="${SUMMIT_Y}" x2="${fx}" y2="${fy - 1}" stroke="#e9edf3" stroke-width="1.3"/><circle cx="${fx}" cy="${fy - 1.5}" r="1.8" fill="#d4a634"/>
    <g class="hero-flag"><polygon points="${fx},${fy} ${fx + 20},${fy} ${fx + 15},${fy + 5.5} ${fx + 20},${fy + 11} ${fx},${fy + 11}" fill="#e0533d"/></g>`;
  let climber = "";
  if (climbing) {
    const p = onTrail(rest / 100);
    climber = person(p.x, p.y, p.dir, "hk hk-walk", COLORS[summitN % COLORS.length], 0, 1.9);
  }

  const svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" class="hero-svg" role="img" aria-label="連続${streak}日。${summitN ? `山頂に${summitN}人。` : ""}${climbing ? `山頂まであと${left}日` : ""}">
    <rect width="${W}" height="${H}" fill="${th.sky}"/>
    ${stars}${sun}
    ${cloud(120, 150, 0.6, 0)}${cloud(150, 92, 0.55, 1)}
    <polygon points="-30,${GROUND_Y} 50,170 130,${GROUND_Y}" fill="${th.far}"/><polygon points="40,${GROUND_Y} 140,150 240,${GROUND_Y}" fill="${th.far}"/>
    <polygon points="-20,${GROUND_Y} 60,210 140,${GROUND_Y}" fill="${th.mid}"/>
    <polygon points="${BASE_L},${GROUND_Y} ${TOP_L},${SUMMIT_Y} ${TOP_R},${SUMMIT_Y} ${BASE_R},${GROUND_Y}" fill="${th.main}"/>
    <polygon points="${snowPts()}" fill="${th.snow}"/>
    <polygon points="${SUMMIT_X},${SUMMIT_Y} ${TOP_R},${SUMMIT_Y} ${BASE_R},${GROUND_Y} ${SUMMIT_X},${GROUND_Y}" fill="#000" opacity="${night ? ".18" : ".13"}"/>
    ${flag}${summit}
    <rect x="0" y="${GROUND_Y}" width="${W}" height="${H - GROUND_Y}" fill="${se.ground && !night ? se.ground : th.ground}"/>
    <rect x="0" y="${GROUND_Y + 8}" width="${W}" height="${H - GROUND_Y - 8}" fill="${th.ground2}"/>
    ${tree(64, GROUND_Y + 1, 1.35, 0)}${tree(88, GROUND_Y + 1, 1.05, 1)}${tree(112, GROUND_Y + 1, 0.85, 0)}${tree(136, GROUND_Y + 1, 1.15, 1)}
    ${falls}
    ${climber}
  </svg>`;

  return `<section class="hero${night ? " night" : ""}" style="background:${th.sky}">${svg}
    <div class="hero-streak"><span>連続</span><b>${streak}</b><span>日</span></div>
    <p class="hero-goal">${climbing ? `山頂まで あと <b>${left}</b> 日` : `${summitN}人目が山頂に！`}${summitN && climbing ? `<span class="hero-summit">${summitN + 1}人目</span>` : ""}</p>
  </section>`;
}
