import 'app_environment.dart';
import 'env_config.dart';

/// PROD: the live service. Replace the example hosts.
const EnvConfig prodEnv = EnvConfig(
  environment: AppEnvironment.prod,
  apiBaseUrl: 'https://api.example.com',
  webSocketUrl: 'wss://ws.example.com/socket',
  connectTimeout: Duration(seconds: 10),
  receiveTimeout: Duration(seconds: 20),
  sendTimeout: Duration(seconds: 20),
  logging: LoggingConfig(
    level: LogLevel.warning,
    logNetwork: false,
    logNetworkBodies: false,
  ),
  features: FeatureFlags(
    showEnvironmentBanner: false,
    enableDebugTools: false,
    enableAnalytics: true,
  ),
);

/// Every host that serves production, including aliases and CDN hosts the app
/// calls directly. A non-production build refuses to start if its API or
/// socket URL uses one of these hosts.
const Set<String> productionHosts = {'api.example.com', 'ws.example.com'};
