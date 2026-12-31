import { Pool, type PoolClient } from 'pg';

// Пул: несколько готовых подключений к базе, запросы берут свободное
export const pool = new Pool({
  host: '127.0.0.1',
  port: 5432,
  user: process.env.POSTGRES_USER, // значения из файла .env
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
});

const logConnectionError = (error: Error) => {
  console.error('Database connection lost', error);
};

// Без этого перезапуск базы уронит весь сервер
pool.on('error', logConnectionError); // связь пропала, пока подключение ждало в пуле
pool.on('connect', (client) => client.on('error', logConnectionError)); // или посреди запроса

// Выполняет work в транзакции: ошибка внутри work отменит все его запросы
export const withTransaction = async <T>(work: (client: PoolClient) => Promise<T>) => {
  const client = await pool.connect(); // одно подключение на всю транзакцию

  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(logConnectionError); // связи может уже не быть
    throw error;
  } finally {
    client.release(); // вернуть подключение в пул
  }
};
