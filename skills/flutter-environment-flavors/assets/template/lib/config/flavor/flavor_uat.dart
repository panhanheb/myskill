import '../env/app_environment.dart';
import 'flavor_config.dart';

const FlavorConfig uatFlavor = FlavorConfig(
  environment: AppEnvironment.uat,
  appName: 'My App UAT',
  androidApplicationId: 'com.example.myapp.uat',
  iosBundleId: 'com.example.myapp.uat',
  nativeFlavorNames: {'uat'},
);
