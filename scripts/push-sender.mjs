/* قاعة — push sender
 * Runs from GitHub Actions every 5 minutes. Reads push subscriptions from Firestore,
 * works out which ones have a session starting in the next 5 minutes, sends one push,
 * and records what it sent so nothing repeats.
 *
 * Needs, as environment variables (all set as repo secrets):
 *   FIREBASE_SERVICE_ACCOUNT  full JSON of a Firebase service account key
 *   VAPID_PUBLIC, VAPID_PRIVATE, VAPID_SUBJECT
 */
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const webpush = require("web-push");

const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!sa) {
  console.error("FIREBASE_SERVICE_ACCOUNT is missing");
  process.exit(1);
}
const creds = JSON.parse(sa);
initializeApp({ credential: cert(creds) });
const db = getFirestore();

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || "mailto:akramlaamim@gmail.com",
  process.env.VAPID_PUBLIC,
  process.env.VAPID_PRIVATE
);

const MUSCLE_AR = {
  chest: "الصدر", back: "الظهر", shoulders: "الأكتاف", biceps: "البايسبس",
  triceps: "الترايسبس", legs: "الأرجل", glutes: "الجلوتيس", abs: "البطن", cardio: "الكارديو"
};

function localParts(tz) {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, hour12: false, weekday: "short",
    hour: "2-digit", minute: "2-digit", year: "numeric", month: "2-digit", day: "2-digit"
  });
  const p = {};
  for (const { type, value } of fmt.formatToParts(now)) p[type] = value;
  const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const minutes = parseInt(p.hour, 10) * 60 + parseInt(p.minute, 10);
  return { day: days[p.weekday], minutes, stamp: `${p.year}-${p.month}-${p.day}` };
}

function dueNow(sessions, tz, windowMinutes = 5) {
  const { day, minutes, stamp } = localParts(tz || "Africa/Casablanca");
  const out = [];
  for (const s of sessions || []) {
    if (Number(s.day) !== day) continue;
    const [h, m] = String(s.time || "18:00").split(":").map(Number);
    const start = h * 60 + m;
    const diff = start - minutes;
    if (diff >= 0 && diff < windowMinutes) out.push({ ...s, key: `${stamp}-${s.day}-${s.time}` });
  }
  return out;
}

async function main() {
  const snap = await db.collection("push_subs").get();
  let sent = 0, skipped = 0, dead = 0;
  for (const doc of snap.docs) {
    const d = doc.data();
    if (!d.endpoint || d.disabled) { skipped++; continue; }
    const due = dueNow(d.sessions, d.tz).filter((s) => !(d.sent || {})[s.key]);
    if (!due.length) { skipped++; continue; }
    const s = due[0];
    const payload = JSON.stringify({
      title: "وقت الحصة 💪",
      body: `${MUSCLE_AR[s.muscle] || "حصة"} · ${s.time}`,
      url: "./#schedule",
      tag: s.key
    });
    try {
      await webpush.sendNotification({ endpoint: d.endpoint, keys: d.keys }, payload);
      const sentMap = d.sent || {};
      sentMap[s.key] = Date.now();
      const keep = Object.fromEntries(Object.entries(sentMap).slice(-30));
      await doc.ref.update({ sent: keep, lastSentAt: Date.now() });
      sent++;
    } catch (err) {
      if (err && (err.statusCode === 404 || err.statusCode === 410)) {
        await doc.ref.delete();
        dead++;
      } else {
        console.error("send failed", doc.id, err && err.statusCode, err && err.body);
      }
    }
  }
  console.log("firestore read ok: push_subs docs =", snap.size);
  console.log(JSON.stringify({ subs: snap.size, sent, skipped, dead }));
}

main().catch((e) => { console.error(e); process.exit(1); });
