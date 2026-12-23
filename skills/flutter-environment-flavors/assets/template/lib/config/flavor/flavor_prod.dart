import '../env/app_environment.dart';
import 'flavor_config.dart';

const FlavorConfig prodFlavor = FlavorConfig(
  environment: AppEnvironment.prod,
  appName: 'My App',
  androidApplicationId: 'com.example.myapp',
  iosBundleId: 'com.example.myapp',
  nativeFlavorNames: {'prod'},
);
