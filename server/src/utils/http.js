// An error that carries an HTTP status code, e.g. 400 or 404.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Reads a positive whole number from the URL, e.g. /tasks/7 -> 7.
export function parseId(value, label = 'ID') {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new HttpError(400, `The ${label} (${value}) is not a valid integer.`);
  }
  return id;
}

export const notFoundError = () => new HttpError(404, 'Item not found');
