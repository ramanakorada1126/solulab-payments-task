function errorHandler(err, req, res, next) {
  req.log?.error({ err }, "request_error");
  if (res.headersSent) return next(err);
  const status = err.statusCode || err.status || 500;
  res.status(status).json({ error: err.name || "Error", message: err.message || "Unexpected error" });
}

module.exports = { errorHandler };

