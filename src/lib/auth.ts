import { betterAuth, BetterAuthOptions } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { db } from '@/configs/db/mongodb';
import { admin, openAPI } from 'better-auth/plugins';
import origins from '@/configs/origins';
import password from '@/lib/password';
import adminConfig from '@/lib/authConfigs/admin';
import { authDbHooks, authHooks } from '@/lib/authConfigs/hooks/auth';
import emailVerification from '@/lib/authConfigs/email/emailVerification';
import env from '@/configs/env';
import { errorLogger } from '@/configs/logger';

const betterAuthConfig: BetterAuthOptions = {
  emailAndPassword: {
    enabled: true,
    password,
  },
  hooks: authHooks,
  databaseHooks: authDbHooks,
  user: {
    additionalFields: {
      rahatRole: {
        type: 'string',
        input: true,
        required: true,
      },
      jurisdiction: {
        type: 'string',
        input: true,
        required: true,
      },
    },
  },
  database: mongodbAdapter(db),
  plugins: [openAPI(), admin(adminConfig)],
  advanced: {
    cookiePrefix: 'rahat',
    crossSubDomainCookies: {
      enabled: true,
      domain: env.COOKIE_DOMAIN,
    },
  },
  trustedOrigins: origins,
};

export const auth = betterAuth(betterAuthConfig);
