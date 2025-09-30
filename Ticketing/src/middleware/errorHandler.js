const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  if (err.isJoi) {
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      message: err.details.map(detail => detail.message).join(', '),
      details: err.details
    });
  }

  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      error: 'Duplicate Entry',
      message: 'A record with this value already exists'
    });
  }

  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      error: 'Foreign Key Violation',
      message: 'Referenced record does not exist'
    });
  }

  if (err.code === '23514') {
    return res.status(400).json({
      success: false,
      error: 'Check Constraint Violation',
      message: 'Data does not meet validation requirements'
    });
  }

  if (err.name === 'TicketNotFoundError') {
    return res.status(404).json({
      success: false,
      error: 'Not Found',
      message: 'Ticket not found'
    });
  }

  if (err.name === 'TicketAlreadyUsedError') {
    return res.status(409).json({
      success: false,
      error: 'Ticket Already Used',
      message: 'This ticket has already been validated'
    });
  }

  if (err.name === 'InvalidTicketStatusError') {
    return res.status(400).json({
      success: false,
      error: 'Invalid Ticket Status',
      message: 'Operation not allowed for current ticket status'
    });
  }

  if (err.name === 'RFIDConnectionError') {
    return res.status(503).json({
      success: false,
      error: 'RFID Service Unavailable',
      message: 'RFID reader connection failed'
    });
  }

  if (err.name === 'ExternalServiceError') {
    return res.status(503).json({
      success: false,
      error: 'External Service Error',
      message: 'Unable to connect to external service'
    });
  }

  res.status(500).json({
    success: false,
    error: 'Internal Server Error',
    message: 'An unexpected error occurred'
  });
};

const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`
  });
};

const asyncHandler = (fn) => (req, res, next) => {
  return Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler
};