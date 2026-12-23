# Dependency injection

Configuration flows one way, through constructors:

```text
main_<env>.dart ─▶ mainCommon(env, flavor)
                     └─▶ AppDependencies.create(env, flavor)      composition root
                           EnvConfig ─▶ ApiClient, socket client   (clients)
                           clients   ─▶ services
                           services  ─▶ repositories
                     └─▶ App(dependencies)
                           RepositoryProvider ─▶ BlocProvider ─▶ Cubit/Bloc(repository)
                           FlavorConfig ─▶ MaterialApp title, banner
                           FeatureFlags ─▶ widgets that need a flag
```

## Rules

| Rule | Why |
|---|---|
| Only `AppDependencies.create` (and `mainCommon`) receive `EnvConfig`. | One place decides which server the app talks to. |
| API and socket clients take `EnvConfig` in their constructor. | Base URLs, timeouts and logging come from one object, and tests can pass a fake one. |
| Services take clients; repositories take services; Cubits and Blocs take repositories. | Each layer can be tested with a fake of the layer below. |
| Widgets get repositories and Cubits from `context.read`, and flags from `FeatureFlags`. | Widgets never know URLs, environments or secrets. |
| No global `EnvConfig.current` singletons, no `String.fromEnvironment` and no `appFlavor` checks outside `lib/config/` and `mainCommon`. | A hidden global read is how a widget ends up calling production. |

## Adding a service

```dart
// lib/features/orders/data/orders_service.dart
final class OrdersService {
  const OrdersService(this._api);
  final ApiClient _api;

  Future<List<Object?>> fetchOrders() async {
    final response = await _api.get<List<Object?>>('/orders');
    return response.data ?? const [];
  }
}
```

```dart
// lib/app/app_dependencies.dart, inside create()
final ordersRepository = OrdersRepository(OrdersService(apiClient));
// ...then add a field and pass it to the private constructor.
```

```dart
// lib/app/app.dart
RepositoryProvider<OrdersRepository>.value(value: dependencies.ordersRepository),
```

```dart
// On the screen that needs it
BlocProvider(
  create: (context) => OrdersCubit(context.read<OrdersRepository>())..load(),
  child: const OrdersView(),
)
```

## A WebSocket client

Give the client the URL from `EnvConfig`, not the environment:

```dart
// lib/core/network/realtime_client.dart
final class RealtimeClient {
  RealtimeClient({required Uri url, required AppLogger logger})
    : _url = url,
      _logger = logger;

  final Uri _url;
  final AppLogger _logger;
  // connect(), messages stream, reconnect with backoff, close().
}

// AppDependencies.create
final realtime = RealtimeClient(url: env.webSocketUri, logger: logger);
```

Use `wss://` only. The guard rejects `ws://`. Send the auth token after connecting or in a header, never in the URL query, where it would end up in logs.

## Testing

Each layer can be built with a fake of the layer below. The template's `test/features/status_cubit_test.dart` does this:

```dart
class FakeStatusService implements StatusService {
  FakeStatusService({required this.healthy});
  final bool healthy;

  @override
  Future<bool> isHealthy() async => healthy;
}

test('reports online when the service is healthy', () async {
  final cubit = StatusCubit(StatusRepository(FakeStatusService(healthy: true)));
  await cubit.load();
  expect((cubit.state as StatusLoaded).status, ServerStatus.online);
});
```

Declare services and repositories as plain `class`, or as an `abstract interface class` with an implementation. Don't use `final class` for them: a `final class` can't be implemented outside its own library, so tests couldn't fake it. To test `ApiClient` itself, pass it a `Dio` with a fake `httpClientAdapter`.

## Other DI styles

Keep the project's existing approach. The rules above still apply:

- **get_it:** register clients, services and repositories in one `configureDependencies(env, flavor)` called from `mainCommon`. Don't register `EnvConfig` itself; widgets could then look it up.
- **Riverpod:** provide `EnvConfig` through a provider that is overridden in `ProviderScope(overrides: [...])` in `mainCommon`. Only data-layer providers may watch it.
