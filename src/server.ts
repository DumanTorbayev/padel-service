import http from 'node:http';
import { clubs } from './mock/padelClubs.ts';
import { bookings } from './mock/bookings.ts';
import type { Booking } from './types.ts';
import { Buffer } from 'node:buffer';

const PORT = 3000;

const server = http.createServer(async (req, res) => {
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

    for await (const chunk of req) {
      chunks.push(chunk);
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

server.listen(PORT, () => {
  console.log(`http://localhost:${PORT}`);
});
