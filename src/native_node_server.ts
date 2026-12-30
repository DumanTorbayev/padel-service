import type { IncomingMessage } from 'node:http';
import http from 'node:http';
import { jsonBodyMiddleware, loggerMiddleware, runMiddlewares } from './middleware.ts';
import type { Booking, BookingWithId, PadelClub } from './types.ts';

const PORT = 3000;

const bookings: BookingWithId[] = [];
const clubs: PadelClub[] = [
  {
    id: 1,
    name: 'Padel Karaganda',
    city: 'Караганда',
    address: 'ул. Примерная, 10',
    logo: 'https://placehold.co/200x200?text=PK',
    contacts: [
      { type: 'phone', value: '+7 700 000 00 01' },
      { type: 'instagram', value: '@padel_karaganda_example' },
    ],
  },
  {
    id: 2,
    name: 'Smash Padel Club',
    city: 'Алматы',
    address: 'ул. Примерная, 25',
    logo: 'https://placehold.co/200x200?text=SPC',
    contacts: [
      { type: 'phone', value: '+7 700 000 00 02' },
      { type: 'whatsapp', value: '+7 700 000 00 02' },
      { type: 'email', value: 'smash@example.com' },
    ],
  },
  {
    id: 3,
    name: 'Astana Padel Arena',
    city: 'Астана',
    address: 'пр. Примерный, 5',
    logo: 'https://placehold.co/200x200?text=APA',
    contacts: [
      { type: 'phone', value: '+7 700 000 00 03' },
      { type: 'email', value: 'arena@example.com' },
    ],
  },
  {
    id: 4,
    name: 'Bandeja Club',
    city: 'Алматы',
    address: 'ул. Примерная, 48',
    logo: 'https://placehold.co/200x200?text=BC',
    contacts: [{ type: 'phone', value: '+7 700 000 00 04' }],
  },
  {
    id: 5,
    name: 'Vibora Padel',
    city: 'Шымкент',
    address: 'ул. Примерная, 7',
    logo: 'https://placehold.co/200x200?text=VP',
    contacts: [{ type: 'phone', value: '+7 700 000 00 05' }],
  },
];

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
