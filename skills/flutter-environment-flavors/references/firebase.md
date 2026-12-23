# Firebase per environment

Give each environment its own Firebase project (for example `myapp-sit`, `myapp-uat`, `myapp-preprod`, `myapp-prod`). Then test analytics, crashes, push tokens and data never mix with production.

`flutterfire configure` signs in with the user's Google account and registers apps in their Firebase projects.

- Run it only when the user asks, with project IDs they give you. Never guess a project ID.
- Never point a non-production flavor at the production project.

## Contents

- [1. Generate the files](#1-generate-the-files)
- [2. Initialise from FlavorConfig](#2-initialise-from-flavorconfig)
- [3. Check](#3-check)

## 1. Generate the files

The FlutterFire CLI README says to run `flutterfire configure` once for every configuration. For iOS, that means each build configuration of a flavor. For `sit`:

```bash
flutterfire configure \
  --project=myapp-sit \
  --platforms=android,ios \
  --android-package-name=com.example.myapp.sit \
  --android-out=android/app/src/sit/google-services.json \
  --ios-bundle-id=com.example.myapp.sit \
  --ios-build-config=Debug-sit \
  --ios-out=ios/flavors/sit/GoogleService-Info.plist \
  --out=lib/config/flavor/firebase/firebase_options_sit.dart \
  --yes
```

Run the same command again with `--ios-build-config=Profile-sit` and `--ios-build-config=Release-sit`. Then repeat all three for `uat`, `preprod` and `prod`, each with its own project and IDs.

What the CLI writes:

| Output | Notes |
|---|---|
| `android/app/src/<flavor>/google-services.json` | The Google services Gradle plugin picks the file from the flavor's source set. |
| `ios/flavors/<flavor>/GoogleService-Info.plist` | With `--ios-build-config`, the CLI adds a build phase that copies the right file for each configuration, and removes the file from Copy Bundle Resources. |
| `lib/config/flavor/firebase/firebase_options_<flavor>.dart` | Exposes `DefaultFirebaseOptions.currentPlatform` for that project. |
| `firebase.json` | The CLI's record of each configuration. Commit it so a later `flutterfire configure` updates the right files. |

Firebase describes these files as "unique, but non-secret identifiers". Its API-keys page says Firebase API keys "do not need to be treated as secrets" when they are restricted to Firebase services. Data is protected by Security Rules and App Check, not by hiding the keys. Committing the files is normal. Other secrets still never go in the app; see [security.md](security.md).

## 2. Initialise from FlavorConfig

Add the options to `FlavorConfig` (`flutter pub add firebase_core`):

```dart
// lib/config/flavor/flavor_config.dart
import 'package:firebase_core/firebase_core.dart';

// In the constructor: this.firebaseOptions,

  /// Returns this flavor's Firebase options, or null when the app has no
  /// Firebase.
  final FirebaseOptions Function()? firebaseOptions;
```

Each flavor file imports only its own options, so a SIT build doesn't even contain the production options:

```dart
// lib/config/flavor/flavor_sit.dart
import 'package:firebase_core/firebase_core.dart';

import '../env/app_environment.dart';
import 'firebase/firebase_options_sit.dart';
import 'flavor_config.dart';

FirebaseOptions _firebaseOptions() => DefaultFirebaseOptions.currentPlatform;

const FlavorConfig sitFlavor = FlavorConfig(
  environment: AppEnvironment.sit,
  appName: 'My App SIT',
  androidApplicationId: 'com.example.myapp.sit',
  iosBundleId: 'com.example.myapp.sit',
  nativeFlavorNames: {'sit'},
  firebaseProjectId: 'myapp-sit',
  firebaseOptions: _firebaseOptions,
);
```

Initialise once in `mainCommon`, inside the same `try` as the start-up guard, so a wrong project shows the configuration error screen:

```dart
// lib/config/flavor/firebase_setup.dart
import 'package:firebase_core/firebase_core.dart';

import '../env/env_guard.dart';
import 'flavor_config.dart';

Future<void> initializeFirebase(FlavorConfig flavor) async {
  final options = flavor.firebaseOptions;
  if (options == null) return;

  final app = await Firebase.initializeApp(options: options());
  if (app.options.projectId != flavor.firebaseProjectId) {
    throw ConfigurationError(
      'Firebase project "${app.options.projectId}" does not belong to the '
      '${flavor.environment.name} flavor (expected '
      '"${flavor.firebaseProjectId}").',
    );
  }
}
```

```dart
// lib/main_common.dart
  try {
    validateConfiguration(env: env, flavor: flavor, nativeFlavor: appFlavor);
    await initializeFirebase(flavor);
  } on ConfigurationError catch (error) {
    runApp(ConfigurationErrorApp(message: error.message));
    rethrow;
  }
```

Then initialise Crashlytics, Analytics and Messaging after this point. Drive them from `FeatureFlags` (for example `enableAnalytics`), not from checks on the environment name.

## 3. Check

- [ ] `flutter test` passes. It asserts that the four `firebaseProjectId` values are unique.
- [ ] Each flavor's `google-services.json` contains its own `project_id` and package name. Check with `grep -n "project_id\|package_name" android/app/src/*/google-services.json`.
- [ ] Each plist's `PROJECT_ID` and `BUNDLE_ID` match its flavor.
- [ ] Run each flavor once. Events appear in that flavor's Firebase project only.
- [ ] If `initializeApp` reports a duplicate app, the native file and the Dart options are probably from different projects. Re-run `flutterfire configure` for that flavor.
