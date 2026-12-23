import '../env/app_environment.dart';
import 'flavor_config.dart';

const FlavorConfig sitFlavor = FlavorConfig(
  environment: AppEnvironment.sit,
  appName: 'My App SIT',
  androidApplicationId: 'com.example.myapp.sit',
  iosBundleId: 'com.example.myapp.sit',
  nativeFlavorNames: {'sit'},
);
