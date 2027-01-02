import { RateLimiterMemory, RateLimiterRes } from 'rate-limiter-flexible';
import { LOGIN_WINDOW_SECONDS, MAX_ATTEMPTS_PER_EMAIL, MAX_ATTEMPTS_PER_IP } from './constant.ts';

// Счётчики лежат в памяти сервера: перезапуск их обнулит
const emailLimiter = new RateLimiterMemory({
  points: MAX_ATTEMPTS_PER_EMAIL,
  duration: LOGIN_WINDOW_SECONDS,
});
const ipLimiter = new RateLimiterMemory({
  points: MAX_ATTEMPTS_PER_IP,
  duration: LOGIN_WINDOW_SECONDS,
});

// Списывает попытку до проверки пароля. Лимит исчерпан: возвращает, сколько секунд ждать
export const takeLoginAttempt = async (ip: string, email: string) => {
  try {
    await ipLimiter.consume(ip); // сначала IP: заблокированный IP не тратит попытки чужого email
    await emailLimiter.consume(email.toLowerCase());
    return undefined;
  } catch (error) {
    if (error instanceof RateLimiterRes) {
      return Math.ceil(error.msBeforeNext / 1000);
    }
    throw error;
  }
};

// Вход удался: email обнуляем, а на IP возвращаем только одну попытку
export const returnLoginAttempt = async (ip: string, email: string) => {
  await emailLimiter.delete(email.toLowerCase());
  await ipLimiter.reward(ip, 1);
};
