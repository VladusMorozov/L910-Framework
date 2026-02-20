function bodyParser(req, res, next) {
  if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
    let body = '';
    
    req.req.on('data', chunk => {
      body += chunk.toString();
    });

    req.req.on('end', () => {
      try {
        if (body) {
          req.body = JSON.parse(body);
        } else {
          req.body = {};
        }
      } catch (error) {
        req.body = {};
      }
      if (next) next();
    });

    req.req.on('error', (error) => {
      req.body = {};
      if (next) next(error);
    });
  } else {
    req.body = {};
    if (next) next();
  }
}
module.exports = bodyParser;