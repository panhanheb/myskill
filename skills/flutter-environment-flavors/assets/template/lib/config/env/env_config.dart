import 'package:flutter/foundation.dart';

import 'app_environment.dart';
import 'feature_flags.dart';

export 'feature_flags.dart';

/// Log levels in increasing severity. [off] disables logging.
enum LogLevel { verbose, debug, info, warning, error, off }

@immutable
final class LoggingConfig {
  const LoggingConfig({
    required this.level,
    required this.logNetwork,
    required this.logNetworkBodies,
  });

  /// Messages below this level are dropped.
  final LogLevel level;

  /// Log method, path and status of each HTTP request. Never headers or
  /// query strings.
  final bool logNetwork;

  /// Also log JSON bodies, with sensitive fields redacted. Never in production.
  final bool logNetworkBodies;
}

/// Non-secret settings for one environment.
///
/// Everything here is compiled into the app and can be read by anyone who has
/// the binary. Never put passwords, private keys, client secrets, signing
/// material or tokens in this class or in the files that create it.
@immutable
final class EnvConfig {
  const EnvConfig({
    required this.environment,
    required this.apiBaseUrl,
    required this.webSocketUrl,
    required this.connectTimeout,
    required this.receiveTimeout,
    required this.sendTimeout,
    required this.logging,
    required this.features,
  });

  final AppEnvironment environment;

  /// HTTPS base URL of the REST API, without a trailing slash.
  final String apiBaseUrl;

  /// WSS URL of the realtime socket.
  final String webSocketUrl;

  final Duration connectTimeout;
  final Duration receiveTimeout;
  final Duration sendTimeout;

  final LoggingConfig logging;
  final FeatureFlags features;

  Uri get apiBaseUri => Uri.parse(apiBaseUrl);
  Uri get webSocketUri => Uri.parse(webSocketUrl);
}
