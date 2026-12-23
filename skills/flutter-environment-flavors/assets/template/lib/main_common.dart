import 'package:flutter/services.dart' show appFlavor;
import 'package:flutter/widgets.dart';

import 'app/app.dart';
import 'app/app_dependencies.dart';
import 'app/configuration_error_app.dart';
import 'config/env/env_config.dart';
import 'config/env/env_guard.dart';
import 'config/flavor/flavor_config.dart';

/// Shared start-up for every entry point. Entry points only choose the
/// configs; everything else happens here, once.
Future<void> mainCommon({
  required EnvConfig env,
  required FlavorConfig flavor,
}) async {
  WidgetsFlutterBinding.ensureInitialized();

  // Fail fast, in every build mode, before anything talks to a server.
  try {
    validateConfiguration(env: env, flavor: flavor, nativeFlavor: appFlavor);
    // With Firebase: await initializeFirebase(flavor); (references/firebase.md)
  } on ConfigurationError catch (error) {
    runApp(ConfigurationErrorApp(message: error.message));
    rethrow;
  }

  // Initialise crash reporting and storage here, from the configs.

  final dependencies = AppDependencies.create(env: env, flavor: flavor);
  runApp(App(dependencies: dependencies));
}
