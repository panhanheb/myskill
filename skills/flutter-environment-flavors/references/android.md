# Android flavors

Native setup for the four flavors. Each product flavor name must equal the Dart environment name (`sit`, `uat`, `preprod`, `prod`), or be listed in that environment's `FlavorConfig.nativeFlavorNames`.

## Contents

- [Product flavors](#product-flavors)
- [App names](#app-names)
- [Icons and Firebase files](#icons-and-firebase-files)
- [Release signing](#release-signing)
- [Commands](#commands)

## Product flavors

Kotlin DSL (`android/app/build.gradle.kts`, the default for new projects): inside `android { }`, after `defaultConfig { }` and before `buildTypes { }`:

```kotlin
flavorDimensions += "environment"
productFlavors {
    create("sit") {
        dimension = "environment"
        applicationIdSuffix = ".sit"
        versionNameSuffix = "-sit"
    }
    create("uat") {
        dimension = "environment"
        applicationIdSuffix = ".uat"
        versionNameSuffix = "-uat"
    }
    create("preprod") {
        dimension = "environment"
        applicationIdSuffix = ".preprod"
        versionNameSuffix = "-preprod"
    }
    create("prod") {
        dimension = "environment"
    }
}
```

Groovy (`android/app/build.gradle`, older projects):

```groovy
flavorDimensions "environment"
productFlavors {
    sit {
        dimension "environment"
        applicationIdSuffix ".sit"
        versionNameSuffix "-sit"
    }
    // uat and preprod: same shape
    prod {
        dimension "environment"
    }
}
```

- `prod` keeps `defaultConfig.applicationId`. The suffixes give the other three their own IDs, so all four can be installed side by side with separate data, push tokens and Firebase apps.
- If an environment needs an unrelated ID, set `applicationId = "..."` in that flavor instead of a suffix.
- Keep `FlavorConfig.androidApplicationId` in step with the result, for example `com.example.myapp.sit`.
- In an existing project, never change the ID of a flavor that is already published or registered in Firebase, because the store treats it as a different app. Ask first.

## App names

In `android/app/src/main/AndroidManifest.xml`, set the label to the string resource:

```xml
<application
    android:label="@string/app_name"
    android:icon="@mipmap/ic_launcher">
```

Then add one file per flavor at `android/app/src/<flavor>/res/values/strings.xml`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">My App SIT</string>
</resources>
```

- Don't set the name with `resValue("string", "app_name", ...)` in Gradle. The Flutter docs say that with Android Gradle Plugin 9 and later, a project that does this fails by default. Move existing `resValue` names into `strings.xml`.
- Keep each name equal to `FlavorConfig.appName`.

## Icons and Firebase files

Resources in a flavor's source set override `main` resources with the same name.

| What | Where |
|---|---|
| Launcher icons | `android/app/src/<flavor>/res/mipmap-*/ic_launcher.png`. Also add the adaptive icon XML and its layers if `main` has them, and `ic_launcher_round` if the manifest sets `android:roundIcon`. See [app-icons.md](app-icons.md). |
| Firebase | `android/app/src/<flavor>/google-services.json`. See [firebase.md](firebase.md). |
| Anything else per flavor | Same pattern, for example `android/app/src/sit/res/xml/network_security_config.xml`. |

## Release signing

- Keystores (`*.jks`, `*.keystore`) and their passwords never go in the repository or in Dart code.
- Load them from a git-ignored `android/key.properties` on the release machine, or from CI secrets. Follow Flutter's "Build and release an Android app" guide for the `signingConfigs` block.
- One upload key can sign all four flavors. If the team uses separate keys, configure that per flavor.
- Don't create, move or upload signing keys, and don't publish builds, unless the user explicitly asks.

## Commands

```bash
flutter run --flavor sit -t lib/main_sit.dart
flutter build apk --flavor uat -t lib/main_uat.dart
flutter build appbundle --flavor prod -t lib/main_prod.dart --obfuscate --split-debug-info=build/symbols/prod
```

Always pass `--flavor` and `-t` together, with the same environment. Builds started from Android Studio or Gradle still report the product flavor to Dart (`appFlavor`), so the start-up guard catches a wrong entry point there too.
