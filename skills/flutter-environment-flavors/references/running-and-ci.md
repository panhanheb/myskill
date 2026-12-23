# Running, IDEs and CI

## Contents

- [Commands](#commands)
- [Default flavor](#default-flavor)
- [VS Code](#vs-code)
- [Android Studio](#android-studio)
- [Xcode](#xcode)
- [GitHub Actions](#github-actions)

## Commands

Always pass `--flavor` and `-t` together, for the same environment:

| Task | Command |
|---|---|
| Run SIT | `flutter run --flavor sit -t lib/main_sit.dart` |
| Run UAT in release mode | `flutter run --release --flavor uat -t lib/main_uat.dart` |
| Android test build | `flutter build apk --flavor preprod -t lib/main_preprod.dart` |
| Play Store bundle | `flutter build appbundle --flavor prod -t lib/main_prod.dart --obfuscate --split-debug-info=build/symbols/prod` |
| iOS archive | `flutter build ipa --flavor prod -t lib/main_prod.dart --obfuscate --split-debug-info=build/symbols/prod` |

## Default flavor

To make `flutter run` work without `--flavor`, set a default in `pubspec.yaml`:

```yaml
flutter:
  default-flavor: sit
```

- `-t` is still needed, because there is no `lib/main.dart`.
- Never make `prod` the default.

## VS Code

`.vscode/launch.json`. `toolArgs` go to the `flutter` tool; `args` would go to `main()`:

```json
{
  "version": "0.2.0",
  "configurations": [
    { "name": "SIT", "type": "dart", "request": "launch", "program": "lib/main_sit.dart", "toolArgs": ["--flavor", "sit"] },
    { "name": "UAT", "type": "dart", "request": "launch", "program": "lib/main_uat.dart", "toolArgs": ["--flavor", "uat"] },
    { "name": "PREPROD", "type": "dart", "request": "launch", "program": "lib/main_preprod.dart", "toolArgs": ["--flavor", "preprod"] },
    { "name": "PROD (release)", "type": "dart", "request": "launch", "program": "lib/main_prod.dart", "toolArgs": ["--flavor", "prod"], "flutterMode": "release" }
  ]
}
```

## Android Studio

Create one Flutter run configuration per environment (**Run > Edit Configurations > + > Flutter**). Set the **Dart entrypoint** to `lib/main_<env>.dart` and the **Build flavor** to the same environment.

## Xcode

Choose the scheme, then **Product > Run**. First make sure the Dart entry point matches the scheme:

```bash
flutter build ios --config-only --flavor sit -t lib/main_sit.dart
```

See [ios.md](ios.md#5-running-from-xcode).

## GitHub Actions

Checks on every pull request, plus a debug build of each Android flavor without signing secrets. Copy to `.github/workflows/flutter.yml` and set the Flutter version the project uses. Pin third-party actions to a commit SHA if the repository's policy requires it.

```yaml
name: flutter

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: subosito/flutter-action@v2
        with:
          channel: stable
          flutter-version: 3.50.2
          cache: true
      - run: flutter pub get
      - run: dart format --output=none --set-exit-if-changed lib test
      - run: flutter analyze
      - run: flutter test

  android:
    needs: check
    runs-on: ubuntu-latest
    strategy:
      matrix:
        flavor: [sit, uat, preprod, prod]
    steps:
      - uses: actions/checkout@v5
      - uses: subosito/flutter-action@v2
        with:
          channel: stable
          flutter-version: 3.50.2
          cache: true
      - run: flutter build apk --debug --flavor ${{ matrix.flavor }} -t lib/main_${{ matrix.flavor }}.dart
```

- Release signing and store uploads need secrets (a keystore, App Store Connect keys). Add them only when the user asks, through the repository's encrypted secrets.
- Never echo secrets in a step.
