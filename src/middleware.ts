import type { IncomingMessage, ServerResponse } from 'node:http';

type Req = IncomingMessage & { body?: unknown };
type Middleware = (req: Req, res: ServerResponse, next: () => void) => void;

const MAX_BODY_SIZE = 10 * 1024;

export const loggerMiddleware: Middleware = (req, res, next) => {
  const start = performance.now();

  res.on('finish', () => {
    console.log(
      `${req.method} ${req.url} ${res.statusCode} ${Math.round(performance.now() - start)}`,
    );
  });

  next();
};

export const jsonBodyMiddleware: Middleware = async (req, res, next) => {
  if (req.method !== 'POST') {
    next();
    return;
  }

  if (req.method === 'POST') {
    const chunks: Buffer[] = [];
    let receivedBytes = 0;

    try {
      for await (const chunk of req) {
        receivedBytes += chunk.length;
        if (receivedBytes > MAX_BODY_SIZE) {
          res.writeHead(413, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Body too large' }));
          return;
        }

        chunks.push(chunk);
      }
    } catch (error) {
      console.error(error);
      return;
    }

    try {
      req.body = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON' }));
      return;
    }

    next();
  }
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
