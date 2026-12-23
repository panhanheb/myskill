// Replace `my_app` with the `name:` from pubspec.yaml.
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/features/status/data/status_repository.dart';
import 'package:my_app/features/status/data/status_service.dart';
import 'package:my_app/features/status/presentation/status_cubit.dart';

/// Constructor injection lets a test replace the network layer.
class FakeStatusService implements StatusService {
  FakeStatusService({required this.healthy});

  final bool healthy;

  @override
  Future<bool> isHealthy() async => healthy;
}

void main() {
  test('reports online when the service is healthy', () async {
    final cubit = StatusCubit(
      StatusRepository(FakeStatusService(healthy: true)),
    );
    await cubit.load();
    expect(cubit.state, isA<StatusLoaded>());
    expect((cubit.state as StatusLoaded).status, ServerStatus.online);
    await cubit.close();
  });

  test('reports offline when the service is not healthy', () async {
    final cubit = StatusCubit(
      StatusRepository(FakeStatusService(healthy: false)),
    );
    await cubit.load();
    expect((cubit.state as StatusLoaded).status, ServerStatus.offline);
    await cubit.close();
  });
}
