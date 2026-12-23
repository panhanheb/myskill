import 'package:flutter/widgets.dart';

/// Shown instead of the app when start-up checks fail, so a misconfigured
/// build shows why it stopped instead of a blank screen. Uses only the
/// widgets library because nothing else has been set up yet.
class ConfigurationErrorApp extends StatelessWidget {
  const ConfigurationErrorApp({required this.message, super.key});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.ltr,
      child: ColoredBox(
        color: const Color(0xFFB00020),
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: Text(
                'This build is misconfigured and will not start.\n\n$message',
                style: const TextStyle(color: Color(0xFFFFFFFF), fontSize: 16),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
