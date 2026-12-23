import 'config/env/env_sit.dart';
import 'config/flavor/flavor_sit.dart';
import 'main_common.dart';

// flutter run --flavor sit -t lib/main_sit.dart
Future<void> main() => mainCommon(env: sitEnv, flavor: sitFlavor);
