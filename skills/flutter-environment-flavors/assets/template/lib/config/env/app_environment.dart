/// The four deployment environments.
///
/// Each value's [name] is also the native flavor name: the Android product
/// flavor, the iOS scheme, the `--flavor` value and the `main_<name>.dart`
/// entry point.
enum AppEnvironment {
  sit('SIT'),
  uat('UAT'),
  preprod('PREPROD'),
  prod('PROD');

  const AppEnvironment(this.label);

  /// Short upper-case label for banners and log lines.
  final String label;

  bool get isProduction => this == AppEnvironment.prod;
}
