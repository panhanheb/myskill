import '../config/env/env_config.dart';
import '../config/flavor/flavor_config.dart';
import '../core/logging/app_logger.dart';
import '../core/network/api_client.dart';
import '../features/status/data/status_repository.dart';
import '../features/status/data/status_service.dart';

/// Composition root. The only code that receives [EnvConfig]: it builds the
/// clients from it, passes clients into services and services into
/// repositories. The widget tree gets the repositories, the [FlavorConfig]
/// and the [FeatureFlags], never the [EnvConfig].
final class AppDependencies {
  AppDependencies._({
    required this.flavor,
    required this.features,
    required this.logger,
    required this.statusRepository,
  });

  factory AppDependencies.create({
    required EnvConfig env,
    required FlavorConfig flavor,
  }) {
    final logger = AppLogger(env.logging);
    final apiClient = ApiClient(env: env, logger: logger);

    final statusService = StatusService(apiClient);

    return AppDependencies._(
      flavor: flavor,
      features: env.features,
      logger: logger,
      statusRepository: StatusRepository(statusService),
    );
  }

  final FlavorConfig flavor;
  final FeatureFlags features;
  final AppLogger logger;

  // Add one field per repository.
  final StatusRepository statusRepository;
}
