/* قراية القواعد اللي كاينة دابا فـFirestore، وطباعة النص ديالها كامل
 * باش الـlog ديال الـworkflow يكون هو الدليل، بلا حاجة لأي مفتاح آخر.
 */
import fs from "node:fs";
import crypto from "node:crypto";

const PROJECT = "akram-design-index";
const RELEASE = "cloud.firestore";

const key = JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, "utf8"));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const now = Math.floor(Date.now() / 1000);
const unsigned =
  b64({ alg: "RS256", typ: "JWT" }) +
  "." +
  b64({
    iss: key.client_email,
    scope: "https://www.googleapis.com/auth/cloud-platform",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  });
const signature = crypto.createSign("RSA-SHA256").update(unsigned).sign(key.private_key).toString("base64url");
const tokRes = await fetch("https://oauth2.googleapis.com/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion: unsigned + "." + signature
  })
});
if (!tokRes.ok) {
  console.error("token error", tokRes.status, await tokRes.text());
  process.exit(1);
}
const token = (await tokRes.json()).access_token;
const auth = { Authorization: "Bearer " + token };

const rel = await (await fetch(`https://firebaserules.googleapis.com/v1/projects/${PROJECT}/releases/${RELEASE}`, { headers: auth })).json();
console.log("release:", rel.name, "->", rel.rulesetName, "updated", rel.updateTime);

const id = rel.rulesetName.split("/").pop();
const rs = await (await fetch(`https://firebaserules.googleapis.com/v1/projects/${PROJECT}/rulesets/${id}`, { headers: auth })).json();
const src = rs.source.files[0].content;

console.log("live rules:", src.length, "characters");
console.log("users block present:", src.includes("match /users/{uid}"));
console.log("push_subs block present:", src.includes("match /push_subs/{deviceId}"));
console.log("workouts block present:", src.includes("match /workouts/{uid}"));
console.log("catch-all denies:", src.includes("match /{document=**}"));
console.log("----- live rules source -----");
console.log(src);
