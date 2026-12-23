import 'package:dio/dio.dart';

import '../../config/env/env_config.dart';
import '../logging/app_logger.dart';

/// The app's single HTTP client, configured from [EnvConfig].
///
/// Services receive it through their constructors. Widgets never use it.
/// TLS certificate validation is left on: never install a
/// `badCertificateCallback` that returns true or an `HttpOverrides` that
/// trusts every certificate, in any environment.
final class ApiClient {
  /// [dio] is for tests (for example with a fake `httpClientAdapter`); its
  /// options are replaced by the environment's.
  ApiClient({required EnvConfig env, required AppLogger logger, Dio? dio})
    : _dio = dio ?? Dio() {
    _dio.options = BaseOptions(
      baseUrl: env.apiBaseUrl,
      connectTimeout: env.connectTimeout,
      receiveTimeout: env.receiveTimeout,
      sendTimeout: env.sendTimeout,
      responseType: ResponseType.json,
    );
    if (env.logging.logNetwork) {
      _dio.interceptors.add(
        _NetworkLogInterceptor(logger, logBodies: env.logging.logNetworkBodies),
      );
    }
  }

  final Dio _dio;

  Future<Response<T>> get<T>(
    String path, {
    Map<String, Object?>? queryParameters,
    CancelToken? cancelToken,
  }) => _dio.get<T>(
    path,
    queryParameters: queryParameters,
    cancelToken: cancelToken,
  );

  Future<Response<T>> post<T>(
    String path, {
    Object? data,
    CancelToken? cancelToken,
  }) => _dio.post<T>(path, data: data, cancelToken: cancelToken);
}

/// Logs method, path and status. Never headers or query strings; bodies only
/// when the environment allows it, and then redacted.
final class _NetworkLogInterceptor extends Interceptor {
  _NetworkLogInterceptor(this._logger, {required this.logBodies});

  final AppLogger _logger;
  final bool logBodies;

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    _logger.debug('--> ${options.method} ${options.uri.path}');
    if (logBodies && options.data != null) {
      _logger.verbose('    request: ${redactSensitive(options.data)}');
    }
    handler.next(options);
  }

  @override
  void onResponse(
    Response<dynamic> response,
    ResponseInterceptorHandler handler,
  ) {
    final request = response.requestOptions;
    _logger.debug(
      '<-- ${response.statusCode} ${request.method} ${request.uri.path}',
    );
    if (logBodies && response.data != null) {
      _logger.verbose('    response: ${redactSensitive(response.data)}');
    }
    handler.next(response);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    final request = err.requestOptions;
    final status = err.response?.statusCode?.toString() ?? err.type.name;
    _logger.warning('<-- $status ${request.method} ${request.uri.path}');
    handler.next(err);
  }
}
