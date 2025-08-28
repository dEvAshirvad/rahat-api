import nodemailer from 'nodemailer';
import type { Transporter, SendMailOptions } from 'nodemailer';
import env from '@/configs/env';
import logger from '@/configs/logger';

// Email transporter configuration
const createTransporter = (): Transporter => {
  const transporter = nodemailer.createTransport({
    host: env.NODE_MAILER_HOST,
    port: env.NODE_MAILER_PORT,
    secure: env.NODE_MAILER_SECURE === 'true', // true for 465, false for other ports
    auth: {
      user: env.NODE_MAILER_USER,
      pass: env.NODE_MAILER_PASSWORD,
    },
    // Additional options for better reliability
    pool: true, // Use pooled connection
    maxConnections: 5, // Maximum number of connections to pool
    maxMessages: 100, // Maximum number of messages per connection
    rateLimit: 14, // Maximum number of messages per second
  });

  // Verify transporter configuration
  transporter.verify((error: Error | null, success: boolean) => {
    if (error) {
      logger.error('❌ Nodemailer transporter verification failed:', error);
    } else {
      logger.info('✅ Nodemailer transporter is ready to send emails');
    }
  });

  return transporter;
};

// Create transporter instance
const transporter = createTransporter();

// Email template types
export interface EmailTemplate {
  subject: string;
  html: string;
  text?: string;
}

// Email templates
export const emailTemplates = {
  // Welcome email template
  welcome: (userName: string, verificationLink?: string): EmailTemplate => ({
    subject: 'Welcome to Finager! 🎉',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="margin: 0; font-size: 28px;">Welcome to Finager!</h1>
          <p style="margin: 10px 0 0 0; font-size: 16px;">Your financial journey starts here</p>
        </div>
        
        <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
          <h2 style="color: #333; margin-top: 0;">Hello ${userName}! 👋</h2>
          
          <p style="color: #666; line-height: 1.6;">
            Thank you for joining Finager! We're excited to help you take control of your financial future.
          </p>
          
          ${
            verificationLink
              ? `
            <div style="text-align: center; margin: 30px 0;">
              <a href="${verificationLink}" 
                 style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                Verify Your Email
              </a>
            </div>
            <p style="color: #666; font-size: 14px; text-align: center;">
              If the button doesn't work, copy and paste this link: <br>
              <a href="${verificationLink}" style="color: #667eea;">${verificationLink}</a>
            </p>
          `
              : ''
          }
          
          <div style="background: #e3f2fd; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #1976d2; margin-top: 0;">What's next?</h3>
            <ul style="color: #666; line-height: 1.6;">
              <li>Complete your profile setup</li>
              <li>Connect your bank accounts</li>
              <li>Set up your financial goals</li>
              <li>Start tracking your expenses</li>
            </ul>
          </div>
          
          <p style="color: #666; line-height: 1.6;">
            If you have any questions, feel free to reach out to our support team. We're here to help!
          </p>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="color: #999; font-size: 14px;">
              Best regards,<br>
              The Finager Team
            </p>
          </div>
        </div>
      </div>
    `,
    text: `
Welcome to Finager! 🎉

Hello ${userName}! 👋

Thank you for joining Finager! We're excited to help you take control of your financial future.

${verificationLink ? `Please verify your email by clicking this link: ${verificationLink}` : ''}

What's next?
- Complete your profile setup
- Connect your bank accounts  
- Set up your financial goals
- Start tracking your expenses

If you have any questions, feel free to reach out to our support team. We're here to help!

Best regards,
The Finager Team
    `,
  }),

  // Password reset email template
  passwordReset: (userName: string, resetLink: string): EmailTemplate => ({
    subject: 'Reset Your Finager Password 🔐',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="margin: 0; font-size: 28px;">Password Reset Request</h1>
          <p style="margin: 10px 0 0 0; font-size: 16px;">Secure your account</p>
        </div>
        
        <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
          <h2 style="color: #333; margin-top: 0;">Hello ${userName}! 🔐</h2>
          
          <p style="color: #666; line-height: 1.6;">
            We received a request to reset your password for your Finager account. If you didn't make this request, you can safely ignore this email.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" 
               style="background: #ff6b6b; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
              Reset Password
            </a>
          </div>
          
          <p style="color: #666; font-size: 14px; text-align: center;">
            If the button doesn't work, copy and paste this link: <br>
            <a href="${resetLink}" style="color: #ff6b6b;">${resetLink}</a>
          </p>
          
          <div style="background: #fff3cd; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ffc107;">
            <h3 style="color: #856404; margin-top: 0;">⚠️ Security Notice</h3>
            <ul style="color: #856404; line-height: 1.6; margin: 0;">
              <li>This link will expire in 1 hour</li>
              <li>Never share this link with anyone</li>
              <li>If you didn't request this, please contact support immediately</li>
            </ul>
          </div>
          
          <p style="color: #666; line-height: 1.6;">
            If you have any questions or need assistance, please contact our support team.
          </p>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="color: #999; font-size: 14px;">
              Best regards,<br>
              The Finager Security Team
            </p>
          </div>
        </div>
      </div>
    `,
    text: `
Reset Your Finager Password 🔐

Hello ${userName}! 🔐

We received a request to reset your password for your Finager account. If you didn't make this request, you can safely ignore this email.

Please reset your password by clicking this link: ${resetLink}

⚠️ Security Notice:
- This link will expire in 1 hour
- Never share this link with anyone
- If you didn't request this, please contact support immediately

If you have any questions or need assistance, please contact our support team.

Best regards,
The Finager Security Team
    `,
  }),

  // Email verification template
  emailVerification: (
    userName: string,
    verificationLink: string
  ): EmailTemplate => ({
    subject: 'Verify Your Finager Email Address ✉️',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="margin: 0; font-size: 28px;">Verify Your Email</h1>
          <p style="margin: 10px 0 0 0; font-size: 16px;">One step away from getting started</p>
        </div>
        
        <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
          <h2 style="color: #333; margin-top: 0;">Hello ${userName}! ✉️</h2>
          
          <p style="color: #666; line-height: 1.6;">
            Thanks for signing up for Finager! To complete your registration and start managing your finances, please verify your email address.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationLink}" 
               style="background: #4facfe; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
              Verify Email Address
            </a>
          </div>
          
          <p style="color: #666; font-size: 14px; text-align: center;">
            If the button doesn't work, copy and paste this link: <br>
            <a href="${verificationLink}" style="color: #4facfe;">${verificationLink}</a>
          </p>
          
          <div style="background: #e8f5e8; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #2e7d32; margin-top: 0;">Why verify your email?</h3>
            <ul style="color: #2e7d32; line-height: 1.6;">
              <li>Secure your account</li>
              <li>Receive important notifications</li>
              <li>Reset your password if needed</li>
              <li>Get the most out of Finager features</li>
            </ul>
          </div>
          
          <p style="color: #666; line-height: 1.6;">
            This verification link will expire in 24 hours. If you need a new link, please contact our support team.
          </p>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="color: #999; font-size: 14px;">
              Best regards,<br>
              The Finager Team
            </p>
          </div>
        </div>
      </div>
    `,
    text: `
Verify Your Finager Email Address ✉️

Hello ${userName}! ✉️

Thanks for signing up for Finager! To complete your registration and start managing your finances, please verify your email address.

Please verify your email by clicking this link: ${verificationLink}

Why verify your email?
- Secure your account
- Receive important notifications
- Reset your password if needed
- Get the most out of Finager features

This verification link will expire in 24 hours. If you need a new link, please contact our support team.

Best regards,
The Finager Team
    `,
  }),

  // Organization invitation email template
  organizationInvitation: (
    userName: string,
    invitedByEmail: string,
    organizationName: string,
    invitationLink: string
  ): EmailTemplate => ({
    subject: 'You are invited to join an organization on Finager',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="margin: 0; font-size: 28px;">You are invited to join an organization on Finager</h1>
        </div>
        <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
          <h2 style="color: #333; margin-top: 0;">Hello ${userName}! ✉️</h2>
          
          <p style="color: #666; line-height: 1.6;">
            You are invited to join an organization on Finager.
            <br>
            <br>
            You are invited by ${invitedByEmail} to join the organization ${organizationName}.
            <br>
            <br>
            Please click the button below to accept the invitation.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${invitationLink}" 
               style="background: #4facfe; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
              Accept Invitation
            </a>
          </div>
          <p style="color: #666; font-size: 14px; text-align: center;">
            If the button doesn't work, copy and paste this link: <br>
            <a href="${invitationLink}" style="color: #4facfe;">${invitationLink}</a>
          </p>
          
          <p style="color: #666; line-height: 1.6;">
            If you have any questions, feel free to reach out to our support team. We're here to help!
          </p>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="color: #999; font-size: 14px;">
              Best regards,<br>
              The Finager Team
            </p>
          </div>
        </div>
      </div>
    `,
  }),
};

// Email service class
export class EmailService {
  private transporter: Transporter;

  constructor() {
    this.transporter = transporter;
  }

  /**
   * Send an email using the transporter
   */
  async sendEmail(mailOptions: SendMailOptions): Promise<boolean> {
    try {
      const info = await this.transporter.sendMail({
        from: `"Finager" <${env.NODE_MAILER_USER}>`,
        ...mailOptions,
      });

      logger.info('📧 Email sent successfully:', {
        messageId: info.messageId,
        to: mailOptions.to,
        subject: mailOptions.subject,
      });

      return true;
    } catch (error) {
      logger.error('❌ Failed to send email:', error);
      return false;
    }
  }

  /**
   * Send a welcome email
   */
  async sendWelcomeEmail(
    to: string,
    userName: string,
    verificationLink?: string
  ): Promise<boolean> {
    const template = emailTemplates.welcome(userName, verificationLink);

    return this.sendEmail({
      to,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
  }

  /**
   * Send a password reset email
   */
  async sendPasswordResetEmail(
    to: string,
    userName: string,
    resetLink: string
  ): Promise<boolean> {
    const template = emailTemplates.passwordReset(userName, resetLink);

    return this.sendEmail({
      to,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
  }

  /**
   * Send an email verification email
   */
  async sendEmailVerification(
    to: string,
    userName: string,
    verificationLink: string
  ): Promise<boolean> {
    const template = emailTemplates.emailVerification(
      userName,
      verificationLink
    );

    return this.sendEmail({
      to,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
  }

  /**
   * Send an organization invitation email
   */
  async sendOrganizationInvitationEmail(
    to: string,
    userName: string,
    invitedByEmail: string,
    organizationName: string,
    invitationLink: string
  ): Promise<boolean> {
    const template = emailTemplates.organizationInvitation(
      userName,
      invitedByEmail,
      organizationName,
      invitationLink
    );

    return this.sendEmail({
      to,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
  }

  /**
   * Send a custom email with HTML content
   */
  async sendCustomEmail(
    to: string,
    subject: string,
    htmlContent: string,
    textContent?: string
  ): Promise<boolean> {
    return this.sendEmail({
      to,
      subject,
      html: htmlContent,
      text: textContent,
    });
  }

  /**
   * Test email configuration
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      logger.info('✅ Email service connection test successful');
      return true;
    } catch (error) {
      logger.error('❌ Email service connection test failed:', error);
      return false;
    }
  }
}

// Create and export email service instance
const emailService = new EmailService();
export default emailService;

// Export transporter for direct use if needed
export { transporter };
