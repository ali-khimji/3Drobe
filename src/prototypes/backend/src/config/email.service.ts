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

  async sendAdminTailorRegistrationNotification(
    tailorName: string,
    tailorEmail: string,
    businessName: string,
  ): Promise<boolean> {
    const adminDashboardUrl = `${process.env.BACKEND_URL}/admin/tailors/pending`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #ff6b6b;">New Tailor Registration Pending Approval</h2>
        <p>A new tailor has registered and requires approval.</p>
        
        <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Tailor Details:</h3>
          <p><strong>Name:</strong> ${tailorName}</p>
          <p><strong>Email:</strong> ${tailorEmail}</p>
          <p><strong>Business Name:</strong> ${businessName}</p>
          <p><strong>Registration Date:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
        
        <p>Please review the complete registration details and approve or reject the account in the admin dashboard.</p>
        <a href="${adminDashboardUrl}" target="_blank" style="display: inline-block; padding: 12px 24px; background-color: #4aa8ff; color: white; text-decoration: none; border-radius: 5px; margin: 16px 0;">Review in Admin Panel</a>
        
        <p style="color: #666; font-size: 12px;">The tailor will not be able to login until you approve their account.</p>
      </div>
    `;

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@3drobe.com';
    return this.sendEmail(adminEmail, `New Tailor Registration: ${tailorName}`, html);
  }

  async sendTailorApprovalEmail(to: string, tailorName: string): Promise<boolean> {
    const loginUrl = `${process.env.FRONTEND_URL || 'https://3drobe.com'}/login`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #51cf66;">Your Tailor Account Has Been Approved! 🎉</h2>
        <p>Hello ${tailorName},</p>
        <p>Great news! Your tailor account registration has been approved by our admin team.</p>
        
        <div style="background-color: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #51cf66;">
          <h3 style="margin-top: 0; color: #22c55e;">You can now:</h3>
          <ul style="color: #333;">
            <li>Log in to your 3Drobe account</li>
            <li>Upload your suit catalog</li>
            <li>Manage customer orders</li>
            <li>View customer measurements and recommendations</li>
          </ul>
        </div>
        
        <p>Click the button below to login and start managing your business:</p>
        <a href="${loginUrl}" target="_blank" style="display: inline-block; padding: 12px 24px; background-color: #51cf66; color: white; text-decoration: none; border-radius: 5px; margin: 16px 0;">Log In to Your Account</a>
        
        <p style="color: #666; font-size: 12px;">If you have any questions or need support, please contact us at support@3drobe.com</p>
      </div>
    `;

    return this.sendEmail(to, 'Your 3Drobe Tailor Account Has Been Approved', html);
  }

  async sendTailorRejectionEmail(
    to: string,
    tailorName: string,
    rejectionReason: string,
  ): Promise<boolean> {
    const contactUrl = `${process.env.FRONTEND_URL || 'https://3drobe.com'}/contact`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #ff6b6b;">Tailor Registration Status Update</h2>
        <p>Hello ${tailorName},</p>
        <p>Thank you for your interest in joining 3Drobe as a tailor. After careful review, we regret to inform you that your registration application has not been approved at this time.</p>
        
        <div style="background-color: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ff6b6b;">
          <h3 style="margin-top: 0; color: #dc2626;">Reason for Rejection:</h3>
          <p>${rejectionReason}</p>
        </div>
        
        <p>We encourage you to address the concerns mentioned above and reapply in the future. You're welcome to contact us if you have any questions about the decision.</p>
        <a href="${contactUrl}" target="_blank" style="display: inline-block; padding: 12px 24px; background-color: #ff6b6b; color: white; text-decoration: none; border-radius: 5px; margin: 16px 0;">Contact Us</a>
        
        <p style="color: #666; font-size: 12px;">We appreciate your understanding and look forward to hearing from you in the future!</p>
      </div>
    `;

    return this.sendEmail(to, 'Tailor Application Status - 3Drobe', html);
  }

  async sendAdminTailorApprovalConfirmation(
    tailorName: string,
    tailorEmail: string,
    businessName: string,
  ): Promise<boolean> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #51cf66;">Tailor Account Approved ✓</h2>
        <p>You have successfully approved the following tailor account:</p>
        
        <div style="background-color: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Name:</strong> ${tailorName}</p>
          <p><strong>Email:</strong> ${tailorEmail}</p>
          <p><strong>Business:</strong> ${businessName}</p>
          <p><strong>Approved Date:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
        
        <p>The tailor has been notified of their approval via email and can now access their account.</p>
      </div>
    `;

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@3drobe.com';
    return this.sendEmail(adminEmail, `Tailor Account Approved: ${tailorName}`, html);
  }

  async sendAdminTailorRejectionConfirmation(
    tailorName: string,
    tailorEmail: string,
    businessName: string,
    rejectionReason: string,
  ): Promise<boolean> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #ff6b6b;">Tailor Account Rejected ✗</h2>
        <p>You have successfully rejected the following tailor account:</p>
        
        <div style="background-color: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Name:</strong> ${tailorName}</p>
          <p><strong>Email:</strong> ${tailorEmail}</p>
          <p><strong>Business:</strong> ${businessName}</p>
          <p><strong>Rejection Reason:</strong> ${rejectionReason}</p>
          <p><strong>Rejected Date:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
        
        <p>The tailor has been notified of the rejection via email.</p>
      </div>
    `;

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@3drobe.com';
    return this.sendEmail(adminEmail, `Tailor Account Rejected: ${tailorName}`, html);
  }
}

