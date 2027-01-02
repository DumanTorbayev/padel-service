import { RateLimiterMemory, RateLimiterRes } from 'rate-limiter-flexible';
import {
  LOGIN_WINDOW_SECONDS,
  MAX_ATTEMPTS_PER_EMAIL,
  MAX_ATTEMPTS_PER_IP,
  MAX_REGISTRATIONS_PER_IP,
  REGISTER_WINDOW_SECONDS,
} from './constant.ts';
import type { ApiError } from './types.ts';

// Ответ 429 для входа и регистрации
export const tooManyAttempts: ApiError = {
  code: 'TOO_MANY_ATTEMPTS',
  message: 'Too many attempts, please try again later',
};

// Счётчики лежат в памяти сервера: перезапуск их обнулит
const emailLimiter = new RateLimiterMemory({
  points: MAX_ATTEMPTS_PER_EMAIL,
  duration: LOGIN_WINDOW_SECONDS,
});
const ipLimiter = new RateLimiterMemory({
  points: MAX_ATTEMPTS_PER_IP,
  duration: LOGIN_WINDOW_SECONDS,
});
const registerLimiter = new RateLimiterMemory({
  points: MAX_REGISTRATIONS_PER_IP,
  duration: REGISTER_WINDOW_SECONDS,
});

// Списывает одну попытку. Лимит исчерпан: возвращает, сколько секунд ждать
const takeAttempt = async (limiter: RateLimiterMemory, key: string) => {
  try {
    await limiter.consume(key);
    return undefined;
  } catch (error) {
    if (error instanceof RateLimiterRes) {
      return Math.ceil(error.msBeforeNext / 1000);
    }
    throw error;
  }
};

export const takeRegistration = (ip: string) => takeAttempt(registerLimiter, ip);

// Сначала IP: заблокированный IP не тратит попытки чужого email
export const takeLoginAttempt = async (ip: string, email: string) =>
  (await takeAttempt(ipLimiter, ip)) ?? (await takeAttempt(emailLimiter, email.toLowerCase()));

// Вход удался: email обнуляем, а на IP возвращаем только одну попытку
export const returnLoginAttempt = async (ip: string, email: string) => {
  await emailLimiter.delete(email.toLowerCase());
  await ipLimiter.reward(ip, 1);
};
