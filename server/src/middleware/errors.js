// Runs when no route matched the request.
export function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Postgres error codes that mean "the client sent bad data", not "the server broke".
const DB_CLIENT_ERRORS = {
  23503: 'The related item does not exist', // foreign key, e.g. unknown task id
  23514: 'A value is not allowed', // CHECK constraint
  '22P02': 'A value has the wrong type', // invalid text representation
  22007: 'Invalid date or time', // invalid datetime format
  22008: 'Invalid date or time', // datetime out of range
};

// Runs when any route throws an error. Express 5 also catches async errors.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body is not valid JSON' });
  }
  if (DB_CLIENT_ERRORS[err.code]) {
    return res.status(400).json({ error: DB_CLIENT_ERRORS[err.code] });
  }

  const status = err.status || 500;
  if (status === 500) {
    console.error(err);
  }
  res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
}
