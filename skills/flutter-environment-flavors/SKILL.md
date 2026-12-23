---
name: flutter-environment-flavors
description: Sets up and maintains SIT, UAT, PREPROD and PROD environments and native flavors in a Flutter app - typed EnvConfig and FlavorConfig under lib/config/, main_sit/uat/preprod/prod.dart entry points sharing mainCommon(), Android productFlavors, iOS schemes and build configurations, per-flavor app IDs, names, icons and Firebase projects, constructor injection from config to API clients, repositories and BLoC/Cubit, and a start-up guard that stops a build when the native flavor and Dart environment disagree or a test build would reach production. Ships copy-ready Dart files and tests. Use when the user adds, fixes or audits flavors, environments, entry points, API or WebSocket URLs, timeouts, feature flags, per-environment Firebase or icons, or environment-related security in a Flutter project.
license: MIT
compatibility: Flutter 3.16+ (for appFlavor) with Dart 3. Tested with Flutter 3.50.2, flutter_bloc 9.1, dio 5.11 and firebase_core 5.3. Android steps need the Android SDK; iOS steps need a Mac with Xcode.
metadata:
  title: "Flutter Environments and Flavors"
  version: "1.0.0"
  author: "Nheb Panha"
  category: "mobile"
  tags: "flutter, dart, flavors, environments, android, ios, firebase, bloc, dependency-injection, security"
---

# Flutter environments and flavors

One app, four environments: `sit`, `uat`, `preprod`, `prod`. The lower-case name is the same everywhere: Dart `AppEnvironment`, Android product flavor, iOS scheme, the `--flavor` value and `lib/main_<name>.dart`.

For general Flutter conventions, also follow `flutter-development`. If the project has its own skill, follow that skill's local rules too.

## Rules

1. **Config is not secret.** Everything in Dart code, assets, `--dart-define` values and native config ships inside the binary. Never put passwords, private keys, client secrets, signing material or tokens there. See [references/security.md](references/security.md).
2. **Test builds never reach production.** `productionHosts`, the start-up guard and the config tests enforce this. Never weaken them to make a build pass.
3. **The native flavor must match the Dart environment.** `mainCommon` checks `appFlavor` in every build mode and stops a mismatched build.
4. **Never disable TLS certificate validation**, in any environment.
5. **Production logging is quiet:** level `warning` or above, no network bodies, no debug tools.
6. **Config flows through constructors.** Only the composition root (`AppDependencies`) receives `EnvConfig`. Widgets never read it.
7. **The user's accounts are the user's.** Don't run `flutterfire configure`, change Apple or Google developer settings, create or upload signing keys, or publish builds unless the user explicitly asks.

## Pick the path

| Situation | Do |
|---|---|
| New app, or no flavors yet | [Workflow A](#workflow-a-new-setup) |
| Flavors or config already exist, in any shape | [Workflow B](#workflow-b-existing-project) |
| Add a URL, timeout or flag | [Change a setting](#change-a-setting) |
| A build stops on the red "misconfigured" screen | [Troubleshooting](#troubleshooting) |

## What is in this skill

| Path | Contents |
|---|---|
| `assets/template/lib/config/env/` | `AppEnvironment`, `EnvConfig` (URLs, timeouts, `LoggingConfig`), `FeatureFlags`, `env_<name>.dart`, `productionHosts`, the start-up guard |
| `assets/template/lib/config/flavor/` | `FlavorConfig` (name, IDs, native flavor names, Firebase project) and `flavor_<name>.dart` |
| `assets/template/lib/main_*.dart`, `main_common.dart` | Four entry points and the shared start-up |
| `assets/template/lib/app/` | `AppDependencies` composition root, `App` with providers and banner, error screen |
| `assets/template/lib/core/` | `ApiClient` (Dio, configured from `EnvConfig`), `AppLogger` and redaction |
| `assets/template/lib/features/status/` | Example service, repository, Cubit and screen showing the injection chain. Replace it. |
| `assets/template/test/` | Config invariants, guard, redaction and Cubit tests |
| `references/` | [android](references/android.md), [ios](references/ios.md), [firebase](references/firebase.md), [app-icons](references/app-icons.md), [dependency-injection](references/dependency-injection.md), [security](references/security.md), [running-and-ci](references/running-and-ci.md) |

## Workflow A: new setup

```text
- [ ] 1. Read pubspec.yaml: package name, SDK, state management, HTTP client
- [ ] 2. Copy the template and add dependencies
- [ ] 3. Fill in hosts, timeouts, names and IDs
- [ ] 4. Android flavors
- [ ] 5. iOS flavors
- [ ] 6. Icons, then Firebase if the app uses it
- [ ] 7. Verify
```

1. **Read the project first.** The template uses `flutter_bloc` and `dio`. If the project already uses another HTTP client or DI style, keep it: adapt `ApiClient` and `AppDependencies`, and keep the config, entry points and guard as they are.
2. **Copy** `assets/template/lib/` and `assets/template/test/` into the project, then:
   - Run `flutter pub add flutter_bloc dio`.
   - In `test/`, replace `package:my_app/` with the `name:` from `pubspec.yaml`.
   - Material import: the template uses `package:material_ui/material_ui.dart` (Flutter 3.47 and later). If the project still imports `package:flutter/material.dart`, change the two imports in `lib/app/app.dart` and `lib/features/status/presentation/status_screen.dart`.
   - Move any start-up code from `lib/main.dart` into `mainCommon`, then delete `lib/main.dart`, so nothing can run without an environment.
3. **Fill in the values.**
   - `env_<name>.dart`: real hosts (`https://`/`wss://`), timeouts, log levels, flags.
   - `productionHosts` in `env_prod.dart`: every production host, including aliases.
   - `flavor_<name>.dart`: app names, application and bundle IDs. Ask the user for real IDs; never invent production IDs.
4. **Android:** product flavors, per-flavor `strings.xml` names. See [references/android.md](references/android.md).
5. **iOS:** build configurations, shared schemes, per-configuration bundle ID, name, icon and Podfile. See [references/ios.md](references/ios.md). Without a Mac, hand the Xcode steps to the user.
6. **Icons and Firebase:** [references/app-icons.md](references/app-icons.md), then [references/firebase.md](references/firebase.md), with the user's Firebase project IDs.
7. **Verify** (below). In a git repository, commit after each step that passes. Push only when asked.

## Workflow B: existing project

1. **Inventory before changing.** Find every place config lives:

   ```bash
   grep -rnE "https?://|wss?://|String\.fromEnvironment|appFlavor|baseUrl|BASE_URL|dotenv" lib
   grep -nE "productFlavors|flavorDimensions|resValue|applicationId" android/app/build.gradle*
   ```

   Also look for config folders (`lib/configs/`, `assets/env/`), `.env` files and `--dart-define` use in scripts, CI and launch configs. List the existing iOS schemes.
2. **Propose a plan and get approval** before moving files, renaming flavors or changing IDs.
   - Map each existing environment to `sit`/`uat`/`preprod`/`prod`.
   - Keep existing native names that differ (for example `production`, `PreProd`) and list them in `nativeFlavorNames`. Renaming a native flavor can change app IDs, signing and Firebase wiring.
   - Never change a published app ID or bundle ID without the user's explicit approval.
3. **Report secrets.** Any secret found in Dart, JSON assets or native files: tell the user the file and line without repeating the value, remove it, and recommend rotating it ([references/security.md](references/security.md#secrets)).
4. **Migrate in small commits.**
   - First add `lib/config/` and the tests, filled with the current values.
   - Then switch the entry points to `mainCommon` with the guard.
   - Then move clients to `EnvConfig` injection.
   - Last, remove direct environment reads from widgets, one feature at a time.

## Change a setting

- **New config value:** add the field to `EnvConfig` (or `LoggingConfig`). The analyzer then flags all four `env_<name>.dart` files. Fill each one, and add a guard rule and a test if the value matters for security.
- **New feature flag:** add it to `FeatureFlags` and set it in all four environments. Widgets read it with `context.read<FeatureFlags>()` or get it through their Cubit; they never check `appFlavor` or the environment name.
- **New production host:** add it to `productionHosts` in the same change.
- **New environment:** add it to `AppEnvironment` and create its env, flavor and entry-point files, native flavor and test pair. Confirm with the user first, because this changes the release process.

## Dependency injection

`EnvConfig` goes to `ApiClient` and socket clients. Clients go to services, services to repositories, and repositories to Cubits and Blocs, all through constructors in `AppDependencies.create`. `App` exposes repositories with `RepositoryProvider` and `FeatureFlags` as a value. `FlavorConfig` feeds the app title, the banner and the Firebase check. Patterns, sockets, tests and get_it/Riverpod variants: [references/dependency-injection.md](references/dependency-injection.md).

This must print nothing, because only config, core and the composition root may touch `EnvConfig`:

```bash
grep -rnE "^[^/]*\b(EnvConfig|(sit|uat|preprod|prod)Env)\b" lib --include=*.dart | grep -vE "^lib/(config/|core/|main_|app/app_dependencies\.dart)"
```

## Verify

```bash
dart format --output=none --set-exit-if-changed lib test
flutter analyze
flutter test
flutter build apk --debug --flavor sit -t lib/main_sit.dart
```

Then build the other flavors the same way, and run the audit commands in [references/security.md](references/security.md#audit-commands).

- [ ] All four flavors install side by side, each with its own name and icon. On Android, `aapt2 dump badging <apk>` shows the package and label.
- [ ] SIT, UAT and PREPROD show the corner banner; PROD shows none.
- [ ] A deliberate mismatch shows the red configuration screen, for example `flutter run --flavor sit -t lib/main_prod.dart`.
- [ ] Each flavor's requests go to its own host, and its events to its own Firebase project.
- [ ] Release PROD build: no network logs.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| "built without a native flavor" | `--flavor` missing, or an IDE config without it. Pass `--flavor <env> -t lib/main_<env>.dart`, or see [running-and-ci.md](references/running-and-ci.md). |
| "native flavor X does not belong to the Y entry point" | `--flavor` and `-t` name different environments. On iOS from Xcode: run `flutter build ios --config-only --flavor <env> -t lib/main_<env>.dart` first. |
| "points at the production host" | A non-production `env_<name>.dart` uses a production URL. Fix the URL, never the guard. |
| "Gradle build failed to produce an .apk file" | The project has flavors but the command has no `--flavor`. Add it, or set `default-flavor: sit` under `flutter:` in `pubspec.yaml` (never `prod`). |
| Gradle error about `resValue` and `app_name` | AGP 9 rejects `resValue` app names. Use per-flavor `strings.xml` ([android.md](references/android.md#app-names)). |
| "The Xcode project does not define custom schemes" | Create the schemes and tick **Shared** ([ios.md](references/ios.md#2-schemes)). |
| iOS build uses `Debug`, not `Debug-sit` | The configuration suffix isn't lower case, or the scheme's Run action uses the wrong configuration. |
| Wrong app name or icon on one flavor | That flavor's `strings.xml`, mipmaps or `ASSETCATALOG_COMPILER_APPICON_NAME` is missing. |
| Events in the wrong Firebase project | Wrong `google-services.json` or plist for that flavor. The `firebaseProjectId` check catches the Dart side ([firebase.md](references/firebase.md#3-check)). |
| `package:flutter/material.dart` deprecation info | Flutter 3.47+: switch to `package:material_ui/material_ui.dart`. |
