import http from 'node:http';
import { clubs } from './mock/padelClubs.ts';
import { bookings } from './mock/bookings.ts';
import type { Booking } from './types.ts';
import { Buffer } from 'node:buffer';
import { loggerMiddleware, runMiddlewares } from './middleware.ts';

const PORT = 3000;
const MAX_BODY_SIZE = 10 * 1024;

const server = http.createServer((req, res) => {
  runMiddlewares([loggerMiddleware], req, res, async () => {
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
      const chunks: Buffer[] = [];
      let input: Omit<Booking, 'id'>;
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

      const body = Buffer.concat(chunks).toString();

      try {
        input = JSON.parse(body);
      } catch (error) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
        return;
      }

      const booking: Booking = { id: bookings.length + 1, ...input };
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
