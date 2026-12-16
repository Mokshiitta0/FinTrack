function notFound(req, res) {
  res.status(404).json({ message: 'Route not found' })
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error)
  }

  const status = error.status || 500
  const message = status === 500 ? 'An unexpected error occurred' : error.message
  return res.status(status).json({ message })
}

module.exports = { notFound, errorHandler }
