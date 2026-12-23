// Replace `my_app` with the `name:` from pubspec.yaml.
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/core/logging/app_logger.dart';

void main() {
  test('redacts sensitive keys at any depth', () {
    final redacted = redactSensitive({
      'username': 'dara',
      'password': 'hunter2',
      'auth': {'access_token': 'abc', 'refreshToken': 'def'},
      'otp': 123456,
      'items': [
        {'pin': '0000', 'shippingFee': 2},
      ],
    });

    expect(redacted, {
      'username': 'dara',
      'password': '***',
      'auth': {'access_token': '***', 'refreshToken': '***'},
      'otp': '***',
      'items': [
        {'pin': '***', 'shippingFee': 2},
      ],
    });
  });

  test('summarises non-JSON bodies instead of printing them', () {
    expect(redactSensitive('password=hunter2'), '<16 characters>');
  });
}
