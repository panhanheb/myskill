/** An error whose message is shown to the user as-is (no stack trace). */
export class CliError extends Error {
  override name = 'CliError'
  constructor(message: string, readonly hint?: string, readonly exitCode = 1) {
    super(message)
  }
}

export class NotFoundError extends CliError {
  override name = 'NotFoundError'
}

export class IntegrityError extends CliError {
  override name = 'IntegrityError'
}
