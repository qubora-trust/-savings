// QUBORA সার্ভিস ওয়ার্কার: একবার খুললে পরের বার নেট কম/না থাকলেও পাতা খোলে
// প্রতিবার সাইট আপডেট করলে এই নামের সংখ্যা বাড়ান (v2 → v3 → v4 ...): তাহলেই সদস্যরা "নতুন সংস্করণ এসেছে" বার্তা পাবেন
const V = "qubora-v25";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {})))));
});
// সদস্য "আপডেট করুন" চাপলে নতুন সংস্করণ চালু হবে
self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "skip") self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (r.mode === "navigate") {
    // নেট থাকলে নতুন সংস্করণ (৩ সেকেন্ডের মধ্যে), না পেলে সংরক্ষিত পাতা
    const net = fetch(r).then((res) => { if (res && res.ok) { const c = res.clone(); caches.open(V).then((x) => x.put("./index.html", c)); } return res; });
    const wait = new Promise((ok) => setTimeout(() => ok(null), 3000));
    e.respondWith(Promise.race([net, wait]).then((res) => res || caches.match("./index.html").then((h) => h || net)).catch(() => caches.match("./index.html")));
    return;
  }
  if (u.origin === location.origin || /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.match(r).then((h) => {
      const n = fetch(r).then((res) => { if (res && (res.ok || res.type === "opaque")) { const c = res.clone(); caches.open(V).then((x) => x.put(r, c)); } return res; }).catch(() => h);
      return h || n;
    }));
  }
});
