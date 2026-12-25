import http from 'node:http';
import { clubs } from './mock/padelClubs.ts';
import { bookings } from './mock/bookings.ts';
import type { Booking, BookingWithId } from './types.ts';
import { jsonBodyMiddleware, loggerMiddleware, runMiddlewares } from './middleware.ts';
import type { IncomingMessage } from 'node:http';

const PORT = 3000;

const server = http.createServer((req: IncomingMessage & { body?: unknown }, res) => {
  runMiddlewares([loggerMiddleware, jsonBodyMiddleware], req, res, async () => {
    const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);

    if (req.method === 'GET' && url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          status: 'ok',
        }),
      );
    } else if (req.method === 'GET' && url.pathname === '/clubs') {
      res.writeHead(200, { 'Content-Type': 'application/json' });

      res.end(JSON.stringify({ data: clubs }));
    } else if (req.method === 'POST' && url.pathname === '/bookings') {
      const input = req.body as Booking;

      const booking: BookingWithId = { id: bookings.length + 1, ...input };
      bookings.push(booking);

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: booking }));
    } else {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: 'not found',
        }),
      );
    }
  });
});

server.listen(PORT, () => {
  console.log(`http://localhost:${PORT}`);
});
