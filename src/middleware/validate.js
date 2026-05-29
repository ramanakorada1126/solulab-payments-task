function validate(schema, where = "body") {
  return (req, res, next) => {
    const value = where === "headers" ? req.headers : req.body;
    const { value: out, error } = schema.validate(value, { abortEarly: false, stripUnknown: true });
    if (error) {
      const err = new Error(error.details.map((d) => d.message).join(", "));
      err.statusCode = 400;
      return next(err);
    }
    if (where === "headers") req.headers = { ...req.headers, ...out };
    else req.body = out;
    return next();
  };
}

module.exports = { validate };

