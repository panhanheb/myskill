import 'package:flutter_bloc/flutter_bloc.dart';
// Flutter 3.47 and later. Older projects: package:flutter/material.dart.
import 'package:material_ui/material_ui.dart';

import '../config/env/feature_flags.dart';
import '../features/status/data/status_repository.dart';
import '../features/status/presentation/status_cubit.dart';
import '../features/status/presentation/status_screen.dart';
import 'app_dependencies.dart';

class App extends StatelessWidget {
  const App({required this.dependencies, super.key});

  final AppDependencies dependencies;

  @override
  Widget build(BuildContext context) {
    final flavor = dependencies.flavor;
    final banner = dependencies.features.showEnvironmentBanner
        ? flavor.bannerLabel
        : null;

    return MultiRepositoryProvider(
      providers: [
        RepositoryProvider<FeatureFlags>.value(value: dependencies.features),
        RepositoryProvider<StatusRepository>.value(
          value: dependencies.statusRepository,
        ),
      ],
      child: BlocProvider(
        create: (context) =>
            StatusCubit(context.read<StatusRepository>())..load(),
        child: MaterialApp(
          title: flavor.appName,
          debugShowCheckedModeBanner: banner == null,
          builder: banner == null
              ? null
              : (context, child) => Banner(
                  message: banner,
                  location: BannerLocation.topEnd,
                  child: child ?? const SizedBox.shrink(),
                ),
          home: const StatusScreen(),
        ),
      ),
    );
  }
}
