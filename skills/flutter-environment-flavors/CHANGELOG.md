# Changelog

All notable changes to this skill are documented here.

## [1.0.0] - 2026-12-23

First release.

- **Four environments.** SIT, UAT, PREPROD and PROD as typed `EnvConfig` files under `lib/config/env/`. They hold API and WebSocket URLs, timeouts, logging and feature flags, plus a `productionHosts` list.
- **Flavor configs.** `FlavorConfig` files under `lib/config/flavor/` hold the app name, application and bundle IDs, native flavor names and the Firebase project.
- **Entry points.** `main_sit.dart`, `main_uat.dart`, `main_preprod.dart` and `main_prod.dart` share `mainCommon()`.
- **Start-up guard.** Runs in every build mode. It stops a build when the native flavor (`appFlavor`) doesn't match the Dart environment, a non-production build points at a production host, a URL isn't `https://` or `wss://`, or production logging or debug tools are switched on. A failed check shows a configuration error screen instead of a blank app.
- **Constructor injection.** The `AppDependencies` composition root passes `EnvConfig` to `ApiClient` (Dio), and the chain continues from services to repositories to Cubits. Widgets get `FeatureFlags`, never `EnvConfig`.
- **Logging.** `AppLogger` filters by level. Network logs never include headers or query strings, and JSON bodies are redacted.
- **Tests.** Config invariants (unique IDs, production hosts, lower-case names), the guard, redaction and constructor-injected Cubits.
- **Native setup references.**
  - Android: product flavors and per-flavor `strings.xml` names, since AGP 9 rejects `resValue` names.
  - iOS: lower-case build configurations, shared schemes, per-configuration bundle ID, name and icon, the Podfile, and Xcode entry points.
  - App icons, and per-flavor Firebase with a project ID check.
- **Other references.** Dependency injection, security (secrets, TLS, isolating test builds, logging, audit commands), and running, IDE and CI setup.
