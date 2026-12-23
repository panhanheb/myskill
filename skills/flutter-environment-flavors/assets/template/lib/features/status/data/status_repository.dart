import 'package:dio/dio.dart';

import 'status_service.dart';

enum ServerStatus { online, offline }

/// Receives its service through the constructor and hides transport errors
/// from the presentation layer.
class StatusRepository {
  const StatusRepository(this._service);

  final StatusService _service;

  Future<ServerStatus> fetchStatus() async {
    try {
      return await _service.isHealthy()
          ? ServerStatus.online
          : ServerStatus.offline;
    } on DioException {
      return ServerStatus.offline;
    }
  }
}
