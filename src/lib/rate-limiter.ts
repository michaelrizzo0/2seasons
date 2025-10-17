import { RateLimiterMemory } from 'rate-limiter-flexible';

export const loginLimiter = new RateLimiterMemory({
  points: 5, // 5 attempts
  duration: 900, // per 15 minutes
  blockDuration: 900, // block for 15 minutes
});

export async function checkRateLimit(identifier: string): Promise<{ allowed: boolean; error?: string }> {
  try {
    await loginLimiter.consume(identifier);
    return { allowed: true };
  } catch (error) {
    return {
      allowed: false,
      error: 'Too many login attempts. Try again in 15 minutes.'
    };
  }
}
