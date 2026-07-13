// Custom Application Error Classes for unified handling

export class AppError extends Error {
  constructor(message: string, statusCode: number, errorCode: string, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

export class ExternalAPIError extends AppError {
  constructor(message: string, provider: string) {
    super(`External API failure [${provider}]: ${message}`, 502, 'BAD_GATEWAY');
  }
}

export class AgentExecutionError extends AppError {
  constructor(message: string) {
    super(`Agent execution failed: ${message}`, 500, 'AGENT_EXECUTION_ERROR');
  }
}
