import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  private async sendEmail(to: string, subject: string, html: string): Promise<boolean> {
    try {
      if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        this.logger.warn('Email credentials not configured. Skipping email send.');
        return false;
      }

      await this.transporter.sendMail({
        from: `"3Drobe" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html,
      });

      this.logger.log(`Email sent successfully to ${to}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send email to ${to}:`, error);
      return false;
    }
  }

  async sendVerificationEmail(to: string, token: string): Promise<boolean> {
    const verifyUrl = `${process.env.BACKEND_URL}/auth/verify-email?token=${token}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4aa8ff;">Verify Your Email</h2>
        <p>Thank you for registering with 3Drobe!</p>
        <p>Click the button below to verify your email address:</p>
        <a href="${verifyUrl}" target="_blank" style="display: inline-block; padding: 12px 24px; background-color: #4aa8ff; color: white; text-decoration: none; border-radius: 5px; margin: 16px 0;">Verify Email</a>
        <p style="color: #666; font-size: 12px;">Or copy and paste this link: ${verifyUrl}</p>
        <p style="color: #666; font-size: 12px;">This link expires in 24 hours.</p>
      </div>
    `;

    return this.sendEmail(to, 'Verify Your Email - 3Drobe', html);
  }

  async sendPasswordResetEmail(to: string, token: string): Promise<boolean> {
    // Controller serves the reset page at /auth/reset-password — include the /auth prefix
    const resetUrl = `${process.env.BACKEND_URL}/auth/reset-password?token=${token}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4aa8ff;">Reset Your Password</h2>
        <p>You requested a password reset for your 3Drobe account.</p>
        <p>Click the button below to reset your password:</p>
        <a href="${resetUrl}" target="_blank" style="display: inline-block; padding: 12px 24px; background-color: #4aa8ff; color: white; text-decoration: none; border-radius: 5px; margin: 16px 0;">Reset Password</a>
        <p style="color: #666; font-size: 12px;">Or copy and paste this link: ${resetUrl}</p>
        <p style="color: #666; font-size: 12px;">This link expires in 15 minutes.</p>
        <p style="color: #666; font-size: 12px;">If you didn't request this, please ignore this email.</p>
      </div>
    `;

    return this.sendEmail(to, 'Reset Your Password - 3Drobe', html);
  }

  async sendTailorAccountEmail(to: string, password: string, adminName: string): Promise<boolean> {
    const loginUrl = `${process.env.FRONTEND_URL || 'https://3drobe.com'}/login`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4aa8ff;">Welcome to 3Drobe!</h2>
        <p>An administrator (<strong>${adminName}</strong>) has created a tailor account for you.</p>
        
        <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Your Account Details:</h3>
          <p><strong>Email:</strong> ${to}</p>
          <p><strong>Temporary Password:</strong> <code style="background: #e0e0e0; padding: 2px 8px; border-radius: 4px;">${password}</code></p>
        </div>
        
        <p>Please login and change your password immediately for security.</p>
        <a href="${loginUrl}" target="_blank" style="display: inline-block; padding: 12px 24px; background-color: #4aa8ff; color: white; text-decoration: none; border-radius: 5px; margin: 16px 0;">Login Now</a>
        
        <p style="margin-top: 20px; color: #666; font-size: 12px;">For security reasons, please change your password after your first login.</p>
      </div>
    `;

    return this.sendEmail(to, 'Your Tailor Account Has Been Created - 3Drobe', html);
  }

  async sendTailorApprovalEmail(to: string, name: string): Promise<boolean> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4aa8ff;">Your Tailor Account Has Been Approved!</h2>
        <p>Hi ${name},</p>
        <p>Your tailor account on 3Drobe has been approved by an administrator. You can now log in and start managing your suit catalog.</p>
        <a href="${process.env.FRONTEND_URL || 'https://3drobe.com'}/login" target="_blank" style="display: inline-block; padding: 12px 24px; background-color: #4aa8ff; color: white; text-decoration: none; border-radius: 5px; margin: 16px 0;">Login Now</a>
        <p style="color: #666; font-size: 12px;">Welcome to 3Drobe!</p>
      </div>
    `;

    return this.sendEmail(to, 'Your Tailor Account Has Been Approved - 3Drobe', html);
  }

  async sendTailorRejectionEmail(to: string, name: string): Promise<boolean> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #e74c3c;">Tailor Account Request Update</h2>
        <p>Hi ${name},</p>
        <p>Unfortunately, your tailor account request on 3Drobe has not been approved at this time.</p>
        <p>If you believe this is a mistake, please contact our support team.</p>
        <p style="color: #666; font-size: 12px;">Thank you for your interest in 3Drobe.</p>
      </div>
    `;

    return this.sendEmail(to, 'Tailor Account Request Update - 3Drobe', html);
  }
}

