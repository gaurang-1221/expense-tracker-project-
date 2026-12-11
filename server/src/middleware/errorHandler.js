export const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
};

export const errorHandler = (err, _req, res, _next) => {
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors || {})
      .map((fieldError) => fieldError.message)
      .join(', ');

    return res.status(400).json({
      success: false,
      message: message || 'Validation failed',
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID',
    });
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || {}).join(', ');
    const message = fields ? `Duplicate value for ${fields}` : 'Duplicate field value';

    return res.status(409).json({
      success: false,
      message,
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Not authorized, token expired'
        : 'Not authorized, invalid token';

    return res.status(401).json({
      success: false,
      message,
    });
  }

  const statusCode = err.statusCode || 500;
  const response = {
    success: false,
    message:
      statusCode === 500 && process.env.NODE_ENV === 'production'
        ? 'Server error'
        : err.message || 'Server error',
  };

  if (process.env.NODE_ENV !== 'production' && err.stack) {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
};
