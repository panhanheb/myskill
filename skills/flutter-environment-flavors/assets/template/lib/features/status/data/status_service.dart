import '../../../core/network/api_client.dart';

/// Example service: calls the API's health endpoint. Shows the chain
/// EnvConfig -> ApiClient -> service -> repository -> Cubit. Replace or delete
/// the status feature once the app has its own.
class StatusService {
  const StatusService(this._api);

  final ApiClient _api;

  Future<bool> isHealthy() async {
    final response = await _api.get<Object?>('/health');
    return response.statusCode == 200;
  }
}
