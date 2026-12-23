import 'app_environment.dart';
import 'env_config.dart';

/// UAT: user acceptance testing. Replace the example hosts.
const EnvConfig uatEnv = EnvConfig(
  environment: AppEnvironment.uat,
  apiBaseUrl: 'https://api-uat.example.com',
  webSocketUrl: 'wss://ws-uat.example.com/socket',
  connectTimeout: Duration(seconds: 15),
  receiveTimeout: Duration(seconds: 30),
  sendTimeout: Duration(seconds: 30),
  logging: LoggingConfig(
    level: LogLevel.debug,
    logNetwork: true,
    logNetworkBodies: false,
  ),
  features: FeatureFlags(
    showEnvironmentBanner: true,
    enableDebugTools: true,
    enableAnalytics: false,
  ),
);
