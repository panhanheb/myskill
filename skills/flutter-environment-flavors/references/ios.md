# iOS flavors

These steps need a Mac with Xcode.

- Without Xcode, give the user these steps and do only the plain-text edits yourself (`Podfile`, `Info.plist`).
- Don't hand-edit `ios/Runner.xcodeproj/project.pbxproj` to create configurations or schemes. Use Xcode.

## Contents

- [1. Build configurations](#1-build-configurations)
- [2. Schemes](#2-schemes)
- [3. Bundle ID, display name and icon](#3-bundle-id-display-name-and-icon)
- [4. Podfile](#4-podfile)
- [5. Running from Xcode](#5-running-from-xcode)
- [Commands](#commands)

## 1. Build configurations

In Xcode, open `ios/Runner.xcworkspace`, select the **Runner project** (not the target), then **Info > Configurations**. Duplicate each base configuration once per flavor:

| Base | Duplicate as |
|---|---|
| Debug | `Debug-sit`, `Debug-uat`, `Debug-preprod`, `Debug-prod` |
| Profile | `Profile-sit`, `Profile-uat`, `Profile-preprod`, `Profile-prod` |
| Release | `Release-sit`, `Release-uat`, `Release-preprod`, `Release-prod` |

- The flavor part must be lower case, or the Flutter CLI won't recognise it.
- `Debug-*` configurations are based on `Flutter/Debug.xcconfig`. `Profile-*` and `Release-*` are based on `Flutter/Release.xcconfig`, not on the `Pods-Runner` files.

## 2. Schemes

For each flavor, choose **Product > Scheme > New Scheme**, set the target to Runner and name the scheme exactly like the flavor (`sit`, `uat`, `preprod`, `prod`).

The schemes must be shared. Check this in **Product > Scheme > Manage Schemes**. Then edit each scheme:

| Action | Build configuration |
|---|---|
| Run | `Debug-<flavor>` |
| Test | `Debug-<flavor>` |
| Profile | `Profile-<flavor>` |
| Analyze | `Debug-<flavor>` |
| Archive | `Release-<flavor>` |

On iOS, `appFlavor` reports the scheme name. Flutter matches it ignoring case, and so does the start-up guard, but use lower case so every platform agrees.

## 3. Bundle ID, display name and icon

Select the **Runner target > Build Settings** and set these per configuration. All three configurations of a flavor get the same value.

| Setting | Value for the `*-sit` configurations |
|---|---|
| Product Bundle Identifier (`PRODUCT_BUNDLE_IDENTIFIER`) | `com.example.myapp.sit` |
| User-defined `APP_DISPLAY_NAME` (add it with **+ > Add User-Defined Setting**) | `My App SIT` |
| Primary App Icon Set Name (`ASSETCATALOG_COMPILER_APPICON_NAME`) | `AppIcon-sit` |

- In `ios/Runner/Info.plist`, set the display name from the user-defined setting:

  ```xml
  <key>CFBundleDisplayName</key>
  <string>$(APP_DISPLAY_NAME)</string>
  ```

- Add the icon sets (`AppIcon-sit`, `AppIcon-uat`, ...) to `Runner/Assets.xcassets`; see [app-icons.md](app-icons.md). The Flutter docs set the icon in **General > App Icons and Launch Screen** for each configuration, which writes the same build setting.
- Keep `FlavorConfig.iosBundleId` and `FlavorConfig.appName` equal to these values.
- Every bundle ID needs its own App ID and provisioning profile in the Apple Developer account. That is the user's account work: list what is needed rather than doing it.

## 4. Podfile

If the project has `ios/Podfile`, add every new configuration to the `project 'Runner'` block, then run `pod install` in `ios/`:

```ruby
project 'Runner', {
  'Debug' => :debug,
  'Profile' => :release,
  'Release' => :release,
  'Debug-sit' => :debug,
  'Profile-sit' => :release,
  'Release-sit' => :release,
  'Debug-uat' => :debug,
  'Profile-uat' => :release,
  'Release-uat' => :release,
  'Debug-preprod' => :debug,
  'Profile-preprod' => :release,
  'Release-preprod' => :release,
  'Debug-prod' => :debug,
  'Profile-prod' => :release,
  'Release-prod' => :release,
}
```

A project with no Podfile (Swift Package Manager only) skips this step.

## 5. Running from Xcode

An Xcode build gets the Dart entry point from `FLUTTER_TARGET` in `ios/Flutter/Generated.xcconfig`. That file is rewritten by the last `flutter` command that ran. So after `flutter run -t lib/main_sit.dart`, running the `prod` scheme in Xcode builds `main_sit.dart`, and the start-up guard stops it. Before running a scheme from Xcode, point the entry point at the same flavor:

```bash
flutter build ios --config-only --flavor prod -t lib/main_prod.dart
```

## Commands

```bash
flutter run --flavor sit -t lib/main_sit.dart
flutter build ipa --flavor prod -t lib/main_prod.dart --obfuscate --split-debug-info=build/symbols/prod
```

Don't upload builds to TestFlight or the App Store unless the user explicitly asks.
