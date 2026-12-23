import 'app_environment.dart';
import 'env_config.dart';

/// PREPROD: production-like staging. Same settings as production, but its own
/// servers. Replace the example hosts.
const EnvConfig preprodEnv = EnvConfig(
  environment: AppEnvironment.preprod,
  apiBaseUrl: 'https://api-preprod.example.com',
  webSocketUrl: 'wss://ws-preprod.example.com/socket',
  connectTimeout: Duration(seconds: 10),
  receiveTimeout: Duration(seconds: 20),
  sendTimeout: Duration(seconds: 20),
  logging: LoggingConfig(
    level: LogLevel.info,
    logNetwork: false,
    logNetworkBodies: false,
  ),
  features: FeatureFlags(
    showEnvironmentBanner: true,
    enableDebugTools: false,
    enableAnalytics: true,
  ),
);
