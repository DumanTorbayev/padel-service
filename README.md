# padel-service

Backend for a padel booking service: courts, time slots, bookings, matches and player ratings.

This is a learning project: I am moving from frontend (React/TypeScript) to fullstack (Node.js/TypeScript).

## Tech stack

- PostgreSQL 17 in Docker
- Node.js + TypeScript (coming soon)

## Getting started

Requirements: Docker Desktop.

1. Clone the repository:
   git clone https://github.com/DumanTorbayev/padel-service.git
   cd padel-service
2. Create your local environment file and set your own values:
   cp .env.example .env
3. Start the database:
   docker compose up -d
4. Check that it is running:
   docker compose ps

To stop the database: `docker compose down` (data is kept in a Docker volume).

## Documentation

- Architecture decisions (ADR): [docs/adr](docs/adr)
