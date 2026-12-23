import 'config/env/env_prod.dart';
import 'config/flavor/flavor_prod.dart';
import 'main_common.dart';

// flutter run --flavor prod -t lib/main_prod.dart
Future<void> main() => mainCommon(env: prodEnv, flavor: prodFlavor);
