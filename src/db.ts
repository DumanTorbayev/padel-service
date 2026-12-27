import { Pool } from 'pg';

// Пул: несколько готовых подключений к базе, запросы берут свободное
export const pool = new Pool({
  host: '127.0.0.1',
  port: 5432,
  user: process.env.POSTGRES_USER, // значения из файла .env
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
});

// Без этого перезапуск базы уронит весь сервер
pool.on('error', (error) => {
  console.error('Database connection lost', error);
});
