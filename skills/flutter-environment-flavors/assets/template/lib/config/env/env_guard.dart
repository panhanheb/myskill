import '../flavor/flavor_config.dart';
import 'env_config.dart';
import 'env_prod.dart';

/// Thrown before `runApp` when the build is misconfigured.
final class ConfigurationError extends Error {
  ConfigurationError(this.message);

  final String message;

  @override
  String toString() => 'ConfigurationError: $message';
}

/// Stops start-up when the Dart configuration and the native build disagree,
/// or when a non-production build could reach production.
///
/// Pass `appFlavor` from `package:flutter/services.dart` as [nativeFlavor]:
/// the Android product flavor or iOS scheme the binary was built with. It is
/// null when the build had no flavor.
///
/// Runs in every build mode on purpose. Do not wrap it in `assert` or
/// `kDebugMode`: a misconfigured release build is the case it exists for.
void validateConfiguration({
  required EnvConfig env,
  required FlavorConfig flavor,
  required String? nativeFlavor,
}) {
  final problems = configurationProblems(
    env: env,
    flavor: flavor,
    nativeFlavor: nativeFlavor,
  );
  if (problems.isNotEmpty) {
    throw ConfigurationError(problems.join('\n'));
  }
}

/// The checks behind [validateConfiguration], returned as messages so tests
/// can assert on them.
List<String> configurationProblems({
  required EnvConfig env,
  required FlavorConfig flavor,
  required String? nativeFlavor,
}) {
  final problems = <String>[];
  final name = env.environment.name;

  if (flavor.environment != env.environment) {
    problems.add(
      'FlavorConfig is for ${flavor.environment.name} but EnvConfig is for '
      '$name. Check the main_$name.dart entry point.',
    );
  }

  if (nativeFlavor == null) {
    problems.add(
      'The app was built without a native flavor. Build with '
      '--flavor $name -t lib/main_$name.dart.',
    );
  } else if (!flavor.nativeFlavorNames.contains(nativeFlavor.toLowerCase())) {
    problems.add(
      'The native flavor "$nativeFlavor" does not belong to the $name entry '
      'point (expected one of ${flavor.nativeFlavorNames.join(', ')}).',
    );
  }

  final urls = <(String, String, String)>[
    ('apiBaseUrl', env.apiBaseUrl, 'https'),
    ('webSocketUrl', env.webSocketUrl, 'wss'),
  ];
  for (final (field, url, scheme) in urls) {
    final uri = Uri.tryParse(url);
    if (uri == null || uri.host.isEmpty) {
      problems.add('$name $field "$url" is not an absolute URL.');
      continue;
    }
    if (uri.scheme != scheme) {
      problems.add('$name $field must use $scheme://, not ${uri.scheme}://.');
    }
    if (!env.environment.isProduction &&
        productionHosts.contains(uri.host.toLowerCase())) {
      problems.add(
        '$name $field points at the production host ${uri.host}. '
        'Non-production builds must not reach production.',
      );
    }
  }

  final timeouts = <(String, Duration)>[
    ('connectTimeout', env.connectTimeout),
    ('receiveTimeout', env.receiveTimeout),
    ('sendTimeout', env.sendTimeout),
  ];
  for (final (field, timeout) in timeouts) {
    if (timeout <= Duration.zero) {
      problems.add('$name $field must be greater than zero.');
    }
  }

  if (env.environment.isProduction) {
    if (env.logging.logNetworkBodies) {
      problems.add('Production must not log network bodies.');
    }
    if (env.logging.level.index < LogLevel.warning.index) {
      problems.add('Production must log at warning level or above.');
    }
    if (env.features.enableDebugTools) {
      problems.add('Production must not enable debug tools.');
    }
  }

  return problems;
}
