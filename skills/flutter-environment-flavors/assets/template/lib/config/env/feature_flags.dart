import 'package:flutter/foundation.dart';

/// Environment-specific feature flags. The widget tree receives this object;
/// it never receives the EnvConfig it comes from.
@immutable
final class FeatureFlags {
  const FeatureFlags({
    required this.showEnvironmentBanner,
    required this.enableDebugTools,
    required this.enableAnalytics,
  });

  /// Show the SIT/UAT/PREPROD corner banner. Ignored in production.
  final bool showEnvironmentBanner;

  /// In-app debug menus, environment info screens and similar tooling.
  final bool enableDebugTools;

  final bool enableAnalytics;
}
