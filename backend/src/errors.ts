export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const badRequest = (message: string, details?: unknown) => new AppError(400, 'VALIDATION_ERROR', message, details);
export const notFound = (message: string) => new AppError(404, 'NOT_FOUND', message);
export const conflict = (message: string) => new AppError(409, 'CONFLICT', message);
export const insufficientStock = (sku: string, current: number, delta: number) =>
  new AppError(
    422,
    'INSUFFICIENT_STOCK',
    `Insufficient stock for SKU ${sku}: current stock ${current}, change ${delta} would result in ${current + delta}`,
  );
