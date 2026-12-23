import 'config/env/env_preprod.dart';
import 'config/flavor/flavor_preprod.dart';
import 'main_common.dart';

// flutter run --flavor preprod -t lib/main_preprod.dart
Future<void> main() => mainCommon(env: preprodEnv, flavor: preprodFlavor);
