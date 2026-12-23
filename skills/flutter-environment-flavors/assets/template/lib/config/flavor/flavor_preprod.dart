import '../env/app_environment.dart';
import 'flavor_config.dart';

const FlavorConfig preprodFlavor = FlavorConfig(
  environment: AppEnvironment.preprod,
  appName: 'My App PREPROD',
  androidApplicationId: 'com.example.myapp.preprod',
  iosBundleId: 'com.example.myapp.preprod',
  nativeFlavorNames: {'preprod'},
);
