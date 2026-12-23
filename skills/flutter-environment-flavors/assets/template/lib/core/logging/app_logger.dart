import 'dart:developer' as developer;

import '../../config/env/env_config.dart';

/// App-wide logger, filtered by the environment's [LoggingConfig].
///
/// Writes through `dart:developer`, which reaches the IDE console and DevTools
/// but not the device log of a release build. Report production errors
/// through crash reporting instead of logs.
///
/// Never pass tokens, passwords, OTPs or personal data in a message. Use
/// [redactSensitive] before logging a payload.
final class AppLogger {
  const AppLogger(this._config);

  final LoggingConfig _config;

  bool isEnabled(LogLevel level) =>
      level != LogLevel.off && level.index >= _config.level.index;

  void verbose(String message) => _write(LogLevel.verbose, message);
  void debug(String message) => _write(LogLevel.debug, message);
  void info(String message) => _write(LogLevel.info, message);

  void warning(String message, [Object? error, StackTrace? stackTrace]) =>
      _write(LogLevel.warning, message, error, stackTrace);

  void error(String message, [Object? error, StackTrace? stackTrace]) =>
      _write(LogLevel.error, message, error, stackTrace);

  void _write(
    LogLevel level,
    String message, [
    Object? error,
    StackTrace? stackTrace,
  ]) {
    if (!isEnabled(level)) return;
    developer.log(
      message,
      name: 'app',
      level: _severity[level]!,
      error: error,
      stackTrace: stackTrace,
    );
  }

  /// Same numbers as `package:logging` levels, so DevTools can filter them.
  static const Map<LogLevel, int> _severity = {
    LogLevel.verbose: 300,
    LogLevel.debug: 500,
    LogLevel.info: 800,
    LogLevel.warning: 900,
    LogLevel.error: 1000,
    LogLevel.off: 2000,
  };
}

const String _redacted = '***';

/// Keys that are redacted wherever they appear in the name.
const List<String> _sensitiveKeyParts = [
  'password',
  'passcode',
  'token',
  'secret',
  'authorization',
  'cookie',
  'apikey',
  'credential',
  'signature',
];

/// Short keys that are redacted only on an exact match, so that names such as
/// `shipping` or `opinion` are kept.
const Set<String> _sensitiveKeys = {'pin', 'otp', 'cvv', 'cvc'};

/// Returns a copy of an HTTP body that is safe to log.
///
/// In JSON maps and lists, values under sensitive keys become `***`. A body
/// that is a plain string is only summarised, because it may be form-encoded
/// credentials. Any other body type is reduced to its type name.
Object? redactSensitive(Object? body) {
  if (body is String) return '<${body.length} characters>';
  return _redactJson(body);
}

Object? _redactJson(Object? value) {
  if (value is Map) {
    return {
      for (final entry in value.entries)
        '${entry.key}': _isSensitiveKey('${entry.key}')
            ? _redacted
            : _redactJson(entry.value),
    };
  }
  if (value is List) {
    return [for (final item in value) _redactJson(item)];
  }
  if (value == null || value is String || value is num || value is bool) {
    return value;
  }
  return '<${value.runtimeType}>';
}

bool _isSensitiveKey(String key) {
  final normalized = key.toLowerCase().replaceAll(RegExp('[^a-z0-9]'), '');
  return _sensitiveKeys.contains(normalized) ||
      _sensitiveKeyParts.any(normalized.contains);
}
