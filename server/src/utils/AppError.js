export class AppError extends Error {
  constructor(statusCode, code, message = code) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}
