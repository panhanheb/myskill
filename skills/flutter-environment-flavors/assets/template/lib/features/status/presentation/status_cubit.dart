import 'package:flutter_bloc/flutter_bloc.dart';

import '../data/status_repository.dart';

sealed class StatusState {
  const StatusState();
}

final class StatusLoading extends StatusState {
  const StatusLoading();
}

final class StatusLoaded extends StatusState {
  const StatusLoaded(this.status);

  final ServerStatus status;
}

/// Receives its repository through the constructor; never reads EnvConfig.
final class StatusCubit extends Cubit<StatusState> {
  StatusCubit(this._repository) : super(const StatusLoading());

  final StatusRepository _repository;

  Future<void> load() async {
    emit(const StatusLoading());
    final status = await _repository.fetchStatus();
    if (!isClosed) emit(StatusLoaded(status));
  }
}
