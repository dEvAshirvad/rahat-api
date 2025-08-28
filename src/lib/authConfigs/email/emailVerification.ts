import emailService from '@/configs/nodemailer';
import { BetterAuthOptions } from 'better-auth/*';

const emailVerification: BetterAuthOptions['emailVerification'] = {
  sendVerificationEmail: async ({ user, url }) => {
    await emailService.sendEmailVerification(user.email, user.name, url);
  },
  sendOnSignUp: true,
  autoSignInAfterVerification: true,
  expiresIn: 3600, // 1 hour
};

export default emailVerification;
