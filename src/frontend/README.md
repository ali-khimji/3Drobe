# 📱 3Drobe — Developer Setup Guide

## Prerequisites

| Tool | Installation |
|------|--------------|
| **Node.js** ≥ 20 | [nodejs.org](https://nodejs.org/) |
| **Xcode** | Mac App Store (required for iOS) |
| **Android Studio** | [developer.android.com](https://developer.android.com/studio) |
| **Watchman** (macOS) | `brew install watchman` |
| **CocoaPods** | `sudo gem install cocoapods` |
| **Expo CLI** | `npm install -g expo-cli` |
| **EAS CLI** | `npm install -g eas-cli` |

---

## Installation

```bash
git clone https://github.com/UWO-ECE-Software-Engineering/3Drobe.git
cd 3Drobe/src/frontend
npm install
cd ios && pod install && cd ..
```

---

## Environment Variables

Create `.env` in `src/frontend/`:

```env
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=your-ios-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=your-android-client-id.apps.googleusercontent.com

# Backend API
EXPO_PUBLIC_API_URL=http://localhost:8081
```

> Restart Expo after editing `.env`.

---

## 🚀 Running the App

| Command | Description |
|---------|-------------|
| `npx expo start --go` | Run in Expo Go (⚠️ Google login NOT supported on iOS) |
| `npx expo run:ios` | Build native iOS app & run on iOS Simulator |
| `npx expo run:android` | Build native Android app & run on Emulator |
| `npm run web` | Run Web version |
| `npx expo start` | Start Metro bundler (for dev builds) |

### 📱 Expo Go Mode

```bash
npx expo start --go
```

Scan the QR code with:
- **iOS:** Camera app
- **Android:** Expo Go app

> ⚠️ **Google Sign-In does NOT work on Expo Go (iOS).**  
> Only works using `expo run:ios` or an EAS dev build.

### 🖥️ iOS Simulator

```bash
npx expo run:ios
```

This performs:
- A native prebuild
- Installs app in Simulator
- Supports Google OAuth fully

### 🤖 Android Emulator

```bash
npx expo run:android
```

Runs a fully native Android build.

### 🌐 Web

```bash
npm run web
```

Web opens at: [http://localhost:8081](http://localhost:8081)

---

## 🔐 Google OAuth Setup

In [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → APIs & Services → Credentials

### 1. Web Client (required)
- Create OAuth → Web Application
- Add redirect URIs:
  ```
  https://auth.expo.io/@amahdi4/3drobe
  ```

### 2. iOS Client
- Create OAuth → iOS
- Bundle ID must match `com.SE4450.x3drobe`

### 3. Android Client
- Create OAuth → Android
- Package name: `com.SE4450.x3drobe`
- SHA-1 certificate: from EAS build

### 4. OAuth Consent Screen
- Add your team emails under **Test Users**

---

## ⚒️ EAS Build (critical)

EAS builds allow you to test the real native app on a physical device.

### ▶️ Login to Expo

```bash
expo login
```

### 📱 EAS Development Build (for testing on real iOS device)

```bash
eas build --profile development --platform ios
```

After build finishes, Expo gives you an install link:
```
https://expo.dev/accounts/\<user\>/projects/3drobe/builds/\<id\>
```

Open it on your iPhone and install.

This build supports:
- ✔ Google Sign-In
- ✔ Redirect URIs
- ✔ Deep linking
- ✔ Real camera, sensors
- ✔ Persistent updates via Metro

---

## ⚡ IMPORTANT: When You Need to Rebuild (EAS)

### ❌ NO rebuild needed (just reload Metro)

If you change:
- JS/TS code
- React components
- Screens & logic
- Styles
- Context, hooks
- Networking/API calls

### ✅ Rebuild required if you change:

- `app.config.js` native fields
- Bundle identifier
- Plugins
- Permissions
- Add/Remove native libraries
- Push notification config
- Icons & splash (after prebuild)
- Expo SDK upgrade

> **If in doubt:**  
> "Would Xcode need to change for this?" → Yes = rebuild.

---

## 🔄 Update the Dev Build (if needed)

If you made a **native change**:
```bash
eas build --profile development --platform ios
```

If you made a **JS-only change**:
```bash
npx expo start
```

Open Dev Build → it auto-refreshes.

---

## 🧪 Testing & QA

```bash
npm test              # Run tests
npm run lint          # Run linting
```

---

## 🛠️ Troubleshooting

### Port 8081 already in use
```bash
lsof -ti:8081 | xargs kill -9
```

### iOS CocoaPods issues
```bash
cd ios && pod deintegrate && pod install && cd ..
```

### Reset full cache
```bash
rm -rf node_modules ios/Pods ios/build
npm install
cd ios && pod install && cd ..
```

### Google login fails in Expo Go

Google login only works in:
- `npx expo run:ios`
- EAS dev build
- iOS/Android production builds
- Web
