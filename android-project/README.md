# EyeCare Pro (Android — Kotlin & Jetpack Compose)

Offline-first screen comfort overlay, 20-20-20 break timer, automatic night schedule, guided eye relaxation exercises, and privacy-friendly usage insights with optional Firebase user storage — engineered for standard Android and Xiaomi/Redmi (MIUI & HyperOS) devices.

## App Details
- **Package Name:** `com.eyecarepro.app`
- **Minimum Android Version:** Android 8.0 (API 26)
- **Target Android Version:** Android 15 (API 35)
- **Tech Stack:** Kotlin, Jetpack Compose, Material 3, Room Database, Preferences DataStore, WorkManager, Firebase Auth & Cloud Firestore

---

## Beginner Guide: Get Your APK Without Writing Any Code

1. **Unzip this project** into a folder on your computer.
2. **Create a GitHub account** at [github.com](https://github.com) and click **New repository** (e.g. `eyecare-pro-android`).
3. **Upload all files** (make sure the hidden `.github/workflows/` folder is included) or run:
   ```bash
   git init
   git add .
   git commit -m "Initial EyeCare Pro Android project"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/eyecare-pro-android.git
   git push -u origin main
   ```
4. **Open the Actions tab** on GitHub. The workflow `.github/workflows/android-build.yml` runs automatically.
5. **Download your APK**: When the workflow finishes with a green check, scroll to **Artifacts** at the bottom and download **EyeCarePro-debug-apk** (`app-debug.apk`).
6. **Install on your phone**: Transfer `app-debug.apk` to your Android or Xiaomi/Redmi phone, tap it, allow **Install unknown apps**, and open **EyeCare Pro**.

---

## Setting Up Firebase Cloud Storage (Optional)
EyeCare Pro works 100% offline using Room and DataStore. To enable Google Sign-In + Cloud Firestore backup across devices:
1. Open Firebase Console for your project (`maximal-lodge-q0z9n` or your own Firebase project).
2. Add an **Android App** with package name `com.eyecarepro.app`.
3. Download `google-services.json` and place it in `app/google-services.json` (or base64-encode it into a GitHub Secret named `GOOGLE_SERVICES_JSON`).
4. Enable **Google Sign-In** in Firebase Authentication and deploy the included `firestore.rules`.

---

## Xiaomi / Redmi (MIUI & HyperOS) Setup
To prevent MIUI/HyperOS from pausing your screen overlay or break timer:
1. **Display over other apps:** Settings > Apps > Manage apps > EyeCare Pro > Other permissions.
2. **Autostart:** Security App > Permissions > Background autostart > Enable EyeCare Pro.
3. **Battery Saver:** App Info > Battery saver > **No restrictions**.
4. **Lock in Recents:** Open Recent Apps, long-press EyeCare Pro, and tap the padlock icon.

---

## Creating a Signed Release APK (For Sharing or Google Play)
1. Generate a private upload keystore on your computer:
   ```bash
   keytool -genkey -v -keystore release.keystore -alias eyecare -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Base64-encode `release.keystore` (`base64 -w 0 release.keystore`) and add 4 GitHub Repository Secrets under **Settings > Secrets and variables > Actions**:
   - `KEYSTORE_BASE64`
   - `KEYSTORE_PASSWORD`
   - `KEY_ALIAS`
   - `KEY_PASSWORD`
3. Push a version tag (e.g. `git tag v1.0.0 && git push origin v1.0.0`) or run the **Android Signed Release** workflow manually to get `app-release.apk` and `app-release.aab` for Google Play Console.
