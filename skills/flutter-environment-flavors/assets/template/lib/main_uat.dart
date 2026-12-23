import 'config/env/env_uat.dart';
import 'config/flavor/flavor_uat.dart';
import 'main_common.dart';

// flutter run --flavor uat -t lib/main_uat.dart
Future<void> main() => mainCommon(env: uatEnv, flavor: uatFlavor);
