/* eslint-disable node/no-process-env */
import { config } from 'dotenv';
import { expand } from 'dotenv-expand';
import path from 'path';
import { z } from 'zod';

expand(
  config({
    path: path.resolve(
      process.cwd(),
      process.env.NODE_ENV === 'test' ? '.env.test' : '.env'
    ),
  })
);

const EnvSchema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().default(3030),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('debug'),
  MONGO_URI: z.string(),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().default('root'),
  COOKIE_DOMAIN: z.string().default('localhost'),
  BETTER_AUTH_URL: z.string(),
  BASE_URL: z.string(),
  NODE_MAILER_USER: z.string(),
  NODE_MAILER_PASSWORD: z.string(),
  NODE_MAILER_HOST: z.string(),
  NODE_MAILER_PORT: z.coerce.number(),
  ENABLE_FILE_COMPRESSION: z.boolean().default(true),
  COMPRESSION_QUALITY: z.coerce.number().default(80),
  COMPRESSION_THRESHOLD_SIZE: z.coerce.number().default(1024 * 1024 * 10), // 10MB
  COMPRESS_IMAGE_TYPES: z.boolean().default(true),
  COMPRESS_TEXT_TYPES: z.boolean().default(true),
  NODE_MAILER_SECURE: z.string().default('true'),
  CACHE_TTL: z.coerce.number().default(3600),
  CACHE_MAX: z.coerce.number().default(1000),
});

export type env = z.infer<typeof EnvSchema>;

// eslint-disable-next-line ts/no-redeclare
const { data: env, error } = EnvSchema.safeParse(process.env);

if (error) {
  console.error('❌ Invalid env:');
  console.error(JSON.stringify(error.flatten().fieldErrors, null, 2));
  process.exit(1);
}

export default env!;
