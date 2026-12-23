import 'app_environment.dart';
import 'env_config.dart';

/// SIT: system integration testing. Replace the example hosts.
const EnvConfig sitEnv = EnvConfig(
  environment: AppEnvironment.sit,
  apiBaseUrl: 'https://api-sit.example.com',
  webSocketUrl: 'wss://ws-sit.example.com/socket',
  connectTimeout: Duration(seconds: 15),
  receiveTimeout: Duration(seconds: 30),
  sendTimeout: Duration(seconds: 30),
  logging: LoggingConfig(
    level: LogLevel.verbose,
    logNetwork: true,
    logNetworkBodies: true,
  ),
  features: FeatureFlags(
    showEnvironmentBanner: true,
    enableDebugTools: true,
    enableAnalytics: false,
  ),
);
