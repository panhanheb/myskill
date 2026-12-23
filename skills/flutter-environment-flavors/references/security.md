# Security

## Contents

- [Secrets](#secrets)
- [TLS](#tls)
- [Keeping test builds off production](#keeping-test-builds-off-production)
- [Logging](#logging)
- [Release builds](#release-builds)
- [Audit commands](#audit-commands)

## Secrets

Anything in Dart code, assets, `--dart-define`/`--dart-define-from-file` values or native config files is compiled into the app. Anyone with the binary can extract it. `--dart-define` keeps a value out of git, not out of the app.

| May ship in the app | Never ships in the app, and never committed |
|---|---|
| API and WebSocket base URLs | Private keys, certificates' private halves |
| Timeouts, log levels, feature flags | OAuth client secrets, server API keys, service-account JSON |
| Firebase options and `google-services.json`/`GoogleService-Info.plist` (Firebase calls them non-secret identifiers) | Database or admin passwords, webhook secrets |
| Public keys, public client IDs | Signing keystores and passwords, App Store Connect keys, `.p8`/`.p12` files |
| | Access or refresh tokens, test-account passwords |

If a feature needs a secret, the backend holds it and the app calls the backend with the user's session.

If you find a secret in the code:

- Don't repeat its value anywhere: not in chat, commits, logs or docs.
- Tell the user the file and line, and remove it from the code.
- Tell the user to rotate it. It is still in the git history and in every build already shipped.

Keep these out of git (`.gitignore`): `android/key.properties`, `*.jks`, `*.keystore`, `*.p8`, `*.p12`, `*.mobileprovision`, and any `.env` files used for local tooling.

## TLS

Never disable certificate validation, in any environment:

- no `badCertificateCallback` that returns `true` (on `HttpClient`, or in Dio's `IOHttpClientAdapter(createHttpClient: ...)`)
- no `HttpOverrides.global` that trusts every certificate
- no `NSAllowsArbitraryLoads` in `Info.plist`
- no `cleartextTrafficPermitted="true"` in Android's network security config

The start-up guard also rejects `http://` and `ws://` URLs.

If a SIT server uses a private certificate authority:

- **Android:** trust that CA in a `<debug-overrides>` block of `network_security_config.xml`, which applies only to debuggable builds.
- **iOS:** install the CA profile on the test devices.
- Either way, the better fix is a publicly trusted certificate on the server. Never "fix" it in Dart.

Certificate pinning is optional. If you add it, plan how the pins get rotated before the server certificate changes.

## Keeping test builds off production

Several layers stop a SIT, UAT or PREPROD build from talking to production:

1. `productionHosts` in `env_prod.dart` lists every production host. Include aliases and any CDN or upload host the app calls directly.
2. The start-up guard refuses to start a non-production build whose API or socket URL uses one of those hosts.
3. `test/config/env_config_test.dart` fails CI if a non-production file names a production host, or if two flavors share an app ID, bundle ID or Firebase project.
4. Separate application IDs, bundle IDs and Firebase projects keep test data, push tokens and analytics apart.

If the user wants PREPROD to use production data, that is a deliberate decision for them, not a workaround for you. Don't weaken the guard, edit `productionHosts` or change the tests to make it pass without that explicit decision.

## Logging

- Production: level `warning` or above, no network logging, no bodies, no debug tools. The guard enforces this.
- Never log headers, cookies, tokens, OTPs, passwords, full URLs with query strings, or personal data.
- `ApiClient` logs method, path and status only. With `logNetworkBodies`, it logs JSON bodies through `redactSensitive`. Add the app's own sensitive field names to `_sensitiveKeyParts` or `_sensitiveKeys` in `app_logger.dart`.
- Use `AppLogger`, not `print` or `debugPrint`. Their output can reach the device log in release builds.
- Don't attach request or response bodies to crash reports.

## Release builds

- Build release binaries with `--obfuscate --split-debug-info=build/symbols/<flavor>`. Keep the symbols private, and upload them only to the crash-reporting service.
- Signing keys, store uploads and publishing belong to the user. Don't create, move or upload signing material, and don't publish to Google Play, TestFlight or the App Store, unless the user explicitly asks.

## Audit commands

Run from the project root. Each should print nothing, or only lines you have reviewed:

```bash
# TLS bypasses
grep -rnE "badCertificateCallback|HttpOverrides\.global|NSAllowsArbitraryLoads|cleartextTrafficPermitted=\"true\"" lib android/app/src ios/Runner
# Plain-text endpoints in Dart
grep -rnE "['\"](http|ws)://" lib
# Logging that bypasses AppLogger
grep -rnE "\b(print|debugPrint)\(" lib
# Likely secrets in code or config
grep -rniE "(client_secret|private_key|secret_key|password|BEGIN [A-Z ]*PRIVATE KEY)" lib android/app/src ios/Runner --include=*.dart --include=*.xml --include=*.plist --include=*.json
```
