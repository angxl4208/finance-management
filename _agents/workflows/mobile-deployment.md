---
description: How to build and run the app on Android or iOS
---

# Mobile Deployment Workflow

Follow these steps to sync your web code with the native mobile projects.

## 1. Build Web Assets
First, you must compile your Angular code into static web assets.
// turbo
```powershell
npm run build
```

## 2. Add Platform (One-time setup)
If you haven't added the mobile platforms yet, run these:

### Android
// turbo
```powershell
npx cap add android
```

### iOS (Requires macOS for building)
// turbo
```powershell
npx cap add ios
```

## 3. Sync Changes
Every time you change your code and want to see it on mobile, run this:
// turbo
```powershell
npx cap sync
```

## 4. Run on Device/Emulator
Open the project in the native IDE to run it.

### Android (Windows/macOS)
// turbo
```powershell
npx cap open android
```

### iOS (macOS Only)
// turbo
```powershell
npx cap open ios
```
