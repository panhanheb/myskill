# Flutter feature architecture

A feature has three layers. Only `data/` knows about JSON and HTTP; only `presentation/` knows about widgets.

## Domain: pure Dart

```dart
// features/orders/domain/order.dart
@freezed
class Order with _$Order {
  const factory Order({
    required String id,
    required String customer,
    required int totalCents,
    required OrderStatus status,
  }) = _Order;
}

enum OrderStatus { pending, paid, shipped, cancelled }

// features/orders/domain/orders_repository.dart
abstract interface class OrdersRepository {
  Future<List<Order>> fetchOrders();
  Future<Order> markShipped(String id);
}
```

## Data: DTOs, data sources, repository implementation

```dart
// features/orders/data/order_dto.dart
@freezed
class OrderDto with _$OrderDto {
  const factory OrderDto({
    required String id,
    @JsonKey(name: 'customer_name') required String customer,
    @JsonKey(name: 'total_cents') required int totalCents,
    required String status,
  }) = _OrderDto;

  factory OrderDto.fromJson(Map<String, dynamic> json) => _$OrderDtoFromJson(json);
}

extension on OrderDto {
  Order toDomain() => Order(
        id: id,
        customer: customer,
        totalCents: totalCents,
        status: OrderStatus.values.byName(status),
      );
}

// features/orders/data/orders_repository_impl.dart
class OrdersRepositoryImpl implements OrdersRepository {
  OrdersRepositoryImpl(this._dio);
  final Dio _dio;

  @override
  Future<List<Order>> fetchOrders() async {
    try {
      final res = await _dio.get<List<dynamic>>('/orders');
      return res.data!
          .cast<Map<String, dynamic>>()
          .map((j) => OrderDto.fromJson(j).toDomain())
          .toList();
    } on DioException catch (e) {
      throw Failure.fromDio(e);
    }
  }

  @override
  Future<Order> markShipped(String id) async {
    final res = await _dio.post<Map<String, dynamic>>('/orders/$id/ship');
    return OrderDto.fromJson(res.data!).toDomain();
  }
}

@riverpod
OrdersRepository ordersRepository(Ref ref) => OrdersRepositoryImpl(ref.watch(dioProvider));
```

## Failures

```dart
sealed class Failure implements Exception {
  const Failure(this.message);
  final String message;

  factory Failure.fromDio(DioException e) => switch (e.type) {
        DioExceptionType.connectionTimeout ||
        DioExceptionType.receiveTimeout => const NetworkFailure('The server took too long to respond.'),
        DioExceptionType.connectionError => const NetworkFailure('No internet connection.'),
        _ when e.response?.statusCode == 401 => const AuthFailure('Please sign in again.'),
        _ => ServerFailure('Something went wrong (${e.response?.statusCode ?? 'unknown'}).'),
      };
}

final class NetworkFailure extends Failure { const NetworkFailure(super.message); }
final class AuthFailure extends Failure { const AuthFailure(super.message); }
final class ServerFailure extends Failure { const ServerFailure(super.message); }
```

## Presentation

```dart
class OrdersScreen extends ConsumerWidget {
  const OrdersScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final orders = ref.watch(ordersControllerProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Orders')),
      body: orders.when(
        data: (items) => items.isEmpty
            ? const EmptyOrders()
            : RefreshIndicator(
                onRefresh: () => ref.read(ordersControllerProvider.notifier).refresh(),
                child: OrdersList(items: items),
              ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorView(
          message: e is Failure ? e.message : 'Unexpected error',
          onRetry: () => ref.invalidate(ordersControllerProvider),
        ),
      ),
    );
  }
}
```

## Routing with go_router

```dart
@riverpod
GoRouter router(Ref ref) => GoRouter(
      initialLocation: '/orders',
      routes: [
        GoRoute(path: '/orders', builder: (_, __) => const OrdersScreen(), routes: [
          GoRoute(path: ':id', builder: (_, s) => OrderDetailScreen(id: s.pathParameters['id']!)),
        ]),
      ],
    );
```
