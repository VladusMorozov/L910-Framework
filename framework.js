const http = require('http');
const { EventEmitter } = require('events');
const { URL } = require('url');

class Request {
  constructor(req) {
    this.req = req;
    this.method = req.method;
    this.url = req.url;
    this.headers = req.headers;
    this.body = null;
    this.params = {};
    this.query = {};
    this._parseUrl();
  }

  _parseUrl() {
    const url = new URL(this.url, `http://${this.headers.host || 'localhost'}`);
    this.query = {};
    url.searchParams.forEach((value, key) => {
      this.query[key] = value;
    });
    this.pathname = url.pathname;
  }
}

class Response {
  constructor(res) {
    this.res = res;
    this.statusCode = 200;
    this.headers = {};
  }

  status(code) {
    this.statusCode = code;
    return this;
  }

  setHeader(name, value) {
    this.headers[name] = value;
    return this;
  }

  send(data) {
    this.res.statusCode = this.statusCode;
    
    Object.keys(this.headers).forEach(key => {
      this.res.setHeader(key, this.headers[key]);
    });

    if (!this.headers['Content-Type']) {
      this.res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    }

    if (typeof data === 'string') {
      this.res.end(data);
    } else if (Buffer.isBuffer(data)) {
      this.res.end(data);
    } else {
      this.res.end(String(data));
    }
  }

  json(data) {
    this.setHeader('Content-Type', 'application/json; charset=utf-8');
    this.send(JSON.stringify(data));
  }
}

class Router {
  constructor() {
    this.routes = {
      GET: [],
      POST: [],
      PUT: [],
      PATCH: [],
      DELETE: []
    };
    this.middlewares = [];
  }

  _addRoute(method, path, handler) {
    this.routes[method].push({ path, handler });
  }

  get(path, handler) {
    this._addRoute('GET', path, handler);
  }

  post(path, handler) {
    this._addRoute('POST', path, handler);
  }

  put(path, handler) {
    this._addRoute('PUT', path, handler);
  }

  patch(path, handler) {
    this._addRoute('PATCH', path, handler);
  }

  delete(path, handler) {
    this._addRoute('DELETE', path, handler);
  }

  use(middleware) {
    if (typeof middleware === 'function') {
      this.middlewares.push(middleware);
    }
  }

  _matchRoute(path, routePath) {
    const routeParts = routePath.split('/');
    const pathParts = path.split('/');

    if (routeParts.length !== pathParts.length) {
      return null;
    }

    const params = {};
    for (let i = 0; i < routeParts.length; i++) {
      if (routeParts[i].startsWith(':')) {
        const paramName = routeParts[i].slice(1);
        params[paramName] = pathParts[i];
      } else if (routeParts[i] !== pathParts[i]) {
        return null;
      }
    }

    return params;
  }

  _findRoute(method, path) {
    const routes = this.routes[method] || [];
    
    for (const route of routes) {
      const params = this._matchRoute(path, route.path);
      if (params !== null) {
        return { handler: route.handler, params };
      }
    }

    return null;
  }

  _handleRequest(req, res) {
    const request = new Request(req);
    const response = new Response(res);

    let middlewareIndex = 0;

    const next = async (error) => {
      if (error) {
        // Если есть ошибка, обрабатываем её
        if (!response.res.headersSent) {
          response.status(500).json({ 
            error: 'Внутренняя ошибка сервера',
            message: error.message 
          });
        }
        return;
      }

      // Если все middleware обработаны, ищем маршрут
      if (middlewareIndex >= this.middlewares.length) {
        try {
          const route = this._findRoute(request.method, request.pathname);
          
          if (route) {
            request.params = route.params;
            await route.handler(request, response);
          } else {
            if (!response.res.headersSent) {
              response.status(404).json({ error: 'Маршрут не найден' });
            }
          }
        } catch (error) {
          if (!response.res.headersSent) {
            response.status(500).json({ 
              error: 'Внутренняя ошибка сервера',
              message: error.message 
            });
          }
        }
        return;
      }

      const middleware = this.middlewares[middlewareIndex++];
      try {
        middleware(request, response, next);
      } catch (error) {
        next(error);
      }
    };

    next();
  }
}

class App extends EventEmitter {
  constructor() {
    super();
    this.router = new Router();
    this.server = null;
  }

  get(path, handler) {
    this.router.get(path, handler);
  }

  post(path, handler) {
    this.router.post(path, handler);
  }

  put(path, handler) {
    this.router.put(path, handler);
  }

  patch(path, handler) {
    this.router.patch(path, handler);
  }

  delete(path, handler) {
    this.router.delete(path, handler);
  }

  use(middleware) {
    this.router.use(middleware);
  }

  listen(port, callback) {
    this.server = http.createServer((req, res) => {
      this.router._handleRequest(req, res);
    });

    this.server.listen(port, () => {
      if (callback) {
        callback();
      }
      this.emit('listening', port);
    });

    // Обработка ошибок сервера
    this.server.on('error', (error) => {
      this.emit('error', error);
    });

    return this.server;
  }
}

function createApp() {
  return new App();
}

module.exports = { createApp, Request, Response };
