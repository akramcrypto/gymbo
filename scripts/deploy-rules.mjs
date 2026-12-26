/* نشر قواعد Firestore من GitHub Actions
 * كيخدم بنفس الـservice account اللي فـsecret، بلا CLI: كيصاوب ruleset جديد
 * وكيربط بيه الـrelease ديال cloud.firestore.
 * السبب: firebase-tools كيدير test قبل النشر، وهاد الـservice account ما عندو
 * Permission على firebaserules.test، فكنا كنبنيو النشر بالـREST مباشرة.
 */
import fs from "node:fs";
import crypto from "node:crypto";

const PROJECT = "akram-design-index";
const RELEASE = "cloud.firestore";

const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!keyPath) {
  console.error("GOOGLE_APPLICATION_CREDENTIALS is missing");
  process.exit(1);
}
const key = JSON.parse(fs.readFileSync(keyPath, "utf8"));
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

const src = fs.readFileSync("firestore.rules", "utf8");
console.log("rules file:", src.length, "characters");

const createRes = await fetch(`https://firebaserules.googleapis.com/v1/projects/${PROJECT}/rulesets`, {
  method: "POST",
  headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
  body: JSON.stringify({ source: { files: [{ name: "firestore.rules", content: src }] } })
});
const created = await createRes.json();
if (!createRes.ok) {
  console.error("ruleset create failed", createRes.status, JSON.stringify(created));
  process.exit(1);
}
console.log("ruleset created:", created.name);

const patchRes = await fetch(`https://firebaserules.googleapis.com/v1/projects/${PROJECT}/releases/${RELEASE}`, {
  method: "PATCH",
  headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
  body: JSON.stringify({
    release: { name: `projects/${PROJECT}/releases/${RELEASE}`, rulesetName: created.name },
    updateMask: "rulesetName"
  })
});
const patched = await patchRes.json();
if (!patchRes.ok) {
  console.error("release patch failed", patchRes.status, JSON.stringify(patched));
  process.exit(1);
}
console.log("release now points to:", patched.rulesetName, "updated", patched.updateTime);
