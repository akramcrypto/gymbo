/* after `npx cap add android`: pin the app to what he approved —
   portrait, dark splash, Android 12 floor, release signing from CI secrets */
import { readFile, writeFile } from "node:fs/promises";
const R = (p) => new URL("../" + p, import.meta.url).pathname;
const rd = (p) => readFile(R(p), "utf8");
const wr = (p, s) => writeFile(R(p), s);

// 1. variables.gradle: Android 12 minimum, modern target
let vg = await rd("android/variables.gradle");
vg = vg.replace(/minSdkVersion\s*=\s*\d+/, "minSdkVersion = 31")
       .replace(/targetSdkVersion\s*=\s*\d+/, "targetSdkVersion = 35")
       .replace(/compileSdkVersion\s*=\s*\d+/, "compileSdkVersion = 35");
await wr("android/variables.gradle", vg);

// 2. manifest: portrait only
let mf = await rd("android/app/src/main/AndroidManifest.xml");
if (!/android:screenOrientation/.test(mf)) {
  mf = mf.replace(/(<activity\b[\s\S]*?)android:name="\.MainActivity"/, '$1android:screenOrientation="portrait"\n            android:name=".MainActivity"');
}
await wr("android/app/src/main/AndroidManifest.xml", mf);

// 3. dark splash + dark status bar
let st = await rd("android/app/src/main/res/values/styles.xml");
if (!/AppTheme\.NoActionBarLaunch/.test(st)) {
  st = st.replace("</resources>",
    '    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">\n' +
    '        <item name="android:background">#0B0910</item>\n' +
    '        <item name="windowSplashScreenBackground">#0B0910</item>\n' +
    '        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>\n' +
    "    </style>\n</resources>");
}
await wr("android/app/src/main/res/values/styles.xml", st);

// 4. release signing + version from package.json
const pkg = JSON.parse(await rd("package.json"));
let bg = await rd("android/app/build.gradle");
if (!/signingConfigs\s*\{/.test(bg)) {
  bg = bg.replace(/android\s*\{/, `android {\n    signingConfigs {\n        release {\n            storeFile file("gymbo.jks")\n            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")\n            keyAlias System.getenv("ANDROID_KEY_ALIAS")\n            keyPassword System.getenv("ANDROID_KEY_PASSWORD")\n        }\n    }`);
  bg = bg.replace(/buildTypes\s*\{[\s\S]*?release\s*\{/, (m) => m + "\n            signingConfig signingConfigs.release");
  bg = bg.replace(/versionCode\s+\d+/, "versionCode " + (process.env.GITHUB_RUN_NUMBER || 1));
  bg = bg.replace(/versionName\s+"[^"]*"/, 'versionName "' + pkg.version + '"');
}
await wr("android/app/build.gradle", bg);

// 5. app name
let strs = await rd("android/app/src/main/res/values/strings.xml");
strs = strs.replace(/<string name="app_name">[^<]*<\/string>/, '<string name="app_name">gymbo</string>')
           .replace(/<string name="title_activity_main">[^<]*<\/string>/, '<string name="title_activity_main">gymbo</string>');
await wr("android/app/src/main/res/values/strings.xml", strs);
console.log("android project patched");
