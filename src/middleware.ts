import type { IncomingMessage, ServerResponse } from 'node:http';

type Middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;

export const loggerMiddleware: Middleware = (req, res, next) => {
  const start = performance.now();

  res.on('finish', () => {
    console.log(
      `${req.method} ${req.url} ${res.statusCode} ${Math.round(performance.now() - start)}`,
    );
  });

  next();
};

export const runMiddlewares = (
  middlewares: Middleware[],
  req: IncomingMessage,
  res: ServerResponse,
  final: () => void,
) => {
  let index = 0;

  const next = () => {
    if (index < middlewares.length) {
      const current = middlewares[index]!;
      index++;

      current(req, res, next);
    } else {
      final();
    }
  };

  next();
};
