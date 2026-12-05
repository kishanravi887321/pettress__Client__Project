export function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const isInvalidJson = error.type === 'entity.parse.failed';
  const statusCode = isInvalidJson
    ? 400
    : Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode < 600
      ? error.statusCode
      : Number.isInteger(error.status) && error.status >= 400 && error.status < 600
        ? error.status
        : 500;
  const message = isInvalidJson
    ? 'Request body contains invalid JSON.'
    : statusCode >= 500
      ? 'Internal server error.'
      : error.message;

  if (statusCode >= 500) {
    console.error(JSON.stringify({
      level: 'error',
      message: error.message,
      stack: error.stack,
    }));
  }

  res.status(statusCode).json({
    error: {
      message,
    },
  });
}
