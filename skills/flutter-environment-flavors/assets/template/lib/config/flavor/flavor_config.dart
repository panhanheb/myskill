import 'package:flutter/foundation.dart';

import '../env/app_environment.dart';

/// App identity for one flavor. These values mirror the native setup
/// (Android productFlavors, iOS build configurations); the native files stay
/// the source of truth for what gets installed.
@immutable
final class FlavorConfig {
  const FlavorConfig({
    required this.environment,
    required this.appName,
    required this.androidApplicationId,
    required this.iosBundleId,
    required this.nativeFlavorNames,
    this.firebaseProjectId,
  });

  final AppEnvironment environment;

  /// Display name. Must match `app_name` in
  /// `android/app/src/<flavor>/res/values/strings.xml` and `APP_DISPLAY_NAME`
  /// in the iOS build configurations.
  final String appName;

  final String androidApplicationId;
  final String iosBundleId;

  /// Lower-case names the native build may report through `appFlavor`:
  /// the Android product flavor and the iOS scheme. Usually just
  /// `{environment.name}`; list both when an older project uses different
  /// names, for example `{'prod', 'production'}`.
  final Set<String> nativeFlavorNames;

  /// Firebase project ID for this flavor, or null when the app has no
  /// Firebase. When set, start-up compares it with the initialised app.
  final String? firebaseProjectId;

  /// Corner banner text for non-production builds, null in production.
  String? get bannerLabel =>
      environment.isProduction ? null : environment.label;
}
