# padel-service

Backend for a padel booking service: clubs, courts, time slots and bookings. Matches and player ratings are planned.

This is a learning project: I am moving from frontend (React/TypeScript) to fullstack (Node.js/TypeScript).

## Tech stack

- Node.js 26 + TypeScript (Node runs `.ts` files directly, no build step)
- Fastify 5
- PostgreSQL 17 in Docker, plain SQL through `pg` (no ORM)
- Biome for formatting and linting

## What it does

- Lists clubs with a city filter, sorting and pagination
- Shows free and booked slots for every court of a club on a given day
- Registers players and logs them in with server-side sessions
- Creates bookings, paid from the player's own balance, and cancels them with a refund up to 24 hours before the start
- Lets club admins rename courts and cancel late bookings in their own club

Two bookings can never overlap on the same court, even when requests arrive at the same moment: PostgreSQL enforces this with an exclusion constraint. Retrying a request with the same `Idempotency-Key` returns the same booking instead of an error.

Payment and booking happen in one transaction: either both are saved or neither is. The balance can never go below zero.

## Getting started

Requirements: Docker Desktop and Node.js 26.

1. Clone the repository and install dependencies:

   ```sh
   git clone https://github.com/DumanTorbayev/padel-service.git
   cd padel-service
   npm ci
   ```

2. Create your local environment file and set your own values:

   ```sh
   cp .env.example .env
   ```

3. Start the database and wait until it is ready:

   ```sh
   docker compose up -d --wait
   ```

4. Create the tables and load sample data:

   ```sh
   npm run migrate
   docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/seed.sql
   ```

   `db/seed.sql` clears all tables first. Use it only on a local database.

5. Start the server on http://localhost:3001:

   ```sh
   npm run dev
   ```

6. Check that it works:

   ```sh
   curl http://localhost:3001/clubs
   ```

To stop the database: `docker compose down` (data is kept in a Docker volume).

## Scripts

| Command             | What it does                               |
| ------------------- | ------------------------------------------ |
| `npm run dev`       | Start the server and restart it on changes |
| `npm run check`     | Format and lint the code                   |
| `npm run typecheck` | Check types                                |
| `npm run migrate`   | Apply new database migrations              |

## Code conventions

- Biome sets the style. Run `npm run check` and `npm run typecheck` before each commit.
- Values from the client go into SQL only as parameters (`$1`, `$2`), never through string interpolation.
- Rules that must always hold live in the database schema: foreign keys, unique, check and exclusion constraints.
- Schema changes go only through new files in `db/migrations`. Applied migrations are never edited.
- Every error has the same shape: `code`, `message` and optional `errors` by field.
- The API contract in `docs/openapi.yaml` changes together with the code.
- Commit messages are in English and start with a verb: `Add club pagination`.

## Documentation

- API contract (OpenAPI): [docs/openapi.yaml](docs/openapi.yaml)
- Architecture decisions (ADR, in Russian): [docs/adr](docs/adr)
