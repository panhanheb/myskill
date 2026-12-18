---
name: red-ant-express
description: Maintain the Red Ant Express customer mobile app in this Flutter repository. Use for app-specific screens, state, APIs, environment flavors, localization, maps, orders, chat, calls, or native Android and iOS behavior.
license: MIT
metadata:
  title: "Red Ant Express Flutter App"
  version: "1.0.0"
  category: "mobile"
  tags: "red-ant-express, flutter, dart, bloc, android, ios"
---

# Red Ant Express app

Use this skill when editing the `tt-redantexpress` customer app. It is a Flutter and Dart application; follow the code already in the feature you are changing instead of imposing a new architecture.

## Learn the local structure

- `lib/main.dart` contains shared startup and `mainCommon`. Flavor entrypoints are `lib/main_sit.dart`, `lib/main_uat.dart`, `lib/main_preprod.dart`, and `lib/main_prod.dart`; keep shared initialization there rather than duplicating it in an entrypoint.
- `lib/views/` contains screens and widgets. `lib/logic/bloc/` and `lib/logic/cubit/` contain BLoC/Cubit state. `lib/data/models/` and `lib/data/service/` contain data types and service code. `lib/utils/` holds cross-cutting app and platform integrations; `lib/routes/config_router.dart` wraps the app's Navigator transitions.
- The app uses `flutter_bloc` and also has existing GetX and direct Navigator usage. Inspect adjacent screens before choosing a state or navigation pattern; do not introduce another state-management or routing package for a local change.
- English and Khmer strings live under `lib/languages/`. Reuse the language maps when changing user-facing text.
- `packages/voice_message_player/` is a local package. Check its source before changing behavior supplied by that dependency.

## Environments and native flavors

- `lib/configs/environment.dart` maps `Environment` values to JSON files under `lib/configs/`; `ConfigReader.initialize` loads the selected file. Use `ConfigReader` for environment-dependent values instead of hardcoding an API host or socket endpoint.
- Environment JSON contains deployment configuration and keys. Do not paste its values into documentation, logs, examples, or generated files; refer to key names or file paths only.
- Keep each entrypoint's `Environment` consistent with its flavor. Android Gradle declares `sit`, `uat`, `preprod`, and `production`; iOS schemes are `SIT`, `UAT`, `PreProd`, and `Prod`. The root README has inconsistent flavor labels across its Android/iOS instructions, so confirm the native flavor or scheme and entrypoint before running or building.
- The README documents Flutter 3.47.5. Check the installed Flutter version and `pubspec.yaml` SDK constraints if a toolchain issue arises.

## APIs and state changes

- Follow neighboring code for whether a request belongs in a Bloc/Cubit, data service, or utility. The shared HTTP code is in `lib/data/service/dio_client.dart` and `lib/data/service/app_services.dart`; inspect `AppService` call sites for request and `Either` result handling before changing API behavior.
- Find endpoint declarations and current call sites before changing a route, request body, or response model. Update related models and UI state together when the API shape changes.
- For notifications, deep links, audio calls, maps, and permissions, trace the Dart flow and the corresponding native Android/iOS integration. Background and locked-device behavior may run outside the visible Flutter screen.
- Treat docs as navigation aids, not proof that paths or behavior are current. In particular, verify every referenced path in `docs/CALL_FLOW_AND_FILE_MAP.md` against this repository before relying on its call-flow details.

## Checks when requested

- Use `flutter analyze` for static analysis and `flutter test <path>` for a focused test file. Existing tests are under `test/` and use `flutter_test`.
- For flavor work, verify the selected entrypoint and native flavor/scheme together. Avoid release builds unless the user requests them.