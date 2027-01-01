// アプリ本体のキャッシュ（オフラインでも起動できるように）
// CACHE のバージョンは、アプリを更新するたびに必ず変更すること
// （変えないと、既存ユーザーの端末に古いキャッシュが残り続けて更新が反映されない）
const CACHE = "tnote-v96";
const ASSETS = ["./", "./index.html", "./style.css", "./app.js",
  "./firebase-config.js", "./subjects.js", "./moshi/catalog.js", "./moshi/vocab.js", "./moshi/vocab_syn.js", "./moshi/vocab_more.js", "./moshi/difficulty.js", "./climb.js", "./moshi/hibi_en.js", "./moshi/hibi_math.js", "./moshi/hibi/mc.js", "./moshi/hibi/tidy.js", "./moshi/hibi/math2.js", "./moshi/hibi/math3.js", "./moshi/hibi/math4.js", "./moshi/hibi/math5.js", "./moshi/hibi/math6.js", "./moshi/hibi/math7.js", "./moshi/math_daily.js", "./moshi/math_kit.js", "./moshi/math_2b.js", "./moshi/math_3c.js", "./moshi/math_adv.js", "./moshi/en_series.js", "./moshi/en_short.js", "./manifest.json", "./icon-192.png", "./icon-512.png", "./icon-180.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // Firestore通信は素通し
  e.respondWith(
    fetch(e.request, { cache: "no-store" })
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then(r => r || caches.match("./index.html")))
  );
});

// 通知をタップしたらアプリを開く
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) if ("focus" in c) return c.focus();
    return self.clients.openWindow("./index.html");
  }));
});
