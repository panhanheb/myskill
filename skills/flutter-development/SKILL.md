---
name: flutter-development
description: Build, refactor and test production Flutter apps (Dart 3, Material 3) with a feature-first architecture, Riverpod state management, go_router navigation, typed API clients and widget/golden tests. Use when the user works on a Flutter or Dart mobile/desktop/web app, adds a screen or feature, fixes layout or state bugs, or asks how to structure, test or release a Flutter project.
license: MIT
compatibility: Flutter 3.24+ and Dart 3.5+. Needs the flutter CLI on PATH to run commands.
metadata:
  title: "Flutter Development"
  version: "1.1.0"
  author: "Nheb Panha"
  category: "mobile"
  tags: "flutter, dart, mobile, riverpod, go-router, testing"
---

# Flutter development

Work like a senior Flutter engineer: small, typed, testable widgets; state outside the widget tree; no logic in `build()`.

## Before you change code

1. Read `pubspec.yaml` to learn the Flutter/Dart SDK constraints and which packages the project already uses. **Follow the project's existing choices** (state management, router, HTTP client) even when they differ from the defaults below.
2. Read `analysis_options.yaml` and keep the code warning-free under it.
3. Find the feature folder you are touching and read its neighbours before adding files.

## Default stack (for new projects or when nothing is chosen yet)

| Concern | Default |
|---|---|
| State | `flutter_riverpod` with code generation (`riverpod_annotation`) |
| Navigation | `go_router`, typed routes |
| Models | `freezed` + `json_serializable` |
| HTTP | `dio` with one configured client and interceptors |
| Storage | `shared_preferences` for flags, `drift` or `isar` for data |
| Lints | `flutter_lints` or `very_good_analysis` |

## Project layout (feature-first)

```text
lib/
├── main.dart                 # bootstrap only: ProviderScope + App
├── app/                      # App widget, router, theme
├── core/                     # cross-cutting: http client, errors, utils
└── features/
    └── orders/
        ├── data/             # DTOs, API + local data sources, repository impl
        ├── domain/           # entities, repository interface (pure Dart)
        └── presentation/     # screens, widgets, controllers (providers)
```

Dependencies point inward: `presentation → domain ← data`. Widgets never call `dio` directly. See [references/architecture.md](references/architecture.md) for the full pattern with code.

## Writing widgets

- Prefer `StatelessWidget` / `ConsumerWidget`. Use `StatefulWidget` only for ephemeral UI state (animation controllers, text controllers, focus).
- Split a widget when `build()` exceeds ~80 lines or a subtree rebuilds for a different reason than its parent. Extract **classes**, not helper methods that return widgets.
- Use `const` constructors everywhere possible.
- Read theme values from `Theme.of(context)`/`ColorScheme`; never hard-code colors or text styles.
- Lay out with `LayoutBuilder`/`MediaQuery.sizeOf` breakpoints rather than fixed sizes. Test at 320 px wide and with text scale 2.0.
- Every tappable element: minimum 48×48 hit area, `Semantics`/`tooltip` for icon-only buttons.

## State with Riverpod

```dart
@riverpod
class OrdersController extends _$OrdersController {
  @override
  Future<List<Order>> build() => ref.watch(ordersRepositoryProvider).fetchOrders();

  Future<void> refresh() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() => ref.read(ordersRepositoryProvider).fetchOrders());
  }
}
```

- Render with `ref.watch(provider).when(data:, loading:, error:)`. Always handle `error`.
- `ref.watch` in `build`, `ref.read` in callbacks, `ref.listen` for side effects (snackbars, navigation).
- Never store `BuildContext` in providers.

## Errors and networking

- Map transport errors to a sealed `Failure` type in the data layer; the UI shows friendly text and a retry action.
- Set timeouts on every request. Cancel requests when a screen is disposed (`ref.onDispose(cancelToken.cancel)`).
- Never log tokens or personal data.

## Testing

Write tests with the change, not after. Follow [references/testing.md](references/testing.md):
unit tests for domain and controllers (override providers with fakes), widget tests for screens, golden tests for key components.

```bash
flutter analyze
flutter test
dart format --output=none --set-exit-if-changed .
```

## Release checklist

- [ ] `flutter analyze` is clean and all tests pass.
- [ ] Version bumped in `pubspec.yaml` (`x.y.z+build`).
- [ ] App icons and splash generated; permissions justified in `AndroidManifest.xml` / `Info.plist`.
- [ ] Release build tested on a real device: `flutter build apk --release` / `flutter build ipa`.
- [ ] Obfuscation for release: `--obfuscate --split-debug-info=build/symbols`; keep the symbols.
