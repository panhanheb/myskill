// Replace `my_app` with the `name:` from pubspec.yaml.
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/config/env/app_environment.dart';
import 'package:my_app/config/env/env_config.dart';
import 'package:my_app/config/env/env_guard.dart';
import 'package:my_app/config/env/env_preprod.dart';
import 'package:my_app/config/env/env_prod.dart';
import 'package:my_app/config/env/env_sit.dart';
import 'package:my_app/config/env/env_uat.dart';
import 'package:my_app/config/flavor/flavor_config.dart';
import 'package:my_app/config/flavor/flavor_preprod.dart';
import 'package:my_app/config/flavor/flavor_prod.dart';
import 'package:my_app/config/flavor/flavor_sit.dart';
import 'package:my_app/config/flavor/flavor_uat.dart';

const List<(EnvConfig, FlavorConfig)> pairs = [
  (sitEnv, sitFlavor),
  (uatEnv, uatFlavor),
  (preprodEnv, preprodFlavor),
  (prodEnv, prodFlavor),
];

EnvConfig sitWith({String? apiBaseUrl, String? webSocketUrl}) => EnvConfig(
  environment: AppEnvironment.sit,
  apiBaseUrl: apiBaseUrl ?? sitEnv.apiBaseUrl,
  webSocketUrl: webSocketUrl ?? sitEnv.webSocketUrl,
  connectTimeout: sitEnv.connectTimeout,
  receiveTimeout: sitEnv.receiveTimeout,
  sendTimeout: sitEnv.sendTimeout,
  logging: sitEnv.logging,
  features: sitEnv.features,
);

void main() {
  group('configured environments', () {
    test('cover every AppEnvironment exactly once', () {
      expect(
        pairs.map((pair) => pair.$1.environment).toList(),
        AppEnvironment.values,
      );
    });

    for (final (env, flavor) in pairs) {
      test('${env.environment.name} passes the start-up checks', () {
        expect(
          configurationProblems(
            env: env,
            flavor: flavor,
            nativeFlavor: flavor.nativeFlavorNames.first,
          ),
          isEmpty,
        );
      });
    }

    test('native flavor names are lower case', () {
      for (final (_, flavor) in pairs) {
        for (final name in flavor.nativeFlavorNames) {
          expect(name, name.toLowerCase());
        }
      }
    });

    test('app ids, bundle ids and Firebase projects are unique', () {
      final flavors = [for (final (_, flavor) in pairs) flavor];
      Set<String> unique(Iterable<String> values) => values.toSet();

      expect(unique(flavors.map((f) => f.androidApplicationId)), hasLength(4));
      expect(unique(flavors.map((f) => f.iosBundleId)), hasLength(4));
      final firebase = [
        for (final f in flavors)
          if (f.firebaseProjectId case final String id) id,
      ];
      expect(unique(firebase), hasLength(firebase.length));
    });

    test('productionHosts lists the production API and socket hosts', () {
      expect(productionHosts, contains(prodEnv.apiBaseUri.host));
      expect(productionHosts, contains(prodEnv.webSocketUri.host));
    });

    test('non-production hosts are not production hosts', () {
      for (final (env, _) in pairs) {
        if (env.environment.isProduction) continue;
        expect(productionHosts, isNot(contains(env.apiBaseUri.host)));
        expect(productionHosts, isNot(contains(env.webSocketUri.host)));
      }
    });
  });

  group('start-up guard', () {
    test('rejects a build without a native flavor', () {
      expect(
        () => validateConfiguration(
          env: sitEnv,
          flavor: sitFlavor,
          nativeFlavor: null,
        ),
        throwsA(isA<ConfigurationError>()),
      );
    });

    test('rejects a native flavor from another environment', () {
      expect(
        configurationProblems(
          env: sitEnv,
          flavor: sitFlavor,
          nativeFlavor: 'prod',
        ),
        isNotEmpty,
      );
    });

    test('accepts the native flavor in any case', () {
      expect(
        configurationProblems(
          env: sitEnv,
          flavor: sitFlavor,
          nativeFlavor: 'SIT',
        ),
        isEmpty,
      );
    });

    test('rejects a flavor config from another environment', () {
      expect(
        configurationProblems(
          env: sitEnv,
          flavor: prodFlavor,
          nativeFlavor: 'sit',
        ),
        isNotEmpty,
      );
    });

    test('rejects a non-production build that points at production', () {
      final leaked = sitWith(apiBaseUrl: prodEnv.apiBaseUrl);
      expect(
        configurationProblems(
          env: leaked,
          flavor: sitFlavor,
          nativeFlavor: 'sit',
        ),
        contains(contains('production host')),
      );
    });

    test('rejects plain http and ws URLs', () {
      final insecure = sitWith(
        apiBaseUrl: 'http://api-sit.example.com',
        webSocketUrl: 'ws://ws-sit.example.com/socket',
      );
      expect(
        configurationProblems(
          env: insecure,
          flavor: sitFlavor,
          nativeFlavor: 'sit',
        ),
        hasLength(2),
      );
    });
  });
}
