export class ApiTwitterError extends Error {
  status: number;
  response: Record<string, unknown>;

  constructor(message: string, status = 0, response: Record<string, unknown> = {}) {
    super(message);
    this.name = "ApiTwitterError";
    this.status = status;
    this.response = response;
  }
}

export class AuthenticationError extends ApiTwitterError {
  constructor(message: string, response?: Record<string, unknown>) {
    super(message, 401, response);
    this.name = "AuthenticationError";
  }
}

export class InsufficientCreditsError extends ApiTwitterError {
  constructor(message: string, response?: Record<string, unknown>) {
    super(message, 402, response);
    this.name = "InsufficientCreditsError";
  }
}

export class RateLimitError extends ApiTwitterError {
  retryAfter: number;

  constructor(message: string, retryAfter = 0, response?: Record<string, unknown>) {
    super(message, 429, response);
    this.name = "RateLimitError";
    this.retryAfter = retryAfter;
  }
}

export class NotFoundError extends ApiTwitterError {
  constructor(message: string, response?: Record<string, unknown>) {
    super(message, 404, response);
    this.name = "NotFoundError";
  }
}

export class ValidationError extends ApiTwitterError {
  constructor(message: string, response?: Record<string, unknown>) {
    super(message, 400, response);
    this.name = "ValidationError";
  }
}
