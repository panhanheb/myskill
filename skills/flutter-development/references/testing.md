# Testing Flutter features

## Unit test a controller with a fake repository

```dart
class FakeOrdersRepository implements OrdersRepository {
  FakeOrdersRepository(this.orders);
  final List<Order> orders;
  @override
  Future<List<Order>> fetchOrders() async => orders;
  @override
  Future<Order> markShipped(String id) async =>
      orders.firstWhere((o) => o.id == id).copyWith(status: OrderStatus.shipped);
}

void main() {
  test('loads orders', () async {
    final container = ProviderContainer(overrides: [
      ordersRepositoryProvider.overrideWithValue(FakeOrdersRepository([order1])),
    ]);
    addTearDown(container.dispose);

    expect(await container.read(ordersControllerProvider.future), [order1]);
  });
}
```

## Widget test a screen

```dart
testWidgets('shows retry on error', (tester) async {
  await tester.pumpWidget(ProviderScope(
    overrides: [ordersRepositoryProvider.overrideWithValue(ThrowingOrdersRepository())],
    child: const MaterialApp(home: OrdersScreen()),
  ));
  await tester.pumpAndSettle();

  expect(find.text('Retry'), findsOneWidget);
});
```

Rules:
- Find widgets by text, `Key` or semantics label, not by widget type when a user-facing handle exists.
- Pump with `pumpAndSettle()` only when animations finish; otherwise `pump(duration)`.
- Test both themes and a large text scale for key screens:
  `tester.platformDispatcher.textScaleFactorTestValue = 2.0`.

## Golden tests

Use goldens for design-system components, not whole screens with live data.

```dart
testWidgets('PrimaryButton golden', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: Center(child: PrimaryButton(label: 'Pay'))));
  await expectLater(find.byType(PrimaryButton), matchesGoldenFile('goldens/primary_button.png'));
});
```

Regenerate with `flutter test --update-goldens` and review the image diff before committing.

## Integration tests

Put end-to-end flows in `integration_test/` and run them on a device or emulator:

```bash
flutter test integration_test
```
