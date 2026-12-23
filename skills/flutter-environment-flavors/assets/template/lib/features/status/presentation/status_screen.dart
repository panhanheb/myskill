import 'package:flutter_bloc/flutter_bloc.dart';
// Flutter 3.47 and later. Older projects: package:flutter/material.dart.
import 'package:material_ui/material_ui.dart';

import '../data/status_repository.dart';
import 'status_cubit.dart';

/// Example screen. It reads state from its Cubit, not from any config.
class StatusScreen extends StatelessWidget {
  const StatusScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = context.watch<StatusCubit>().state;

    return Scaffold(
      appBar: AppBar(title: const Text('Server status')),
      body: Center(
        child: switch (state) {
          StatusLoading() => const CircularProgressIndicator(),
          StatusLoaded(status: ServerStatus.online) => const Text('Online'),
          StatusLoaded(status: ServerStatus.offline) => FilledButton(
            onPressed: () => context.read<StatusCubit>().load(),
            child: const Text('Offline. Retry'),
          ),
        },
      ),
    );
  }
}
